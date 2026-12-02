
const params = new URLSearchParams(window.location.search);

const url = params.get("url");
const score = params.get("score");
const level = params.get("level");
const reasons = params.get("reasons");
const originalTabId = params.get("originalTabId");

document.getElementById("risk-score").textContent =
  (score || "0") + "/100";

document.getElementById("risk-level").textContent =
  level || "Needs Verification";

document.getElementById("warning-message").textContent =
  url ? "Website: " + url : "This link may be unsafe.";

const reasonsList = document.getElementById("reasons");

if (reasons) {
  reasons.split("|").forEach(reason => {
    const item = document.createElement("li");
    item.textContent = reason;
    reasonsList.appendChild(item);
  });
} else {
  const item = document.createElement("li");
  item.textContent = "Suspicious indicators detected.";
  reasonsList.appendChild(item);
}

// Go back to safety
document.getElementById("back-button").addEventListener("click", () => {
  chrome.runtime.sendMessage({
    type: "GO_BACK",
    originalTabId: originalTabId
  });
});

// Continue at your own risk
document.getElementById("continue-button").addEventListener("click", () => {
  if (!url || !originalTabId) return;

  chrome.runtime.sendMessage({
    type: "CONTINUE_URL",
    originalTabId: originalTabId,
    url: url
  });
});
