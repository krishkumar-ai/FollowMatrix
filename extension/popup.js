const urlInput = document.getElementById("backendUrl");
const tokenInput = document.getElementById("syncToken");
const savedMsg = document.getElementById("saved");

chrome.storage.sync.get(["followmatrix_backend_url", "followmatrix_sync_token"], (res) => {
  if (res.followmatrix_backend_url) urlInput.value = res.followmatrix_backend_url;
  if (res.followmatrix_sync_token) tokenInput.value = res.followmatrix_sync_token;
});

document.getElementById("save").addEventListener("click", () => {
  chrome.storage.sync.set(
    {
      followmatrix_backend_url: urlInput.value.trim(),
      followmatrix_sync_token: tokenInput.value.trim(),
    },
    () => {
      savedMsg.style.display = "block";
      setTimeout(() => (savedMsg.style.display = "none"), 1500);
    }
  );
});
