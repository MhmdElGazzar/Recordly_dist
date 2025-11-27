console.log("Recordly background service worker initialized");
let isRecording = false;
let lastStepTimestamp = 0;
const pendingRequests = /* @__PURE__ */ new Map();
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch((error) => console.error("Failed to set panel behavior:", error));
const handleRequestCapture = (details) => {
  if (!isRecording) {
    return void 0;
  }
  if (!["xmlhttprequest", "fetch"].includes(details.type)) {
    return;
  }
  const url = details.url.toLowerCase();
  const staticResourceExtensions = [".png", ".jpg", ".css", ".woff", ".svg", ".gif"];
  const isStaticResource = staticResourceExtensions.some((ext) => url.includes(ext));
  if (isStaticResource) {
    return;
  }
  console.log("Network request captured:", details.url, details.method);
  const requestId = details.requestId;
  const requestData = {
    id: `net-${Date.now()}-${Math.random()}`,
    url: details.url,
    method: details.method,
    timestamp: Date.now(),
    requestBody: details.requestBody ? JSON.stringify(details.requestBody) : void 0
  };
  pendingRequests.set(requestId, {
    request: requestData,
    startTime: Date.now()
  });
  return void 0;
};
chrome.webRequest.onBeforeRequest.addListener(
  handleRequestCapture,
  { urls: ["<all_urls>"] },
  ["requestBody"]
);
chrome.webRequest.onCompleted.addListener(
  (details) => {
    if (!isRecording) {
      return;
    }
    const pending = pendingRequests.get(details.requestId);
    if (!pending) {
      return;
    }
    const duration = Date.now() - pending.startTime;
    const networkRequest = {
      ...pending.request,
      id: pending.request.id,
      url: pending.request.url,
      method: pending.request.method,
      timestamp: pending.request.timestamp,
      responseStatus: details.statusCode,
      duration
    };
    pendingRequests.delete(details.requestId);
    const timeDiff = networkRequest.timestamp - lastStepTimestamp;
    const correlationWindowMs = 5e3;
    if (timeDiff >= 0 && timeDiff <= correlationWindowMs) {
      console.log("Network request correlated with step (time diff:", timeDiff, "ms)");
      chrome.runtime.sendMessage({
        type: "NETWORK_REQUEST_CAPTURED",
        request: networkRequest
      }).catch((error) => {
        console.error("Failed to send network request:", error);
      });
    }
  },
  { urls: ["<all_urls>"] }
);
chrome.webRequest.onErrorOccurred.addListener(
  (details) => {
    if (!isRecording) {
      return;
    }
    const pending = pendingRequests.get(details.requestId);
    if (!pending) {
      return;
    }
    console.log("Network request failed:", details.url, details.error);
    pendingRequests.delete(details.requestId);
  },
  { urls: ["<all_urls>"] }
);
chrome.runtime.onMessage.addListener((message, sender, _sendResponse) => {
  console.log("Background received message:", message, "from:", sender);
  if (message.type === "RECORDING_STATUS_UPDATE") {
    isRecording = message.isRecording;
    console.log("Recording status updated:", isRecording);
    if (!isRecording) {
      pendingRequests.clear();
    }
  }
  if (message.type === "NEW_STEP_RECORDED") {
    lastStepTimestamp = message.step.timestamp;
    chrome.runtime.sendMessage(message).catch((error) => {
      console.error("Failed to forward message to side panel:", error);
    });
  }
  if (message.type === "ADD_ASSERTION") {
    lastStepTimestamp = message.assertion.timestamp;
    chrome.runtime.sendMessage(message).catch((error) => {
      console.error("Failed to forward assertion to side panel:", error);
    });
  }
  return true;
});
chrome.webNavigation.onCommitted.addListener(async (details) => {
  if (details.frameId !== 0) {
    return;
  }
  if (!details.url.startsWith("http://") && !details.url.startsWith("https://")) {
    return;
  }
  console.log("Page navigation detected:", details.url);
  if (isRecording) {
    try {
      await new Promise((resolve) => setTimeout(resolve, 100));
      await chrome.scripting.executeScript({
        target: { tabId: details.tabId },
        files: ["content/content.js"]
      });
      console.log("Content script re-injected after navigation");
      await new Promise((resolve) => setTimeout(resolve, 200));
      await chrome.tabs.sendMessage(details.tabId, {
        type: "RECORDING_STATUS_UPDATE",
        isRecording: true
      }).catch((error) => {
        console.log("Could not restore recording state yet:", error);
      });
      console.log("Recording state restored after navigation");
    } catch (error) {
      console.error("Failed to re-inject content script:", error);
    }
  }
});
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    console.log("Recordly extension installed successfully");
  } else if (details.reason === "update") {
    console.log("Recordly extension updated to version", chrome.runtime.getManifest().version);
  }
});
//# sourceMappingURL=service-worker.js.map
