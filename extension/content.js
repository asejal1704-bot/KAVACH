
console.log("🛡️ KAVACH CONTENT SCRIPT LOADED");

let scanInProgress = false;

document.addEventListener("click", (event) => {

  if (!(event.target instanceof Element)) return;

  const link = event.target.closest("a");
  console.log("KAVACH CLICK DETECTED:", link?.href);

  if (!link || !link.href) return;

  const targetUrl = link.href;

  let parsedUrl;

  try {
    parsedUrl = new URL(targetUrl);
  } catch {
    return;
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    return;
  }

  // Stop normal navigation until scanning is complete
  event.preventDefault();
  event.stopImmediatePropagation();

  if (scanInProgress) return;

  scanInProgress = true;

  chrome.runtime.sendMessage(
    {
      type: "SCAN_URL",
      url: targetUrl
    },
    (response) => {

      scanInProgress = false;

      if (chrome.runtime.lastError || !response || !response.success) {
        alert("KAVACH scan failed. Link was not opened.");
        return;
      }

      const result = response.data;

      if (result.risk_level === "Low Risk") {
        window.location.assign(targetUrl);
        return;
      }

      chrome.runtime.sendMessage({
        type: "OPEN_WARNING",
        data: {
          url: result.url,
          risk_score: result.risk_score,
          risk_level: result.risk_level,
          reasons: Array.isArray(result.reasons)
            ? result.reasons
            : ["Suspicious indicators detected."]
        }
      });
    }
  );

}, true);
