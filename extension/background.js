// FOLLOWMATRIX Sync — MV3 service worker
// Runs all network requests in the extension background context so calls to
// http://localhost:3000 are not blocked by Instagram's HTTPS mixed-content policy.

const IG_APP_ID = "936619743392459";
const PAGE_DELAY_MS = 1500;

let isSyncing = false;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function sendStatus(tabId, text) {
  if (typeof tabId !== "number") return;
  try {
    await chrome.tabs.sendMessage(tabId, { type: "SYNC_STATUS", text });
  } catch {
    // Tab may have navigated or closed while syncing
  }
}

function normalizeBackendUrl(raw) {
  let value = (raw || "").trim().replace(/\/+$/, "");
  if (!value) throw new Error("Backend URL is empty.");

  if (!/^https?:\/\//i.test(value)) {
    const isLocal = /^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(value);
    value = `${isLocal ? "http" : "https"}://${value}`;
  }

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("Invalid backend URL in extension popup.");
  }

  if (parsed.pathname === "/" || parsed.pathname === "") {
    parsed.pathname = "/api/sync";
  }
  return parsed.toString();
}

async function getIgCookie(name) {
  const cookie = await chrome.cookies.get({
    url: "https://www.instagram.com",
    name,
  });
  return cookie?.value || "";
}

async function fetchIgList(userId, kind, csrfToken, onProgress) {
  const results = [];
  const seen = new Set();
  let nextMaxId = null;

  do {
    const query = new URLSearchParams({ count: "50" });
    if (nextMaxId) query.set("max_id", nextMaxId);

    const url = `https://www.instagram.com/api/v1/friendships/${encodeURIComponent(
      userId
    )}/${kind}/?${query.toString()}`;

    const res = await fetch(url, {
      credentials: "include",
      headers: {
        "x-ig-app-id": IG_APP_ID,
        "x-csrftoken": csrfToken,
        "x-requested-with": "XMLHttpRequest",
      },
    });

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        throw new Error("Instagram session expired. Refresh instagram.com and log in.");
      }
      if (res.status === 429) {
        throw new Error("Instagram rate-limited (429). Wait a few minutes and retry.");
      }
      throw new Error(`Instagram ${kind} fetch failed (${res.status}).`);
    }

    const bodyText = await res.text();
    let data;
    try {
      data = JSON.parse(bodyText);
    } catch {
      throw new Error("Unexpected response from Instagram. Make sure you are logged in.");
    }

    for (const u of data.users || []) {
      if (!u || !u.username) continue;
      const key = u.username.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      results.push({
        username: u.username,
        pk: String(u.pk ?? u.id ?? ""),
        full_name: u.full_name || "",
      });
    }

    onProgress(results.length);
    nextMaxId = data.next_max_id || null;

    if (nextMaxId) {
      await sleep(PAGE_DELAY_MS);
    }
  } while (nextMaxId);

  return results;
}

async function runSync(tabId) {
  if (isSyncing) {
    await sendStatus(tabId, "Sync already in progress...");
    return;
  }

  isSyncing = true;
  try {
    const stored = await chrome.storage.sync.get([
      "followmatrix_backend_url",
      "followmatrix_sync_token",
    ]);

    const rawUrl = (stored.followmatrix_backend_url || "").trim();
    const token = (stored.followmatrix_sync_token || "").trim();

    if (!rawUrl || !token) {
      await sendStatus(
        tabId,
        "Set your backend URL & sync token in the extension popup first."
      );
      return;
    }

    const backendUrl = normalizeBackendUrl(rawUrl);

    const [userId, csrfToken] = await Promise.all([
      getIgCookie("ds_user_id"),
      getIgCookie("csrftoken"),
    ]);

    if (!userId) {
      throw new Error("Not logged into Instagram (missing ds_user_id cookie).");
    }

    await sendStatus(tabId, "Fetching followers...");
    const followers = await fetchIgList(userId, "followers", csrfToken, (count) => {
      sendStatus(tabId, `Fetching followers (${count})...`);
    });

    await sleep(PAGE_DELAY_MS);

    await sendStatus(tabId, "Fetching following...");
    const following = await fetchIgList(userId, "following", csrfToken, (count) => {
      sendStatus(tabId, `Fetching following (${count})...`);
    });

    await sendStatus(tabId, "Uploading to FOLLOWMATRIX...");

    let uploadRes;
    try {
      uploadRes = await fetch(backendUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          followers,
          following,
          syncedAt: new Date().toISOString(),
        }),
      });
    } catch {
      throw new Error(
        `Cannot reach ${backendUrl}. Make sure your FOLLOWMATRIX server is running.`
      );
    }

    const uploadText = await uploadRes.text();
    let uploadData = {};
    try {
      uploadData = JSON.parse(uploadText);
    } catch {
      // Non-JSON response handled below
    }

    if (!uploadRes.ok) {
      throw new Error(uploadData.error || `Backend error (${uploadRes.status}).`);
    }

    await sendStatus(
      tabId,
      `Done! ${uploadData.notFollowingBackCount ?? 0} don't follow back.`
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await sendStatus(tabId, `Error: ${message}`);
  } finally {
    isSyncing = false;
  }
}

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type === "START_SYNC") {
    runSync(sender?.tab?.id);
  }
});
