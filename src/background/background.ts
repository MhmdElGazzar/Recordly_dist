import type { NetworkRequest } from '../shared/types';

console.log('Recordly background service worker initialized');

// Recording state management
let isRecording = false;
let lastStepTimestamp = 0;
const pendingRequests = new Map<string, {
  request: Partial<NetworkRequest>;
  startTime: number;
}>();

/**
 * Configuration: Opens side panel when extension icon is clicked
 */
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error('Failed to set panel behavior:', error));

/**
 * Network Interceptor: Captures outgoing HTTP requests
 * Filters and stores request details for correlation with UI interactions
 */
const handleRequestCapture = (
  details: chrome.webRequest.OnBeforeRequestDetails
): chrome.webRequest.BlockingResponse | undefined => {
  if (!isRecording) {
    return undefined;
  }
    
    // Only capture XHR and Fetch API requests
    if (!['xmlhttprequest', 'fetch'].includes(details.type)) {
      return;
    }
    
    // Skip static resources (images, styles, fonts)
    const url = details.url.toLowerCase();
    const staticResourceExtensions = ['.png', '.jpg', '.css', '.woff', '.svg', '.gif'];
    const isStaticResource = staticResourceExtensions.some(ext => url.includes(ext));
    
    if (isStaticResource) {
      return;
    }
    
    console.log('Network request captured:', details.url, details.method);
    
    // Store request details with unique identifier
    const requestId = details.requestId;
    const requestData: Partial<NetworkRequest> = {
      id: `net-${Date.now()}-${Math.random()}`,
      url: details.url,
      method: details.method,
      timestamp: Date.now(),
      requestBody: details.requestBody ? JSON.stringify(details.requestBody) : undefined
    };
    
  pendingRequests.set(requestId, {
    request: requestData,
    startTime: Date.now()
  });

  return undefined;
};

chrome.webRequest.onBeforeRequest.addListener(
  handleRequestCapture,
  { urls: ['<all_urls>'] },
  ['requestBody']
);

/**
 * Network Interceptor: Captures completed HTTP responses
 * Correlates responses with UI interactions based on timing
 */
chrome.webRequest.onCompleted.addListener(
  (details) => {
    if (!isRecording) {
      return;
    }
    
    const pending = pendingRequests.get(details.requestId);
    if (!pending) {
      return;
    }
    
    // Calculate request duration
    const duration = Date.now() - pending.startTime;
    
    // Build complete network request object
    const networkRequest: NetworkRequest = {
      ...pending.request,
      id: pending.request.id!,
      url: pending.request.url!,
      method: pending.request.method!,
      timestamp: pending.request.timestamp!,
      responseStatus: details.statusCode,
      duration
    };
    
    pendingRequests.delete(details.requestId);
    
    // Correlate request with recent UI interaction (5-second window)
    const timeDiff = networkRequest.timestamp - lastStepTimestamp;
    const correlationWindowMs = 5000;
    
    if (timeDiff >= 0 && timeDiff <= correlationWindowMs) {
      console.log('Network request correlated with step (time diff:', timeDiff, 'ms)');
      
      // Forward correlated request to side panel
      chrome.runtime.sendMessage({
        type: 'NETWORK_REQUEST_CAPTURED',
        request: networkRequest
      }).catch((error) => {
        console.error('Failed to send network request:', error);
      });
    }
  },
  { urls: ['<all_urls>'] }
);

/**
 * Network Interceptor: Handles failed HTTP requests
 */
chrome.webRequest.onErrorOccurred.addListener(
  (details) => {
    if (!isRecording) {
      return;
    }
    
    const pending = pendingRequests.get(details.requestId);
    if (!pending) {
      return;
    }
    
    console.log('Network request failed:', details.url, details.error);
    pendingRequests.delete(details.requestId);
  },
  { urls: ['<all_urls>'] }
);

/**
 * Message Handler: Relays messages between content script and side panel
 * Manages recording state and tracks interaction timestamps
 */
chrome.runtime.onMessage.addListener((message, sender, _sendResponse) => {
  console.log('Background received message:', message, 'from:', sender);
  
  // Update recording state
  if (message.type === 'RECORDING_STATUS_UPDATE') {
    isRecording = message.isRecording;
    console.log('Recording status updated:', isRecording);
    
    // Clear pending requests when recording stops
    if (!isRecording) {
      pendingRequests.clear();
    }
  }
  
  // Track and forward new recorded steps
  if (message.type === 'NEW_STEP_RECORDED') {
    lastStepTimestamp = message.step.timestamp;
    
    chrome.runtime.sendMessage(message).catch((error) => {
      console.error('Failed to forward message to side panel:', error);
    });
  }
  
  // Track and forward assertions
  if (message.type === 'ADD_ASSERTION') {
    lastStepTimestamp = message.assertion.timestamp;
    
    chrome.runtime.sendMessage(message).catch((error) => {
      console.error('Failed to forward assertion to side panel:', error);
    });
  }
  
  return true; // Keep message channel open for async responses
});

/**
 * Navigation Handler: Re-inject content script on page navigation
 * Maintains recording state across page transitions
 */
chrome.webNavigation.onCommitted.addListener(async (details) => {
  // Only handle main frame navigations (not iframes)
  if (details.frameId !== 0) {
    return;
  }
  
  // Skip non-http(s) pages
  if (!details.url.startsWith('http://') && !details.url.startsWith('https://')) {
    return;
  }
  
  console.log('Page navigation detected:', details.url);
  
  // If recording is active, re-inject content script and restore state
  if (isRecording) {
    try {
      // Wait a bit for page to start loading
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Inject content script
      await chrome.scripting.executeScript({
        target: { tabId: details.tabId },
        files: ['content/content.js']
      });
      
      console.log('Content script re-injected after navigation');
      
      // Wait for content script to initialize
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // Restore recording state
      await chrome.tabs.sendMessage(details.tabId, {
        type: 'RECORDING_STATUS_UPDATE',
        isRecording: true
      }).catch((error) => {
        console.log('Could not restore recording state yet:', error);
      });
      
      console.log('Recording state restored after navigation');
    } catch (error) {
      console.error('Failed to re-inject content script:', error);
    }
  }
});

/**
 * Extension Lifecycle: Handles installation and updates
 */
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Recordly extension installed successfully');
  } else if (details.reason === 'update') {
    console.log('Recordly extension updated to version', chrome.runtime.getManifest().version);
  }
});
