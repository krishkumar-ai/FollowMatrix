// FOLLOWMATRIX Sync — content script
// Only handles the button UI. All network requests happen in background.js
// (content scripts run inside the page's HTTPS context and get blocked by
// the browser's mixed-content policy when calling an http:// backend).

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
    bottom: "64px",
    right: "20px",
    zIndex: 999999,
    background: "rgba(0,0,0,0.75)",
    color: "white",
    padding: "6px 10px",
    borderRadius: "6px",
    fontSize: "12px",
    display: "none",
    maxWidth: "260px",
  });

  btn.addEventListener("click", () => {
    status.style.display = "block";
    status.textContent = "Starting...";
    btn.disabled = true;
    try {
      chrome.runtime.sendMessage({ type: "START_SYNC" }, () => {
        if (chrome.runtime.lastError) {
          status.textContent = `Error: ${chrome.runtime.lastError.message}`;
          btn.disabled = false;
        }
      });
    } catch (err) {
      status.textContent = "Error: Extension reloaded — refresh this page.";
      btn.disabled = false;
    }
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "SYNC_STATUS") {
      status.textContent = msg.text;
      if (
        msg.text.startsWith("Done!") ||
        msg.text.startsWith("Error") ||
        msg.text.includes("failed") ||
        msg.text.includes("Set your")
      ) {
        btn.disabled = false;
      }
    }
  });

  document.body.appendChild(btn);
  document.body.appendChild(status);
}

injectButton();
new MutationObserver(injectButton).observe(document.body, { childList: true, subtree: true });