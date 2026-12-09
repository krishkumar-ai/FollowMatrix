const SNAPSHOT_KEY = "followmatrix_snapshot";

const syncBtn = document.getElementById("syncBtn");
const sidePanelBtn = document.getElementById("sidePanelBtn");
const statusBar = document.getElementById("statusBar");
const syncedAtText = document.getElementById("syncedAtText");

const statFollowers = document.getElementById("statFollowers");
const statFollowing = document.getElementById("statFollowing");
const statNotFollowingBack = document.getElementById("statNotFollowingBack");
const statYouDontFollowBack = document.getElementById("statYouDontFollowBack");
const statMutuals = document.getElementById("statMutuals");

const tabNfbCount = document.getElementById("tabNfbCount");
const tabYdfbCount = document.getElementById("tabYdfbCount");
const tabMutCount = document.getElementById("tabMutCount");

const galaxyCanvas = document.getElementById("galaxyCanvas");
const galaxyTooltip = document.getElementById("galaxyTooltip");
const emptyState = document.getElementById("emptyState");

const searchInput = document.getElementById("searchInput");
const copyBtn = document.getElementById("copyBtn");
const userList = document.getElementById("userList");
const tabButtons = Array.from(document.querySelectorAll(".tab"));

let currentSnapshot = null;
let activeTab = "notFollowingBack";

// Hide "Pin Side Panel" if already inside the narrow side panel or unsupported
if (!chrome.sidePanel || window.innerWidth < 520) {
  sidePanelBtn.style.display = "none";
}

sidePanelBtn.addEventListener("click", async () => {
  try {
    const win = await chrome.windows.getCurrent();
    if (win?.id !== undefined) {
      await chrome.sidePanel.open({ windowId: win.id });
      window.close();
    }
  } catch (err) {
    showStatus(`Error: ${err?.message || "Could not open Side Panel."}`, true);
  }
});

function showStatus(text, isError = false) {
  if (!text) {
    statusBar.style.display = "none";
    return;
  }
  statusBar.style.display = "block";
  statusBar.textContent = text;
  statusBar.classList.toggle("error", Boolean(isError));
}

function getActiveUsers() {
  if (!currentSnapshot) return [];
  const raw = currentSnapshot[activeTab] || [];
  const q = searchInput.value.trim().toLowerCase();
  if (!q) return raw;
  return raw.filter(
    (u) =>
      u.username.toLowerCase().includes(q) ||
      (u.full_name || "").toLowerCase().includes(q)
  );
}

function renderList() {
  const users = getActiveUsers();
  userList.innerHTML = "";

  if (!currentSnapshot) {
    userList.innerHTML =
      '<span style="font-size:12px;color:#7f7f8f;">Click "Sync Instagram" to load your lists.</span>';
    return;
  }

  if (users.length === 0) {
    userList.innerHTML =
      '<span style="font-size:12px;color:#7f7f8f;">No matching accounts in this tab.</span>';
    return;
  }

  const tone =
    activeTab === "notFollowingBack"
      ? "red"
      : activeTab === "youDontFollowBack"
        ? "blue"
        : "green";

  const frag = document.createDocumentFragment();
  for (const u of users) {
    const a = document.createElement("a");
    a.className = `pill ${tone}`;
    a.href = `https://www.instagram.com/${encodeURIComponent(u.username)}/`;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.title = u.full_name || `@${u.username}`;
    a.textContent = `@${u.username}`;
    frag.appendChild(a);
  }
  userList.appendChild(frag);
}

function renderSnapshot(snapshot) {
  currentSnapshot = snapshot || null;

  if (!snapshot) {
    emptyState.style.display = "flex";
    syncedAtText.textContent = "No sync data yet";
    statFollowers.textContent = "0";
    statFollowing.textContent = "0";
    statNotFollowingBack.textContent = "0";
    statYouDontFollowBack.textContent = "0";
    statMutuals.textContent = "0";
    tabNfbCount.textContent = "0";
    tabYdfbCount.textContent = "0";
    tabMutCount.textContent = "0";
    if (window.FollowMatrixGalaxy) {
      window.FollowMatrixGalaxy.mountGalaxy(galaxyCanvas, [], galaxyTooltip);
    }
    renderList();
    return;
  }

  emptyState.style.display = "none";
  syncedAtText.textContent = `Last synced: ${new Date(snapshot.syncedAt).toLocaleString()}`;

  const nfb = snapshot.notFollowingBack || [];
  const ydfb = snapshot.youDontFollowBack || [];
  const mut = snapshot.mutuals || [];

  statFollowers.textContent = String(snapshot.followersCount ?? 0);
  statFollowing.textContent = String(snapshot.followingCount ?? 0);
  statNotFollowingBack.textContent = String(nfb.length);
  statYouDontFollowBack.textContent = String(ydfb.length);
  statMutuals.textContent = String(mut.length);

  tabNfbCount.textContent = String(nfb.length);
  tabYdfbCount.textContent = String(ydfb.length);
  tabMutCount.textContent = String(mut.length);

  const galaxyPeople = [
    ...nfb.map((u) => ({ username: u.username, relation: "not_following_back" })),
    ...ydfb.map((u) => ({ username: u.username, relation: "you_dont_follow_back" })),
    ...mut.map((u) => ({ username: u.username, relation: "mutual" })),
  ];

  if (window.FollowMatrixGalaxy) {
    window.FollowMatrixGalaxy.mountGalaxy(galaxyCanvas, galaxyPeople, galaxyTooltip);
  }

  renderList();
}

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeTab = btn.dataset.tab;
    renderList();
  });
});

searchInput.addEventListener("input", renderList);

copyBtn.addEventListener("click", async () => {
  const users = getActiveUsers();
  if (users.length === 0) return;
  await navigator.clipboard.writeText(users.map((u) => `@${u.username}`).join("\n"));
  copyBtn.textContent = "Copied ✓";
  setTimeout(() => {
    copyBtn.textContent = "Copy list";
  }, 1500);
});

syncBtn.addEventListener("click", () => {
  syncBtn.disabled = true;
  syncBtn.textContent = "Syncing...";
  showStatus("Starting Instagram sync...");
  chrome.runtime.sendMessage({ type: "START_SYNC" });
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type !== "SYNC_STATUS") return;
  showStatus(msg.text, Boolean(msg.error || msg.text?.startsWith("Error")));

  if (msg.done && msg.snapshot) {
    syncBtn.disabled = false;
    syncBtn.textContent = "Sync Instagram";
    renderSnapshot(msg.snapshot);
  } else if (msg.error || msg.text?.startsWith("Error")) {
    syncBtn.disabled = false;
    syncBtn.textContent = "Sync Instagram";
  }
});

// Load saved snapshot + check if a sync is currently running
chrome.storage.local.get([SNAPSHOT_KEY], (res) => {
  renderSnapshot(res[SNAPSHOT_KEY] || null);
});

chrome.runtime.sendMessage({ type: "GET_SYNC_STATE" }, (state) => {
  if (chrome.runtime.lastError || !state) return;
  if (state.isSyncing) {
    syncBtn.disabled = true;
    syncBtn.textContent = "Syncing...";
    showStatus(state.text || "Sync in progress...");
  }
});
