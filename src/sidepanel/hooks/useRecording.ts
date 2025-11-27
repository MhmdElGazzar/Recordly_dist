import { useState, useCallback, useEffect } from 'react';

export const useRecording = (
  isAssertionMode: boolean,
  setAssertionMode: (value: boolean) => void,
  toggleAssertionMode: () => Promise<void>
) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isTogglingRecording, setIsTogglingRecording] = useState(false);
  const [navigationMessage, setNavigationMessage] = useState<string | null>(null);
  const [, setForceUpdateCounter] = useState(0);

  // Debug logging
  useEffect(() => {
    console.log('[useRecording] isRecording state changed to:', isRecording);
  }, [isRecording]);

  useEffect(() => {
    console.log('[useRecording] isTogglingRecording state changed to:', isTogglingRecording);
  }, [isTogglingRecording]);

  // Handle navigation events
  useEffect(() => {
    const handleNavigation = (details: chrome.webNavigation.WebNavigationTransitionCallbackDetails) => {
      if (details.frameId === 0 && isRecording) {
        setNavigationMessage('Navigated to new page - recording continues...');
        setTimeout(() => setNavigationMessage(null), 3000);
      }
    };
    
    // Only add listener if the API is available (it might not be in some contexts)
    if (chrome.webNavigation && chrome.webNavigation.onCommitted) {
      chrome.webNavigation.onCommitted.addListener(handleNavigation);
      return () => {
        chrome.webNavigation.onCommitted.removeListener(handleNavigation);
      };
    }
  }, [isRecording]);

  const toggleRecording = useCallback(async () => {
    if (isTogglingRecording) return; // Prevent double-click
    
    setIsTogglingRecording(true);
    const newStatus = !isRecording;
    console.log(`[useRecording] Toggling recording to: ${newStatus}`);
    
    if (!newStatus && isAssertionMode) {
      setAssertionMode(false);
      await toggleAssertionMode();
    }

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab?.id || !tab.url) {
        console.error('[useRecording] No active tab');
        alert('Please navigate to a web page first.');
        setIsTogglingRecording(false);
        return;
      }
      
      const restrictedProtocols = ['chrome://', 'chrome-extension://', 'edge://', 'about:', 'view-source:'];
      if (restrictedProtocols.some(protocol => tab.url!.startsWith(protocol))) {
        console.error('[useRecording] Restricted page:', tab.url);
        alert('Recording cannot start on this page. Please navigate to a regular website.');
        setIsTogglingRecording(false);
        return;
      }
      
      // Inject content script if starting recording
      if (newStatus) {
        try {
          console.log('[useRecording] Injecting content script...');
          await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content/content.js']
          });
          // Removed artificial 100ms delay for faster response
          console.log('[useRecording] Content script injected');
        } catch (error) {
          console.log('[useRecording] Content script already injected or injection failed:', error);
        }
      }
      
      // Update UI state immediately for instant visual feedback
      console.log(`[useRecording] Setting isRecording to: ${newStatus}`);
      setIsRecording(newStatus);
      setForceUpdateCounter(prev => prev + 1);
      setIsTogglingRecording(false);
      
      // Send messages to content script and background in parallel (non-blocking)
      console.log(`[useRecording] Sending RECORDING_STATUS_UPDATE to tab ${tab.id}`);
      Promise.all([
        chrome.tabs.sendMessage(tab.id, {
          type: 'RECORDING_STATUS_UPDATE',
          isRecording: newStatus
        }).catch(err => console.error('[useRecording] Content script message failed:', err)),
        chrome.runtime.sendMessage({
          type: 'RECORDING_STATUS_UPDATE',
          isRecording: newStatus
        }).catch(err => console.error('[useRecording] Background message failed:', err))
      ]).then(() => {
        console.log('[useRecording] Recording state updated successfully');
        console.log('[useRecording] Current isRecording:', newStatus);
      });
      
    } catch (error) {
      console.error('[useRecording] Toggle recording error:', error);
      // Try to update state anyway based on intent
      console.log(`[useRecording] Error occurred, but setting recording state to: ${newStatus}`);
      setIsRecording(newStatus);
      setIsTogglingRecording(false);
    }
    
    console.log('[useRecording] Toggle recording complete');
  }, [isRecording, isTogglingRecording, isAssertionMode, setAssertionMode, toggleAssertionMode]);

  return {
    isRecording,
    setIsRecording, // Exported for clearing recording
    isTogglingRecording,
    navigationMessage,
    toggleRecording
  };
};


