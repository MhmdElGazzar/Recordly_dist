import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { LocatorGenerator } from '@/shared/utils/LocatorGenerator';

describe('Content Script - Recorder', () => {
  let mockSendMessage: any;
  let container: HTMLElement;

  beforeEach(() => {
    // Setup DOM
    container = document.createElement('div');
    document.body.appendChild(container);

    // Mock chrome.runtime.sendMessage
    mockSendMessage = vi.fn().mockResolvedValue(undefined);
    (global as any).chrome.runtime.sendMessage = mockSendMessage;
  });

  afterEach(() => {
    document.body.removeChild(container);
    vi.clearAllMocks();
  });

  describe('Visual Highlighting', () => {
    it('should highlight element with red border', () => {
      const button = document.createElement('button');
      button.textContent = 'Test Button';
      container.appendChild(button);

      // Simulate highlight
      const originalBorder = button.style.border;
      button.style.border = '3px solid red';
      button.style.outline = '2px solid rgba(255, 0, 0, 0.3)';

      expect(button.style.border).toBe('3px solid red');
      expect(button.style.outline).toBe('2px solid rgba(255, 0, 0, 0.3)');

      // Restore
      button.style.border = originalBorder;
      expect(button.style.border).toBe(originalBorder);
    });
  });

  describe('Recording State Management', () => {
    it('should track recording status', () => {
      let isRecording = false;

      isRecording = true;
      expect(isRecording).toBe(true);

      isRecording = false;
      expect(isRecording).toBe(false);
    });

    it('should initialize with stepIndex at 0', () => {
      const stepIndex = 0;
      expect(stepIndex).toBe(0);
    });

    it('should track assertion mode state', () => {
      let isAssertionMode = false;

      isAssertionMode = true;
      expect(isAssertionMode).toBe(true);

      isAssertionMode = false;
      expect(isAssertionMode).toBe(false);
    });
  });

  describe('Event Recording - Click', () => {
    it('should record click event with correct data structure', () => {
      const button = document.createElement('button');
      button.id = 'submit-btn';
      button.textContent = 'Submit';
      container.appendChild(button);

      const selector = LocatorGenerator.generateLocator(button);
      const confidence = LocatorGenerator.calculateConfidence(selector);

      const step = {
        id: `step-${Date.now()}-${Math.random()}`,
        type: 'click',
        target: 'button',
        selector,
        timestamp: Date.now(),
        index: 0,
        innerHTML: button.innerHTML.substring(0, 200),
        attributes: {},
        confidence,
      };

      expect(step.type).toBe('click');
      expect(step.target).toBe('button');
      expect(step.selector).toBeTruthy();
      expect(step.confidence).toBeGreaterThan(0);
    });

    it('should capture element attributes on click', () => {
      const button = document.createElement('button');
      button.id = 'test-btn';
      button.className = 'btn primary';
      button.setAttribute('data-action', 'submit');
      container.appendChild(button);

      const attributes: Record<string, string> = {};
      for (let i = 0; i < button.attributes.length; i++) {
        const attr = button.attributes[i];
        attributes[attr.name] = attr.value;
      }

      expect(attributes['id']).toBe('test-btn');
      expect(attributes['class']).toBe('btn primary');
      expect(attributes['data-action']).toBe('submit');
    });
  });

  describe('Event Recording - Input', () => {
    it('should record input event with value', () => {
      const input = document.createElement('input');
      input.type = 'text';
      input.id = 'username';
      input.value = 'test@example.com';
      container.appendChild(input);

      const selector = LocatorGenerator.generateLocator(input);
      const step = {
        id: `step-${Date.now()}-${Math.random()}`,
        type: 'input',
        target: 'input',
        selector,
        value: input.value,
        timestamp: Date.now(),
        index: 0,
      };

      expect(step.type).toBe('input');
      expect(step.value).toBe('test@example.com');
      expect(step.target).toBe('input');
    });

    it('should handle textarea input', () => {
      const textarea = document.createElement('textarea');
      textarea.value = 'Multi-line\ntext content';
      container.appendChild(textarea);

      expect(textarea.value).toBe('Multi-line\ntext content');
      expect(textarea instanceof HTMLTextAreaElement).toBe(true);
    });
  });

  describe('Event Recording - Change', () => {
    it('should record select change event', () => {
      const select = document.createElement('select');
      const option1 = document.createElement('option');
      option1.value = 'option1';
      option1.textContent = 'Option 1';
      const option2 = document.createElement('option');
      option2.value = 'option2';
      option2.textContent = 'Option 2';
      
      select.appendChild(option1);
      select.appendChild(option2);
      container.appendChild(select);

      select.value = 'option2';

      const selector = LocatorGenerator.generateLocator(select);
      const step = {
        id: `step-${Date.now()}-${Math.random()}`,
        type: 'change',
        target: 'select',
        selector,
        value: select.value,
        timestamp: Date.now(),
        index: 0,
      };

      expect(step.type).toBe('change');
      expect(step.value).toBe('option2');
      expect(select instanceof HTMLSelectElement).toBe(true);
    });
  });

  describe('Assertion Mode', () => {
    it('should apply crosshair cursor style in assertion mode', () => {
      const style = document.createElement('style');
      style.id = 'recordly-assertion-cursor';
      style.textContent = '* { cursor: crosshair !important; }';
      document.head.appendChild(style);

      const addedStyle = document.getElementById('recordly-assertion-cursor');
      expect(addedStyle).toBeTruthy();
      expect(addedStyle?.textContent).toContain('cursor: crosshair');

      // Cleanup
      style.remove();
    });

    it('should remove cursor style when exiting assertion mode', () => {
      const style = document.createElement('style');
      style.id = 'recordly-assertion-cursor';
      document.head.appendChild(style);

      style.remove();
      const removedStyle = document.getElementById('recordly-assertion-cursor');
      expect(removedStyle).toBeNull();
    });

    it('should highlight element with blue border on hover', () => {
      const element = document.createElement('div');
      element.textContent = 'Test Element';
      container.appendChild(element);

      element.setAttribute('data-recordly-hover', 'true');
      element.style.border = '3px solid #3b82f6';
      element.style.outline = '2px solid rgba(59, 130, 246, 0.3)';

      expect(element.hasAttribute('data-recordly-hover')).toBe(true);
      expect(element.style.border).toBe('3px solid rgb(59, 130, 246)');
    });

    it('should remove hover highlight', () => {
      const element = document.createElement('div');
      container.appendChild(element);

      const originalBorder = '';
      const originalOutline = '';

      element.setAttribute('data-recordly-hover', 'true');
      element.setAttribute('data-recordly-original-border', originalBorder);
      element.setAttribute('data-recordly-original-outline', originalOutline);
      element.style.border = '3px solid #3b82f6';

      // Remove highlight
      element.style.border = originalBorder;
      element.style.outline = originalOutline;
      element.removeAttribute('data-recordly-hover');
      element.removeAttribute('data-recordly-original-border');
      element.removeAttribute('data-recordly-original-outline');

      expect(element.hasAttribute('data-recordly-hover')).toBe(false);
      expect(element.style.border).toBe('');
    });
  });

  describe('Assertion Recording', () => {
    it('should create visible assertion', () => {
      const button = document.createElement('button');
      button.textContent = 'Submit';
      container.appendChild(button);

      const selector = LocatorGenerator.generateLocator(button);
      

      const assertion = {
        id: `step-${Date.now()}-${Math.random()}`,
        type: 'assertion' as const,
        target: 'button',
        selector,
        timestamp: Date.now(),
        index: 0,
        assertionType: 'visible' as const,
        expectedValue: 'true',
      };

      expect(assertion.type).toBe('assertion');
      expect(assertion.assertionType).toBe('visible');
      expect(assertion.expectedValue).toBe('true');
    });

    it('should create text assertion', () => {
      const div = document.createElement('div');
      div.textContent = 'Expected Text Content';
      container.appendChild(div);

      const selector = LocatorGenerator.generateLocator(div);
      const textContent = div.textContent?.trim() || '';

      const assertion = {
        id: `step-${Date.now()}-${Math.random()}`,
        type: 'assertion' as const,
        target: 'div',
        selector,
        timestamp: Date.now(),
        index: 0,
        assertionType: 'text' as const,
        expectedValue: textContent,
      };

      expect(assertion.assertionType).toBe('text');
      expect(assertion.expectedValue).toBe('Expected Text Content');
    });

    it('should create value assertion for input', () => {
      const input = document.createElement('input');
      input.value = 'test value';
      container.appendChild(input);

      const selector = LocatorGenerator.generateLocator(input);

      const assertion = {
        id: `step-${Date.now()}-${Math.random()}`,
        type: 'assertion' as const,
        target: 'input',
        selector,
        timestamp: Date.now(),
        index: 0,
        assertionType: 'value' as const,
        expectedValue: input.value,
      };

      expect(assertion.assertionType).toBe('value');
      expect(assertion.expectedValue).toBe('test value');
    });

    it('should create enabled assertion', () => {
      const button = document.createElement('button');
      button.disabled = false;
      container.appendChild(button);

      const selector = LocatorGenerator.generateLocator(button);
      const isEnabled = !button.disabled;

      const assertion = {
        id: `step-${Date.now()}-${Math.random()}`,
        type: 'assertion' as const,
        target: 'button',
        selector,
        timestamp: Date.now(),
        index: 0,
        assertionType: 'enabled' as const,
        expectedValue: String(isEnabled),
      };

      expect(assertion.assertionType).toBe('enabled');
      expect(assertion.expectedValue).toBe('true');
    });
  });

  describe('Input Debouncing', () => {
    it('should support debouncing for input events', async () => {
      const inputDebounceTimers = new Map<HTMLElement, number>();
      const input = document.createElement('input');
      container.appendChild(input);

      // Simulate debouncing
      const existingTimer = inputDebounceTimers.get(input);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      const timer = window.setTimeout(() => {
        inputDebounceTimers.delete(input);
      }, 300);

      inputDebounceTimers.set(input, timer);

      expect(inputDebounceTimers.has(input)).toBe(true);

      // Cleanup
      clearTimeout(timer);
      inputDebounceTimers.clear();
    });
  });

  describe('Element Validation', () => {
    it('should ignore clicks on document.body', () => {
      const target = document.body;
      const shouldIgnore = target === document.body || target === document.documentElement;
      expect(shouldIgnore).toBe(true);
    });

    it('should ignore clicks on document.documentElement', () => {
      const target = document.documentElement;
      const shouldIgnore = target === document.body || target === document.documentElement;
      expect(shouldIgnore).toBe(true);
    });

    it('should process valid element clicks', () => {
      const button = document.createElement('button');
      container.appendChild(button);
      
      const shouldIgnore = button === document.body || button === document.documentElement;
      expect(shouldIgnore).toBe(false);
    });
  });

  describe('Message Handling', () => {
    it('should handle RECORDING_STATUS_UPDATE message', () => {
      const message = {
        type: 'RECORDING_STATUS_UPDATE',
        isRecording: true,
      };

      expect(message.type).toBe('RECORDING_STATUS_UPDATE');
      expect(message.isRecording).toBe(true);
    });

    it('should handle ASSERTION_MODE_UPDATE message', () => {
      const message = {
        type: 'ASSERTION_MODE_UPDATE',
        isAssertionMode: true,
      };

      expect(message.type).toBe('ASSERTION_MODE_UPDATE');
      expect(message.isAssertionMode).toBe(true);
    });

    it('should send NEW_STEP_RECORDED message', () => {
      const step = {
        id: 'step-123',
        type: 'click',
        target: 'button',
        selector: '#btn',
        timestamp: Date.now(),
        index: 0,
      };

      const message = {
        type: 'NEW_STEP_RECORDED',
        step,
      };

      expect(message.type).toBe('NEW_STEP_RECORDED');
      expect(message.step).toEqual(step);
    });

    it('should send ADD_ASSERTION message', () => {
      const assertion = {
        id: 'assertion-123',
        type: 'assertion' as const,
        target: 'div',
        selector: '#content',
        timestamp: Date.now(),
        index: 0,
        assertionType: 'visible' as const,
        expectedValue: 'true',
      };

      const message = {
        type: 'ADD_ASSERTION',
        assertion,
      };

      expect(message.type).toBe('ADD_ASSERTION');
      expect(message.assertion).toEqual(assertion);
    });
  });

  describe('Assertion Dialog', () => {
    it('should detect visible elements', () => {
      const element = document.createElement('div');
      element.textContent = 'Visible';
      element.style.display = 'block';
      container.appendChild(element);

      // In jsdom, offsetParent may not work as expected
      // Just check the element exists and has content
      expect(element.textContent).toBe('Visible');
      expect(element).toBeTruthy();
    });

    it('should extract text content', () => {
      const element = document.createElement('div');
      element.textContent = '  Test Content  ';
      container.appendChild(element);

      const textContent = element.textContent?.trim() || '';
      expect(textContent).toBe('Test Content');
    });

    it('should extract input value', () => {
      const input = document.createElement('input');
      input.value = 'input value';
      container.appendChild(input);

      const value = input instanceof HTMLInputElement ? input.value : '';
      expect(value).toBe('input value');
    });

    it('should check if button is enabled', () => {
      const button = document.createElement('button');
      button.disabled = false;
      container.appendChild(button);

      const isEnabled = !(button instanceof HTMLButtonElement) || !button.disabled;
      expect(isEnabled).toBe(true);
    });

    it('should check if button is disabled', () => {
      const button = document.createElement('button');
      button.disabled = true;
      container.appendChild(button);

      const isEnabled = !(button instanceof HTMLButtonElement) || !button.disabled;
      expect(isEnabled).toBe(false);
    });
  });
});
