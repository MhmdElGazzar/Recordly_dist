import { LocatorGenerator } from '../shared/utils/LocatorGenerator';
import { AILocatorService, type ElementContext } from '../shared/services/AILocatorService';
import { AssertionDialog } from './ui/AssertionDialog';

console.log('Recordly content script loaded');

// Global flag to track if this script instance is still valid
let isContextValid = true;

// Check if extension context is still valid
function isExtensionContextValid(): boolean {
  if (!isContextValid) return false;
  try {
    // This will throw if context is invalidated
    const valid = !!(chrome.runtime && chrome.runtime.id);
    if (!valid) {
      isContextValid = false;
    }
    return valid;
  } catch {
    isContextValid = false;
    return false;
  }
}

// Mark context as invalid and cleanup
function invalidateContext(): void {
  if (!isContextValid) return;
  isContextValid = false;
  console.warn('[Recordly] Extension context invalidated. Please refresh this page to continue recording.');
  
  // Stop the recorder to remove all listeners
  if (recorder) {
    recorder.cleanup();
  }
}

// Safe message sender that handles context invalidation
async function safeSendMessage(message: any): Promise<boolean> {
  if (!isExtensionContextValid()) {
    invalidateContext();
    return false;
  }
  try {
    await chrome.runtime.sendMessage(message);
    return true;
  } catch (error) {
    const errorMessage = (error as Error).message || '';
    if (errorMessage.includes('Extension context invalidated') || 
        errorMessage.includes('message channel closed') ||
        errorMessage.includes('Receiving end does not exist')) {
      invalidateContext();
    } else {
      console.error('[Recordly] Failed to send message:', error);
    }
    return false;
  }
}

// Visual highlighter
function highlightElement(element: HTMLElement): void {
  if (!isContextValid) return;
  
  const originalBorder = element.style.border;
  const originalOutline = element.style.outline;
  
  element.style.border = '3px solid red';
  element.style.outline = '2px solid rgba(255, 0, 0, 0.3)';
  
  setTimeout(() => {
    element.style.border = originalBorder;
    element.style.outline = originalOutline;
  }, 2000);
}

class Recorder {
  private isRecording = false;
  private isAssertionMode = false;
  private stepIndex = 0;
  private clickListener: ((e: MouseEvent) => void) | null = null;
  private inputListener: ((e: Event) => void) | null = null;
  private changeListener: ((e: Event) => void) | null = null;
  private hoverListener: ((e: MouseEvent) => void) | null = null;
  private inputDebounceTimers: Map<HTMLElement, number> = new Map();
  private lastHoveredElement: HTMLElement | null = null;
  private useAILocators = false;
  private apiKey: string | null = null;
  private model: string = 'gpt-4o-mini';
  private isCleanedUp = false;

  async start(): Promise<void> {
    if (this.isRecording || this.isCleanedUp) return;
    if (!isExtensionContextValid()) {
      invalidateContext();
      return;
    }
    
    this.isRecording = true;
    console.log('Recording started');
    
    // Attach listeners immediately for instant feedback
    this.attachListeners();
    
    // Load AI settings asynchronously in the background (non-blocking)
    this.loadAISettingsAsync();
  }
  
  private async loadAISettingsAsync(): Promise<void> {
    try {
      const settings = await chrome.storage.sync.get(['apiKey', 'model', 'useAILocators']);
      if (settings.apiKey) {
        this.apiKey = settings.apiKey as string;
        this.model = (settings.model as string) || 'gpt-4o-mini';
        this.useAILocators = settings.useAILocators !== false; // Default to true if API key exists
        console.log('AI-powered locators enabled');
      }
    } catch (error) {
      // Context might be invalid
      if (!isExtensionContextValid()) {
        invalidateContext();
        return;
      }
      console.error('Failed to load AI settings:', error);
    }
  }

  stop(): void {
    if (!this.isRecording) return;
    this.isRecording = false;
    this.isAssertionMode = false;
    console.log('Recording stopped');
    this.removeListeners();
    this.removeCursorStyle();
  }

