import { useState, useCallback } from 'react';

export const useAssertionMode = (isRecording: boolean) => {
  const [isAssertionMode, setIsAssertionMode] = useState(false);
  const [isTogglingAssertion, setIsTogglingAssertion] = useState(false);

  const toggleAssertionMode = useCallback(async () => {
    if (isTogglingAssertion) return; // Prevent double-click
    
    if (!isRecording) {
      alert('Please start recording first!');
      return;
    }
    
    setIsTogglingAssertion(true);
    const newStatus = !isAssertionMode;
    console.log(`[useAssertionMode] Toggling assertion mode to: ${newStatus}`);
    setIsAssertionMode(newStatus);

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab?.id) {
        console.error('[useAssertionMode] No active tab found');
        setIsAssertionMode(!newStatus); // Revert state
        alert('No active tab found. Please ensure you have a web page open.');
        return;
      }
      
      console.log(`[useAssertionMode] Sending ASSERTION_MODE_UPDATE to tab ${tab.id}, isAssertionMode: ${newStatus}`);
      
      const response = await chrome.tabs.sendMessage(tab.id, {
        type: 'ASSERTION_MODE_UPDATE',
        isAssertionMode: newStatus
      });
      
      console.log('[useAssertionMode] Assertion mode message response:', response);
      
      if (response && response.success) {
        console.log(`[useAssertionMode] Assertion mode ${newStatus ? 'enabled' : 'disabled'} successfully`);
      }
    } catch (error) {
      console.error('[useAssertionMode] Failed to send assertion mode status:', error);
      setIsAssertionMode(!newStatus); // Revert state on error
      alert(`Failed to ${newStatus ? 'enable' : 'disable'} assertion mode. Please try refreshing the page.`);
    } finally {
      setIsTogglingAssertion(false);
    }
  }, [isAssertionMode, isTogglingAssertion, isRecording]);

  return {
    isAssertionMode,
    setIsAssertionMode, // Exported so useRecording can reset it
    isTogglingAssertion,
    toggleAssertionMode
  };
};


