// FOLLOWMATRIX — Content script on instagram.com
// Provides a convenient floating Sync button on Instagram; sync + storage run in background.js.

function injectButton() {
  if (document.getElementById("followmatrix-sync-btn")) return;

  const btn = document.createElement("button");
  btn.id = "followmatrix-sync-btn";
  btn.textContent = "Sync to FOLLOWMATRIX";
  Object.assign(btn.style, {
    position: "fixed",
    bottom: "20px",
    right: "20px",
    zIndex: 999999,
    padding: "12px 18px",
    borderRadius: "999px",
    border: "none",
    background: "linear-gradient(135deg,#833ab4,#fd1d1d,#fcb045)",
    color: "white",
    fontWeight: "600",
    fontSize: "14px",
    cursor: "pointer",
    boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
  });

  const status = document.createElement("div");
  Object.assign(status.style, {
    position: "fixed",
    bottom: "68px",
    right: "20px",
    zIndex: 999999,
    background: "rgba(0,0,0,0.85)",
    color: "white",
    padding: "8px 12px",
    borderRadius: "8px",
    fontSize: "12px",
    display: "none",
    maxWidth: "290px",
    border: "1px solid rgba(255,255,255,0.15)",
  });

  btn.addEventListener("click", () => {
    status.style.display = "block";
    status.textContent = "Starting sync...";
    btn.disabled = true;
    try {
      chrome.runtime.sendMessage({ type: "START_SYNC" }, () => {
        if (chrome.runtime.lastError) {
          status.textContent = `Error: ${chrome.runtime.lastError.message}`;
          btn.disabled = false;
        }
      });
    } catch {
      status.textContent = "Error: Extension reloaded — refresh this page.";
      btn.disabled = false;
    }
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === "SYNC_STATUS") {
      status.style.display = "block";
      status.textContent = msg.done
        ? `${msg.text} Click the FOLLOWMATRIX extension icon to view Follow Matrix dashboard.`
        : msg.text;
      if (msg.done || msg.error || msg.text?.startsWith("Error")) {
        btn.disabled = false;
      }
    }
  });

  document.body.appendChild(btn);
  document.body.appendChild(status);
}

injectButton();
new MutationObserver(injectButton).observe(document.body, { childList: true, subtree: true });