  // Complete cleanup - called when context is invalidated
  cleanup(): void {
    if (this.isCleanedUp) return;
    this.isCleanedUp = true;
    this.isRecording = false;
    this.isAssertionMode = false;
    this.removeListeners();
    this.removeCursorStyle();
    AssertionDialog.close();
    console.log('[Recordly] Recorder cleaned up');
  }

  toggle(): void {
    if (this.isRecording) {
      this.stop();
    } else {
      this.start();
    }
  }

  getRecordingStatus(): boolean {
    return this.isRecording;
  }

  enableAssertionMode(): void {
    if (!isContextValid) {
      console.error('[Recordly] Cannot enable assertion mode: context invalid');
      return;
    }
    
    this.isAssertionMode = true;
    console.log('[Recordly] Assertion mode ENABLED');
    console.log('[Recordly] - Cursor will change to crosshair');
    console.log('[Recordly] - Hover elements to see blue highlight');
    console.log('[Recordly] - Click element to create assertion');
    
    this.applyCursorStyle();
    
    // Ensure hover listener is attached
    if (!this.hoverListener) {
      console.warn('[Recordly] Hover listener not found, reattaching listeners');
      this.attachListeners();
    }
  }

  disableAssertionMode(): void {
    this.isAssertionMode = false;
    console.log('[Recordly] Assertion mode DISABLED');
    
    this.removeCursorStyle();
    
    // Remove any lingering highlights
    if (this.lastHoveredElement) {
      this.lastHoveredElement.style.outline = '';
      this.lastHoveredElement.style.outlineOffset = '';
      this.lastHoveredElement = null;
    }
  }

