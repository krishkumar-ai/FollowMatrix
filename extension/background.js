// FOLLOWMATRIX — Freemium MV3 Service Worker
// Enforces Free monthly scan cap (5/month), stores per-account scan history locally,
// and powers both Free Bar Comparison and Pro Crazy 3D / History / PDF / Multi-Profile.

const IG_APP_ID = "936619743392459";
const PAGE_DELAY_MS = 250;
const MAX_RETRIES = 3;
const STATE_KEY = "followmatrix_state";
const LEGACY_SNAPSHOT_KEY = "followmatrix_snapshot";
const FREE_MONTHLY_SCAN_LIMIT = 5;
const MAX_PRO_HISTORY = 20;

let isSyncing = false;
let currentStatus = "";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getCurrentMonthKey() {
  return new Date().toISOString().slice(0, 7);
}

function isValidProKey(key) {
  const normalized = (key || "").trim().toUpperCase();
  return normalized === "FM-PRO-2026" || /^FM-PRO-[A-Z0-9]{4,}$/.test(normalized);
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

async function loadState() {
  const raw = await chrome.storage.local.get([STATE_KEY, LEGACY_SNAPSHOT_KEY]);
  const month = getCurrentMonthKey();

  if (raw[STATE_KEY]) {
    const state = raw[STATE_KEY];
    if (!state.scanUsage || state.scanUsage.month !== month) {
      state.scanUsage = { month, count: 0 };
    }
    return state;
  }

  const state = {
    plan: "free",
    licenseKey: "",
    theme: "nebula",
    galaxyMode: "vortex",
    activeProfileId: null,
    scanUsage: { month, count: 0 },
    profiles: {},
  };

  // Migrate v2.0.0 snapshot if present
  if (raw[LEGACY_SNAPSHOT_KEY]) {
    const legacy = raw[LEGACY_SNAPSHOT_KEY];
    state.activeProfileId = "default";
    state.profiles["default"] = {
      userId: "default",
      username: "my_instagram",
      fullName: "Instagram Account",
      snapshots: [
        {
          ...legacy,
          followers: legacy.followers || [
            ...(legacy.mutuals || []),
            ...(legacy.youDontFollowBack || []),
          ],
        },
      ],
    };
    await chrome.storage.local.set({ [STATE_KEY]: state });
  }

  return state;
}

async function saveState(state) {
  await chrome.storage.local.set({ [STATE_KEY]: state });
  return state;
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

async function fetchIgProfileInfo(userId, csrfToken) {
  try {
    const res = await fetch(
      `https://www.instagram.com/api/v1/users/${encodeURIComponent(userId)}/info/`,
      {
        credentials: "include",
        headers: {
          "x-ig-app-id": IG_APP_ID,
          "x-csrftoken": csrfToken,
          "x-requested-with": "XMLHttpRequest",
        },
      }
    );
    if (!res.ok) return { username: `ig_${userId}`, fullName: "" };
    const data = await res.json();
    const u = data?.user;
    return {
      username: u?.username || `ig_${userId}`,
      fullName: u?.full_name || "",
    };
  } catch {
    return { username: `ig_${userId}`, fullName: "" };
  }
}

async function fetchIgList(userId, kind, csrfToken, onProgress) {
  const results = [];
  const seen = new Set();
  const seenPks = new Set();
  const seenCursors = new Set();
  let nextMaxId = null;

  do {
    const query = new URLSearchParams({
      count: "100",
      search_surface: "follow_list_page",
    });
    if (nextMaxId) query.set("max_id", nextMaxId);

    const url = `https://www.instagram.com/api/v1/friendships/${encodeURIComponent(
      userId
    )}/${kind}/?${query.toString()}`;

    let res = null;
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      res = await fetch(url, {
        credentials: "include",
        headers: {
          "x-ig-app-id": IG_APP_ID,
          "x-csrftoken": csrfToken,
          "x-requested-with": "XMLHttpRequest",
        },
      });
      if (res.status === 429 || res.status >= 500) {
        if (attempt < MAX_RETRIES) {
          await sleep(2000 * (attempt + 1));
          continue;
        }
      }
      break;
    }

    if (!res || !res.ok) {
      if (res?.status === 401 || res?.status === 403) {
        throw new Error("Instagram session expired. Refresh instagram.com and log in.");
      }
      if (res?.status === 429) {
        throw new Error("Instagram rate-limited (429). Wait a minute and retry.");
      }
      throw new Error(`Instagram ${kind} fetch failed (${res?.status ?? "network"}).`);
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
      const pk = u.pk ?? u.id ? String(u.pk ?? u.id) : "";
      if (seen.has(key) || (pk && seenPks.has(pk))) continue;
      seen.add(key);
      if (pk) seenPks.add(pk);
      results.push({
        username: u.username,
        pk,
        full_name: u.full_name || "",
      });
    }

    onProgress(results.length);
    const candidateNext = data.next_max_id ? String(data.next_max_id) : null;
    if (!candidateNext || seenCursors.has(candidateNext)) {
      nextMaxId = null;
    } else {
      seenCursors.add(candidateNext);
      nextMaxId = candidateNext;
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
    const state = await loadState();
    const month = getCurrentMonthKey();
    if (state.scanUsage.month !== month) {
      state.scanUsage = { month, count: 0 };
    }

    if (state.plan !== "pro" && state.scanUsage.count >= FREE_MONTHLY_SCAN_LIMIT) {
      isSyncing = false;
      await broadcastStatus(
        tabId,
        `Free limit reached (${FREE_MONTHLY_SCAN_LIMIT}/${FREE_MONTHLY_SCAN_LIMIT} scans this month). Upgrade to Pro for unlimited scans.`,
        { error: true, limitReached: true, state }
      );
      return;
    }

    const [userId, csrfToken] = await Promise.all([
      getIgCookie("ds_user_id"),
      getIgCookie("csrftoken"),
    ]);

    if (!userId) {
      throw new Error("Log in to instagram.com in Chrome first.");
    }

    await broadcastStatus(tabId, "Detecting Instagram profile...");
    const profileInfo = await fetchIgProfileInfo(userId, csrfToken);

    let fCount = 0;
    let gCount = 0;
    const emitProgress = () => {
      broadcastStatus(
        tabId,
        `Syncing @${profileInfo.username} (Followers: ${fCount} · Following: ${gCount})...`
      );
    };

    await broadcastStatus(tabId, `Syncing @${profileInfo.username}...`);
    const [followers, following] = await Promise.all([
      fetchIgList(userId, "followers", csrfToken, (count) => {
        fCount = count;
        emitProgress();
      }),
      fetchIgList(userId, "following", csrfToken, (count) => {
        gCount = count;
        emitProgress();
      }),
    ]);

    const diff = computeFollowDiff(followers, following);
    const snapshot = {
      id: `${Date.now()}`,
      syncedAt: new Date().toISOString(),
      followersCount: followers.length,
      followingCount: following.length,
      notFollowingBack: diff.notFollowingBack,
      youDontFollowBack: diff.youDontFollowBack,
      mutuals: diff.mutuals,
      followers,
    };

    state.scanUsage.count += 1;

    if (state.plan === "pro") {
      const existing = state.profiles[userId] || {
        userId,
        username: profileInfo.username,
        fullName: profileInfo.fullName,
        snapshots: [],
      };
      existing.username = profileInfo.username;
      existing.fullName = profileInfo.fullName;
      existing.snapshots = [snapshot, ...(existing.snapshots || [])].slice(
        0,
        MAX_PRO_HISTORY
      );
      state.profiles[userId] = existing;
      state.activeProfileId = userId;
    } else {
      // Free tier supports 1 active profile and latest snapshot
      state.profiles = {
        [userId]: {
          userId,
          username: profileInfo.username,
          fullName: profileInfo.fullName,
          snapshots: [snapshot],
        },
      };
      state.activeProfileId = userId;
    }

    await saveState(state);

    isSyncing = false;
    await broadcastStatus(
      tabId,
      `Done (@${profileInfo.username})! ${diff.notFollowingBack.length} don't follow back · ${diff.youDontFollowBack.length} you don't follow back.`,
      { done: true, state }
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
    return false;
  }

  if (msg?.type === "GET_SYNC_STATE") {
    loadState().then((state) => {
      sendResponse({ isSyncing, text: currentStatus, state });
    });
    return true;
  }

  if (msg?.type === "ACTIVATE_PRO") {
    loadState().then(async (state) => {
      const key = (msg.key || "").trim();
      if (!msg.demo && !isValidProKey(key)) {
        sendResponse({ ok: false, error: "Invalid Pro license key." });
        return;
      }
      state.plan = "pro";
      state.licenseKey = msg.demo ? "FM-PRO-DEMO" : key.toUpperCase();
      await saveState(state);
      sendResponse({ ok: true, state });
    });
    return true;
  }

  if (msg?.type === "SET_PLAN") {
    loadState().then(async (state) => {
      state.plan = msg.plan === "pro" ? "pro" : "free";
      if (state.plan === "free") {
        state.theme = "nebula";
      }
      await saveState(state);
      sendResponse({ ok: true, state });
    });
    return true;
  }

  if (msg?.type === "SET_PREFS") {
    loadState().then(async (state) => {
      if (msg.theme) state.theme = msg.theme;
      if (msg.galaxyMode) state.galaxyMode = msg.galaxyMode;
      if (msg.activeProfileId && state.profiles[msg.activeProfileId]) {
        state.activeProfileId = msg.activeProfileId;
      }
      await saveState(state);
      sendResponse({ ok: true, state });
    });
    return true;
  }
});
