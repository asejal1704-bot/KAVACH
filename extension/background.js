
// Prevent duplicate warning tabs for the same original tab
var warningOpening = {};

chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {

  // 1. Scan URL using KAVACH backend
  if (message.type === "SCAN_URL") {

    console.log("KAVACH BACKGROUND RECEIVED SCAN:", message.url);
    console.log("Sending scan request to backend...");

    fetch("https://kavach-vfq5.onrender.com/api/scan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ url: message.url })
    })
    .then(function(response) {
      if (!response.ok) {
        throw new Error("Scan failed: " + response.status);
      }
      return response.json();
    })
    .then(function(data) {
      console.log("KAVACH SCAN RESULT:", data);
      sendResponse({ success: true, data: data });
    })
    .catch(function(error) {
      console.error("KAVACH BACKGROUND ERROR:", error);
      sendResponse({
        success: false,
        error: error.message
      });
    });

    return true;
  }

  // 2. Open warning page without creating duplicates
  if (message.type === "OPEN_WARNING") {

    var originalTabId = sender.tab ? sender.tab.id : undefined;

    if (originalTabId === undefined || !message.data) {
      return;
    }

    // Prevent simultaneous duplicate requests
    if (warningOpening[originalTabId]) {
      return;
    }

    warningOpening[originalTabId] = true;

    var warningPageUrl = chrome.runtime.getURL("warning.html");

    // Check whether a warning page already exists
    chrome.tabs.query(
      { url: warningPageUrl + "*" },
      function(tabs) {

        if (chrome.runtime.lastError) {
          console.error(chrome.runtime.lastError.message);
          delete warningOpening[originalTabId];
          return;
        }

        var existingWarning = tabs.find(function(tab) {
          try {
            var tabUrl = new URL(tab.url);
            return tabUrl.searchParams.get("originalTabId") ===
              String(originalTabId);
          } catch (error) {
            return false;
          }
        });

        // If warning already exists, focus it
        if (existingWarning) {
          chrome.tabs.update(existingWarning.id, { active: true });
          delete warningOpening[originalTabId];
          return;
        }

        var reasons = message.data.reasons || [];

        var params = new URLSearchParams({
          url: message.data.url,
          score: String(message.data.risk_score),
          level: message.data.risk_level,
          reasons: reasons.join("|"),
          originalTabId: String(originalTabId)
        });

        chrome.tabs.create(
          { url: warningPageUrl + "?" + params.toString() },
          function(newTab) {
            if (chrome.runtime.lastError) {
              console.error(chrome.runtime.lastError.message);
            }

            delete warningOpening[originalTabId];
          }
        );
      }
    );

    return;
  }

  // 3. Go back to original browsing tab
  if (message.type === "GO_BACK") {

    var originalTabId = Number(message.originalTabId);
    var warningTabId = sender.tab ? sender.tab.id : undefined;

    if (!Number.isInteger(originalTabId) || warningTabId === undefined) {
      return;
    }

    chrome.tabs.update(originalTabId, { active: true }, function() {
      if (!chrome.runtime.lastError) {
        chrome.tabs.remove(warningTabId);
      }
    });

    return;
  }

  // 4. Continue to website in original tab
  if (message.type === "CONTINUE_URL") {

    var originalTabId = Number(message.originalTabId);
    var warningTabId = sender.tab ? sender.tab.id : undefined;

    if (!Number.isInteger(originalTabId) || warningTabId === undefined) {
      return;
    }

    var targetUrl;

    try {
      targetUrl = new URL(message.url);

      if (targetUrl.protocol !== "http:" &&
          targetUrl.protocol !== "https:") {
        return;
      }

    } catch (error) {
      return;
    }

    chrome.tabs.update(originalTabId, {
      url: targetUrl.href,
      active: true
    }, function() {
      if (!chrome.runtime.lastError) {
        chrome.tabs.remove(warningTabId);
      }
    });

    return;
  }

});