  private applyCursorStyle(): void {
    const styleId = 'recordly-cursor-style';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        * {
          cursor: crosshair !important;
        }
      `;
      document.head.appendChild(style);
    }
  }

  private removeCursorStyle(): void {
    const style = document.getElementById('recordly-cursor-style');
    if (style) {
      style.remove();
    }
  }

  private attachListeners(): void {
    // Click listener
    this.clickListener = (e: MouseEvent) => {
      // Early exit if context invalid
      if (!isContextValid || this.isCleanedUp) {
        this.cleanup();
        return;
      }
      
      const target = e.target as HTMLElement;
      if (!target || target.id?.startsWith('recordly-')) return;
      
      if (this.isAssertionMode) {
        console.log('[Recordly] Click in assertion mode detected!');
        console.log('[Recordly] Target element:', target.tagName, target.textContent?.substring(0, 30));
        e.preventDefault();
        e.stopPropagation();
        
        const selector = LocatorGenerator.generateLocator(target);
        console.log('[Recordly] Generated selector:', selector);
        console.log('[Recordly] Opening assertion dialog...');
        
        this.showAssertionDialog(target, selector);
        return;
      }
      
      this.recordStep('click', target);
    };
    
    // Input listener with debouncing
    this.inputListener = (e: Event) => {
      // Early exit if context invalid
      if (!isContextValid || this.isCleanedUp) {
        this.cleanup();
        return;
      }
      
      const target = e.target as HTMLInputElement | HTMLTextAreaElement;
      if (!target) return;
      
      // Clear existing timer for this element
      const existingTimer = this.inputDebounceTimers.get(target);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }
      
      // Set new debounce timer
      const timer = window.setTimeout(() => {
        if (!isContextValid || this.isCleanedUp) return;
        this.recordStep('input', target, target.value);
        this.inputDebounceTimers.delete(target);
      }, 500);
      
      this.inputDebounceTimers.set(target, timer);
    };
    
    // Change listener for select elements
    this.changeListener = (e: Event) => {
      // Early exit if context invalid
      if (!isContextValid || this.isCleanedUp) {
        this.cleanup();
        return;
      }
      
      const target = e.target as HTMLSelectElement;
      if (!target || target.tagName !== 'SELECT') return;
      
      this.recordStep('change', target, target.value);
    };
    
    // Hover listener for assertion mode
    this.hoverListener = (e: MouseEvent) => {
      // Early exit if context invalid
      if (!isContextValid || this.isCleanedUp) {
        this.cleanup();
        return;
      }
      
      // Only highlight in assertion mode
      if (!this.isAssertionMode) return;
      
      const target = e.target as HTMLElement;
      if (!target || target.id?.startsWith('recordly-')) return;
      
      // Remove previous highlight
      if (this.lastHoveredElement && this.lastHoveredElement !== target) {
        this.lastHoveredElement.style.outline = '';
        this.lastHoveredElement.style.outlineOffset = '';
      }
      
      // Apply blue highlight for assertion mode (more visible)
      target.style.outline = '3px solid #4A90E2';
      target.style.outlineOffset = '2px';
      this.lastHoveredElement = target;
    };
    
    document.addEventListener('click', this.clickListener, true);
    document.addEventListener('input', this.inputListener, true);
    document.addEventListener('change', this.changeListener, true);
    document.addEventListener('mouseover', this.hoverListener, true);
    
    console.log('Event listeners attached');
  }

  private removeListeners(): void {
    if (this.clickListener) {
      document.removeEventListener('click', this.clickListener, true);
      this.clickListener = null;
    }
    if (this.inputListener) {
      document.removeEventListener('input', this.inputListener, true);
      this.inputListener = null;
    }
    if (this.changeListener) {
      document.removeEventListener('change', this.changeListener, true);
      this.changeListener = null;
    }
    if (this.hoverListener) {
      document.removeEventListener('mouseover', this.hoverListener, true);
      this.hoverListener = null;
    }
    
    // Clear any pending debounce timers
    this.inputDebounceTimers.forEach((timer) => clearTimeout(timer));
    this.inputDebounceTimers.clear();
    
    console.log('Event listeners removed');
  }
  
  private showAssertionDialog(element: HTMLElement, selector: string): void {
    if (!isContextValid) return;
    
    AssertionDialog.show(
      element,
      selector,
      (assertionType, expectedValue) => {
        // Only record if context is still valid
        if (isExtensionContextValid()) {
          this.recordAssertion(element, selector, assertionType, expectedValue);
        }
      },
      () => {
        // Optional: handle dialog close without action
      }
    );
  }

  private recordAssertion(
    element: HTMLElement, 
    selector: string, 
    assertionType: 'visible' | 'text' | 'attribute' | 'value' | 'enabled',
    expectedValue: string
  ): void {
    if (!isContextValid) return;
    
    const confidence = LocatorGenerator.calculateConfidence(selector);
    const attributes: Record<string, string> = {};
    
    for (let i = 0; i < element.attributes.length; i++) {
      const attr = element.attributes[i];
      attributes[attr.name] = attr.value;
    }
    
    const assertion = {
      id: `step-${Date.now()}-${Math.random()}`,
      type: 'assertion' as const,
      target: element.tagName.toLowerCase(),
      selector,
      timestamp: Date.now(),
      index: this.stepIndex++,
      innerHTML: element.innerHTML.substring(0, 200),
      attributes,
      confidence,
      assertionType,
      expectedValue
    };
    
    safeSendMessage({
      type: 'ADD_ASSERTION',
      assertion
    });
    
    highlightElement(element);
  }

  private async recordStep(type: 'click' | 'input' | 'change', target: HTMLElement, value?: string): Promise<void> {
    if (!isContextValid || this.isCleanedUp) return;
    
    const attributes: Record<string, string> = {};
    
    // Capture attributes
    for (let i = 0; i < target.attributes.length; i++) {
      const attr = target.attributes[i];
      attributes[attr.name] = attr.value;
    }
    
    // Generate selector (AI or fallback)
    let selector: string;
    let confidence: number;
    
    if (this.useAILocators && this.apiKey && isContextValid) {
      try {
        // Build element context for AI
        const context: ElementContext = {
          tagName: target.tagName.toLowerCase(),
          id: target.id || undefined,
          className: target.className || undefined,
          attributes,
          textContent: target.textContent?.trim().substring(0, 100) || undefined,
          parentTagName: target.parentElement?.tagName.toLowerCase(),
          siblingCount: target.parentElement?.children.length,
          role: target.getAttribute('role') || undefined
        };
        
        // Get AI-generated locator
        selector = await AILocatorService.generateLocator(context, this.apiKey, this.model);
        confidence = 0.95; // AI-generated locators are high confidence
        console.log('AI-generated locator:', selector);
      } catch (error) {
        // Check if context became invalid during async operation
        if (!isContextValid) return;
        
        console.error('AI locator generation failed, using fallback:', error);
        // Fallback to traditional method
        selector = LocatorGenerator.generateLocator(target);
        confidence = LocatorGenerator.calculateConfidence(selector);
      }
    } else {
      // Use traditional locator generator
      selector = LocatorGenerator.generateLocator(target);
      confidence = LocatorGenerator.calculateConfidence(selector);
    }
    
    // Final context check before sending
    if (!isContextValid) return;
    
    const step = {
      id: `step-${Date.now()}-${Math.random()}`,
      type,
      target: target.tagName.toLowerCase(),
      selector,
      value,
      timestamp: Date.now(),
      index: this.stepIndex++,
      innerHTML: target.innerHTML.substring(0, 200), // Limit size
      attributes,
      confidence
    };
    
    // Send to side panel
    safeSendMessage({
      type: 'NEW_STEP_RECORDED',
      step
    });
  }
}

// Initialize recorder
const recorder = new Recorder();

// Listen for messages from side panel with error handling
function setupMessageListener(): void {
  try {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      // Check context validity first
      if (!isContextValid) {
        return false;
      }
      
      console.log('Content script received message:', message);

      try {
        if (message.type === 'RECORDING_STATUS_UPDATE') {
          // Start/stop immediately and respond without waiting
          if (message.isRecording) {
            recorder.start(); // Now non-blocking - settings load in background
          } else {
            recorder.stop();
          }
          // Respond immediately for instant UI feedback
          sendResponse({ success: true, isRecording: recorder.getRecordingStatus() });
          return true;
        } else if (message.type === 'ASSERTION_MODE_UPDATE') {
          console.log(`[Recordly Content] Received ASSERTION_MODE_UPDATE: ${message.isAssertionMode}`);
          
          if (message.isAssertionMode) {
            recorder.enableAssertionMode();
          } else {
            recorder.disableAssertionMode();
          }
          
          // Send response synchronously
          sendResponse({ success: true, isAssertionMode: message.isAssertionMode });
          return true;
        } else if (message.type === 'VALIDATE_SELECTOR') {
          try {
            const selector = message.selector;
            let elements: NodeListOf<Element> | null = null;
            let error: string | null = null;
            let valid = false;

            // Try CSS selector
            try {
              elements = document.querySelectorAll(selector);
              valid = elements.length > 0;
            } catch (cssError) {
              // Try XPath if CSS fails
              try {
                const xpathResult = document.evaluate(
                  selector,
                  document,
                  null,
                  XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
                  null
                );
                const count = xpathResult.snapshotLength;
                valid = count > 0;
                sendResponse({ valid, count, error: null });
                return true;
              } catch (xpathError) {
                error = 'Invalid selector syntax';
                valid = false;
              }
            }

            // Highlight matching elements (optional visual feedback)
            if (valid && elements && elements.length > 0) {
              const elementsArray = Array.from(elements);
              elementsArray.forEach((el) => {
                if (el instanceof HTMLElement) {
                  const originalOutline = el.style.outline;
                  el.style.outline = '3px solid orange';
                  setTimeout(() => {
                    el.style.outline = originalOutline;
                  }, 3000);
                }
              });
            }

            sendResponse({
              valid,
              count: elements ? elements.length : 0,
              error,
            });
            return true;
          } catch (error) {
            sendResponse({
              valid: false,
              count: 0,
              error: error instanceof Error ? error.message : 'Validation failed',
            });
            return true;
          }
        }
      } catch (error) {
        console.error('[Recordly] Error handling message:', error);
        invalidateContext();
        // Send error response
        try {
          sendResponse({ success: false, error: 'Message handling failed' });
        } catch (e) {
          console.error('[Recordly] Failed to send error response:', e);
        }
      }

      // Only return false if we didn't handle the message
      return false;
    });
  } catch (error) {
    console.error('[Recordly] Failed to setup message listener:', error);
    invalidateContext();
  }
}

// Setup the message listener
setupMessageListener();

// Periodic check for context validity (every 5 seconds)
const contextCheckInterval = setInterval(() => {
  if (!isExtensionContextValid()) {
    invalidateContext();
    clearInterval(contextCheckInterval);
  }
}, 5000);

console.log('Recordly content script ready');
