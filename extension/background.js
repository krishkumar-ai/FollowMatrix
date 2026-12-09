// FOLLOWMATRIX — Standalone MV3 Service Worker
// Fetches your Instagram followers/following using your existing browser session,
// computes the differences locally, and saves the snapshot in chrome.storage.local.

const IG_APP_ID = "936619743392459";
const PAGE_DELAY_MS = 1500;
const SNAPSHOT_KEY = "followmatrix_snapshot";

let isSyncing = false;
let currentStatus = "";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function computeFollowDiff(followers, following) {
  const followerMap = new Map();
  for (const user of followers) {
    if (!user?.username) continue;
    const key = user.username.toLowerCase();
    if (!followerMap.has(key)) followerMap.set(key, user);
  }

  const followingMap = new Map();
  for (const user of following) {
    if (!user?.username) continue;
    const key = user.username.toLowerCase();
    if (!followingMap.has(key)) followingMap.set(key, user);
  }

  const notFollowingBack = [];
  const mutuals = [];
  for (const [key, user] of followingMap) {
    if (followerMap.has(key)) {
      mutuals.push(user);
    } else {
      notFollowingBack.push(user);
    }
  }

  const youDontFollowBack = [];
  for (const [key, user] of followerMap) {
    if (!followingMap.has(key)) {
      youDontFollowBack.push(user);
    }
  }

  return { notFollowingBack, youDontFollowBack, mutuals };
}

async function broadcastStatus(tabId, text, extra = {}) {
  currentStatus = text;
  const payload = { type: "SYNC_STATUS", text, isSyncing, ...extra };

  if (typeof tabId === "number") {
    chrome.tabs.sendMessage(tabId, payload).catch(() => {});
  }
  chrome.runtime.sendMessage(payload).catch(() => {});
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
    await broadcastStatus(tabId, currentStatus || "Sync already in progress...");
    return;
  }

  isSyncing = true;
  try {
    const [userId, csrfToken] = await Promise.all([
      getIgCookie("ds_user_id"),
      getIgCookie("csrftoken"),
    ]);

    if (!userId) {
      throw new Error("Log in to instagram.com in Chrome first.");
    }

    await broadcastStatus(tabId, "Fetching followers...");
    const followers = await fetchIgList(userId, "followers", csrfToken, (count) => {
      broadcastStatus(tabId, `Fetching followers (${count})...`);
    });

    await sleep(PAGE_DELAY_MS);

    await broadcastStatus(tabId, "Fetching following...");
    const following = await fetchIgList(userId, "following", csrfToken, (count) => {
      broadcastStatus(tabId, `Fetching following (${count})...`);
    });

    const diff = computeFollowDiff(followers, following);
    const snapshot = {
      syncedAt: new Date().toISOString(),
      followersCount: followers.length,
      followingCount: following.length,
      notFollowingBack: diff.notFollowingBack,
      youDontFollowBack: diff.youDontFollowBack,
      mutuals: diff.mutuals,
    };

    await chrome.storage.local.set({ [SNAPSHOT_KEY]: snapshot });

    isSyncing = false;
    await broadcastStatus(
      tabId,
      `Done! ${diff.notFollowingBack.length} don't follow back · ${diff.youDontFollowBack.length} you don't follow back.`,
      { done: true, snapshot }
    );
  } catch (err) {
    isSyncing = false;
    const message = err instanceof Error ? err.message : String(err);
    await broadcastStatus(tabId, `Error: ${message}`, { error: true });
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "START_SYNC") {
    runSync(sender?.tab?.id ?? msg?.tabId);
    sendResponse({ ok: true });
  } else if (msg?.type === "GET_SYNC_STATE") {
    sendResponse({ isSyncing, text: currentStatus });
  }
});
