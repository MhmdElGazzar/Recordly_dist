(function() {
  "use strict";
  class LocatorGenerator {
    static DYNAMIC_ID_PATTERN = /\d+|ember|guid|uuid|random/i;
    /**
     * Generate the best possible locator for an element
     * Following priority order: test attributes > aria > id > classes > text > css path
     */
    static generateLocator(element) {
      const testId = element.getAttribute("data-testid") || element.getAttribute("data-test");
      if (testId) {
        return `[data-testid="${testId}"]`;
      }
      const ariaLabel = element.getAttribute("aria-label");
      if (ariaLabel) {
        return `[aria-label="${this.escapeSelector(ariaLabel)}"]`;
      }
      const placeholder = element.getAttribute("placeholder");
      if (placeholder && element instanceof HTMLInputElement) {
        return `input[placeholder="${this.escapeSelector(placeholder)}"]`;
      }
      if (element.id && !this.isDynamicId(element.id)) {
        return `#${element.id}`;
      }
      const classSelector = this.generateUniqueClassSelector(element);
      if (classSelector) {
        return classSelector;
      }
      const textSelector = this.generateTextSelector(element);
      if (textSelector) {
        return textSelector;
      }
      return this.generateCssPath(element);
    }
    /**
     * Check if ID appears to be dynamically generated
     */
    static isDynamicId(id) {
      return this.DYNAMIC_ID_PATTERN.test(id);
    }
    /**
     * Generate unique class-based selector
     */
    static generateUniqueClassSelector(element) {
      if (!element.className || typeof element.className !== "string") {
        return null;
      }
      const classes = element.className.trim().split(/\s+/).filter(Boolean);
      if (classes.length === 0) {
        return null;
      }
      const tagName = element.tagName.toLowerCase();
      for (const cls of classes) {
        if (this.isUtilityClass(cls)) {
          continue;
        }
        const selector = `${tagName}.${cls}`;
        if (this.isUnique(selector, element)) {
          return selector;
        }
      }
      if (classes.length > 1) {
        const meaningfulClasses = classes.filter((cls) => !this.isUtilityClass(cls));
        if (meaningfulClasses.length > 0) {
          const selector = `${tagName}.${meaningfulClasses.join(".")}`;
          if (this.isUnique(selector, element)) {
            return selector;
          }
        }
      }
      if (classes.length > 1) {
        const selector = `${tagName}.${classes.join(".")}`;
        if (this.isUnique(selector, element)) {
          return selector;
        }
      }
      return null;
    }
    /**
     * Check if class name is a utility class (should be avoided in selectors)
     */
    static isUtilityClass(className) {
      const utilityPatterns = [
        /^(m|p|mt|mb|ml|mr|mx|my|pt|pb|pl|pr|px|py)-/,
        // margin/padding
        /^(w|h|min-w|min-h|max-w|max-h)-/,
        // width/height
        /^(text|font|leading|tracking)-/,
        // typography
        /^(bg|border|rounded|shadow)-/,
        // visual
        /^(flex|grid|block|inline|hidden|visible)-/,
        // layout
        /^(absolute|relative|fixed|sticky)-/,
        // positioning
        /^(opacity|z)-/,
        // z-index/opacity
        /^(hover|focus|active|disabled):/
        // states
      ];
      return utilityPatterns.some((pattern) => pattern.test(className));
    }
    /**
     * Generate text-based selector for elements with meaningful text
     */
    static generateTextSelector(element) {
      const tagName = element.tagName.toLowerCase();
      if (!["button", "a", "label", "span", "div", "p", "h1", "h2", "h3", "h4", "h5", "h6"].includes(tagName)) {
        return null;
      }
      let text = this.getDirectTextContent(element);
      if (!text) {
        text = element.textContent?.trim() || "";
      }
      if (!text || text.length > 100) {
        return null;
      }
      const selector = `${tagName}:has-text("${this.escapeSelector(text)}")`;
      if (text.length < 50 && text.length > 2) {
        return `text=${this.escapeSelector(text)}`;
      }
      return selector;
    }
    /**
     * Get direct text content (not from child elements)
     */
    static getDirectTextContent(element) {
      let text = "";
      for (const node of Array.from(element.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE) {
          text += node.textContent || "";
        }
      }
      return text.trim();
    }
    /**
     * Generate CSS path from root or nearest parent with ID
     */
    static generateCssPath(element) {
      const path = [];
      let current = element;
      while (current && current !== document.body) {
        let selector = current.tagName.toLowerCase();
        if (current.id && !this.isDynamicId(current.id)) {
          selector = `#${current.id}`;
          path.unshift(selector);
          break;
        }
        if (current.parentElement) {
          const siblings = Array.from(current.parentElement.children).filter(
            (el) => el.tagName === current.tagName
          );
          if (siblings.length > 1) {
            const index = siblings.indexOf(current) + 1;
            selector += `:nth-child(${index})`;
          }
        }
        path.unshift(selector);
        current = current.parentElement;
      }
      return path.join(" > ");
    }
    /**
     * Check if selector uniquely identifies the element
     */
    static isUnique(selector, element) {
      try {
        const matches = document.querySelectorAll(selector);
        return matches.length === 1 && matches[0] === element;
      } catch {
        return false;
      }
    }
    /**
     * Escape special characters in selector values
     */
    static escapeSelector(value) {
      return value.replace(/["'\\]/g, "\\$&");
    }
    /**
     * Calculate confidence score for generated selector (0-100)
     */
    static calculateConfidence(selector) {
      if (selector.includes("[data-testid")) return 1;
      if (selector.includes("[data-test")) return 1;
      if (selector.includes("[aria-label")) return 0.9;
      if (selector.includes("[placeholder")) return 0.9;
      if (selector.startsWith("#")) return 0.8;
      if (selector.includes(".") && !selector.includes(">")) return 0.7;
      if (selector.includes(":has-text")) return 0.6;
      return 0.4;
    }
  }
  class AILocatorService {
    static API_URL = "https://api.openai.com/v1/chat/completions";
    static CACHE = /* @__PURE__ */ new Map();
    static MAX_CACHE_SIZE = 100;
    /**
     * Generate optimal locator using AI
     */
    static async generateLocator(elementContext, apiKey, model = "gpt-4o-mini") {
      const cacheKey = this.createCacheKey(elementContext);
      if (this.CACHE.has(cacheKey)) {
        return this.CACHE.get(cacheKey);
      }
      try {
        const locator = await this.callOpenAI(elementContext, apiKey, model);
        this.cacheLocator(cacheKey, locator);
        return locator;
      } catch (error) {
        console.error("AI locator generation failed, using fallback:", error);
        return this.generateFallbackLocator(elementContext);
      }
    }
    /**
     * Call OpenAI API to generate locator
     */
    static async callOpenAI(context, apiKey, model) {
      const systemPrompt = this.getSystemPrompt();
      const userPrompt = this.buildUserPrompt(context);
      const response = await fetch(this.API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          temperature: 0.1,
          // Low temperature for consistent results
          max_tokens: 4e3
          // Short response needed
        })
      });
      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status}`);
      }
      const data = await response.json();
      const locator = data.choices[0]?.message?.content?.trim();
      if (!locator) {
        throw new Error("No locator returned from AI");
      }
      return locator;
    }
    /**
     * System prompt for AI locator generation
     */
    static getSystemPrompt() {
      return `You are an expert test automation engineer specializing in creating robust, maintainable element locators for Playwright and Selenium.

Your task is to analyze an HTML element and generate THE SINGLE BEST CSS selector or locator for it.

PRIORITY ORDER (choose the highest applicable):
1. **id** attribute (ONLY if it's NOT dynamic - avoid IDs with numbers, UUIDs, timestamps) 
2.**data-testid** or **data-test** attributes (ALWAYS prefer these if available)
3. name , class name , tag name , placeholder attributes if they are unique and semantic
4. **aria-label**, **aria-labelledby**, or **role** attributes (great for accessibility)
4. **name** attribute (for form inputs)
5. **placeholder** attribute (for inputs)
6. **Unique class combinations** (avoid utility classes like 'mt-4', 'px-2', 'bg-blue-500')
7. **Text content** (for buttons, links, headings - use text= format)
8. **CSS path with nth-child** (LAST RESORT only)

RULES:
- Output ONLY the selector string, nothing else
- No explanations, no markdown, no quotes around the selector
- Prefer shorter, more maintainable selectors
- Avoid selectors that will break if:
  - Styling changes (avoid utility classes)
  - Content is translated (avoid text if other options exist)
  - Order changes (avoid nth-child unless necessary)
- For text-based selectors, use format: text=Button Text
- For data attributes, use format: [data-testid="value"]
- For ARIA, use format: [aria-label="value"]
- For classes, use format: button.submit-btn (include tag name)

EXAMPLES:
Input: <button data-testid="submit-btn">Submit</button>
Output: [data-testid="submit-btn"]

Input: <button aria-label="Close dialog">X</button>
Output: [aria-label="Close dialog"]

Input: <input id="email-123" name="email" placeholder="Enter email">
Output: input[name="email"]

Input: <button class="btn btn-primary submit-button">Submit</button>
Output: button.submit-button

Input: <a href="/about">About Us</a>
Output: text=About Us

Input: <div class="mt-4 px-2 bg-blue-500 card-container">
Output: div.card-container`;
    }
    /**
     * Build user prompt with element context
     */
    static buildUserPrompt(context) {
      const parts = [];
      parts.push(`Analyze this element and provide the BEST selector:
`);
      parts.push(`<${context.tagName}`);
      if (context.id) {
        parts.push(` id="${context.id}"`);
      }
      if (context.className) {
        parts.push(` class="${context.className}"`);
      }
      for (const [key, value] of Object.entries(context.attributes)) {
        if (key !== "id" && key !== "class") {
          parts.push(` ${key}="${value}"`);
        }
      }
      parts.push(`>`);
      if (context.textContent && context.textContent.length < 100) {
        parts.push(context.textContent);
      }
      parts.push(`</${context.tagName}>`);
      if (context.parentTagName) {
        parts.push(`

Parent: <${context.parentTagName}>`);
      }
      if (context.siblingCount) {
        parts.push(`
Siblings: ${context.siblingCount}`);
      }
      parts.push(`

Provide ONLY the selector string:`);
      return parts.join("");
    }
    /**
     * Generate fallback locator if AI fails
     */
    static generateFallbackLocator(context) {
      if (context.attributes["data-testid"]) {
        return `[data-testid="${context.attributes["data-testid"]}"]`;
      }
      if (context.attributes["aria-label"]) {
        return `[aria-label="${context.attributes["aria-label"]}"]`;
      }
      if (context.id && !this.isDynamicId(context.id)) {
        return `#${context.id}`;
      }
      if (context.attributes["name"]) {
        return `${context.tagName}[name="${context.attributes["name"]}"]`;
      }
      if (context.textContent && context.textContent.length < 50) {
        return `text=${context.textContent}`;
      }
      if (context.className) {
        const firstClass = context.className.split(" ")[0];
        return `${context.tagName}.${firstClass}`;
      }
      return context.tagName;
    }
    /**
     * Check if ID is dynamic
     */
    static isDynamicId(id) {
      return /\d{3,}|uuid|guid|random|ember|react/i.test(id);
    }
    /**
     * Create cache key from element context
     */
    static createCacheKey(context) {
      return JSON.stringify({
        tag: context.tagName,
        id: context.id,
        class: context.className,
        attrs: context.attributes,
        text: context.textContent?.substring(0, 50)
      });
    }
    /**
     * Cache locator with LRU eviction
     */
    static cacheLocator(key, locator) {
      if (this.CACHE.size >= this.MAX_CACHE_SIZE) {
        const firstKey = this.CACHE.keys().next().value;
        if (firstKey) {
          this.CACHE.delete(firstKey);
        }
      }
      this.CACHE.set(key, locator);
    }
    /**
     * Clear cache (useful for testing)
     */
    static clearCache() {
      this.CACHE.clear();
    }
  }
  class AssertionDialog {
    static OVERLAY_ID = "recordly-assertion-overlay";
    static DIALOG_ID = "recordly-assertion-dialog";
    static show(element, selector, onAdd, onClose) {
      this.close();
      const overlay = document.createElement("div");
      overlay.id = this.OVERLAY_ID;
      overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      z-index: 999998;
    `;
      const dialog = document.createElement("div");
      dialog.id = this.DIALOG_ID;
      dialog.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      padding: 24px;
      border-radius: 12px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
      z-index: 999999;
      min-width: 320px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    `;
      const elementText = element.textContent?.trim().substring(0, 50) || "";
      const elementValue = element.value || "";
      dialog.innerHTML = `
      <h3 style="margin: 0 0 16px 0; font-size: 18px; color: #1a1a1a;">Add Assertion</h3>
      <p style="margin: 0 0 12px 0; font-size: 14px; color: #666;">
        Element: <code style="background: #f0f0f0; padding: 2px 6px; border-radius: 4px;">${element.tagName.toLowerCase()}</code>
      </p>
      <p style="margin: 0 0 16px 0; font-size: 13px; color: #888; word-break: break-all;">
        Selector: <code style="background: #f0f0f0; padding: 2px 6px; border-radius: 4px;">${selector}</code>
      </p>
      
      <label style="display: block; margin-bottom: 12px;">
        <span style="display: block; font-size: 14px; font-weight: 500; margin-bottom: 4px;">Assertion Type</span>
        <select id="recordly-assertion-type" style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 8px; font-size: 14px;">
          <option value="visible">Element is Visible</option>
          <option value="text">Contains Text</option>
          <option value="value">Has Value</option>
          <option value="attribute">Has Attribute</option>
          <option value="enabled">Is Enabled</option>
        </select>
      </label>
      
      <label style="display: block; margin-bottom: 20px;">
        <span style="display: block; font-size: 14px; font-weight: 500; margin-bottom: 4px;">Expected Value</span>
        <input 
          type="text" 
          id="recordly-assertion-value" 
          value="${elementText || elementValue}"
          placeholder="Expected value..."
          style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 8px; font-size: 14px; box-sizing: border-box;"
        />
      </label>
      
      <div style="display: flex; gap: 10px; justify-content: flex-end;">
        <button id="recordly-assertion-cancel" style="padding: 10px 20px; border: 1px solid #ddd; background: white; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 500;">
          Cancel
        </button>
        <button id="recordly-assertion-add" style="padding: 10px 20px; border: none; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: white; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 500;">
          Add Assertion
        </button>
      </div>
    `;
      document.body.appendChild(overlay);
      document.body.appendChild(dialog);
      const addBtn = document.getElementById("recordly-assertion-add");
      const cancelBtn = document.getElementById("recordly-assertion-cancel");
      const typeSelect = document.getElementById("recordly-assertion-type");
      const valueInput = document.getElementById("recordly-assertion-value");
      addBtn?.addEventListener("click", () => {
        const assertionType = typeSelect.value;
        const expectedValue = valueInput.value;
        onAdd(assertionType, expectedValue);
        this.close();
      });
      cancelBtn?.addEventListener("click", () => {
        this.close();
        onClose();
      });
      overlay.addEventListener("click", () => {
        this.close();
        onClose();
      });
      valueInput?.focus();
    }
    static close() {
      const dialog = document.getElementById(this.DIALOG_ID);
      const overlay = document.getElementById(this.OVERLAY_ID);
      if (dialog) dialog.remove();
      if (overlay) overlay.remove();
    }
  }
  console.log("Recordly content script loaded");
  let isContextValid = true;
  function isExtensionContextValid() {
    if (!isContextValid) return false;
    try {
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
  function invalidateContext() {
    if (!isContextValid) return;
    isContextValid = false;
    console.warn("[Recordly] Extension context invalidated. Please refresh this page to continue recording.");
    if (recorder) {
      recorder.cleanup();
    }
  }
  async function safeSendMessage(message) {
    if (!isExtensionContextValid()) {
      invalidateContext();
      return false;
    }
    try {
      await chrome.runtime.sendMessage(message);
      return true;
    } catch (error) {
      const errorMessage = error.message || "";
      if (errorMessage.includes("Extension context invalidated") || errorMessage.includes("message channel closed") || errorMessage.includes("Receiving end does not exist")) {
        invalidateContext();
      } else {
        console.error("[Recordly] Failed to send message:", error);
      }
      return false;
    }
  }
  function highlightElement(element) {
    if (!isContextValid) return;
    const originalBorder = element.style.border;
    const originalOutline = element.style.outline;
    element.style.border = "3px solid red";
    element.style.outline = "2px solid rgba(255, 0, 0, 0.3)";
    setTimeout(() => {
      element.style.border = originalBorder;
      element.style.outline = originalOutline;
    }, 2e3);
  }
  class Recorder {
    isRecording = false;
    isAssertionMode = false;
    stepIndex = 0;
    clickListener = null;
    inputListener = null;
    changeListener = null;
    hoverListener = null;
    inputDebounceTimers = /* @__PURE__ */ new Map();
    lastHoveredElement = null;
    useAILocators = false;
    apiKey = null;
    model = "gpt-4o-mini";
    isCleanedUp = false;
    async start() {
      if (this.isRecording || this.isCleanedUp) return;
      if (!isExtensionContextValid()) {
        invalidateContext();
        return;
      }
      this.isRecording = true;
      console.log("Recording started");
      this.attachListeners();
      this.loadAISettingsAsync();
    }
    async loadAISettingsAsync() {
      try {
        const settings = await chrome.storage.sync.get(["apiKey", "model", "useAILocators"]);
        if (settings.apiKey) {
          this.apiKey = settings.apiKey;
          this.model = settings.model || "gpt-4o-mini";
          this.useAILocators = settings.useAILocators !== false;
          console.log("AI-powered locators enabled");
        }
      } catch (error) {
        if (!isExtensionContextValid()) {
          invalidateContext();
          return;
        }
        console.error("Failed to load AI settings:", error);
      }
    }
    stop() {
      if (!this.isRecording) return;
      this.isRecording = false;
      this.isAssertionMode = false;
      console.log("Recording stopped");
      this.removeListeners();
      this.removeCursorStyle();
    }
    // Complete cleanup - called when context is invalidated
    cleanup() {
      if (this.isCleanedUp) return;
      this.isCleanedUp = true;
      this.isRecording = false;
      this.isAssertionMode = false;
      this.removeListeners();
      this.removeCursorStyle();
      AssertionDialog.close();
      console.log("[Recordly] Recorder cleaned up");
    }
    toggle() {
      if (this.isRecording) {
        this.stop();
      } else {
        this.start();
      }
    }
    getRecordingStatus() {
      return this.isRecording;
    }
    enableAssertionMode() {
      if (!isContextValid) {
        console.error("[Recordly] Cannot enable assertion mode: context invalid");
        return;
      }
      this.isAssertionMode = true;
      console.log("[Recordly] Assertion mode ENABLED");
      console.log("[Recordly] - Cursor will change to crosshair");
      console.log("[Recordly] - Hover elements to see blue highlight");
      console.log("[Recordly] - Click element to create assertion");
      this.applyCursorStyle();
      if (!this.hoverListener) {
        console.warn("[Recordly] Hover listener not found, reattaching listeners");
        this.attachListeners();
      }
    }
    disableAssertionMode() {
      this.isAssertionMode = false;
      console.log("[Recordly] Assertion mode DISABLED");
      this.removeCursorStyle();
      if (this.lastHoveredElement) {
        this.lastHoveredElement.style.outline = "";
        this.lastHoveredElement.style.outlineOffset = "";
        this.lastHoveredElement = null;
      }
    }
    applyCursorStyle() {
      const styleId = "recordly-cursor-style";
      if (!document.getElementById(styleId)) {
        const style = document.createElement("style");
        style.id = styleId;
        style.textContent = `
        * {
          cursor: crosshair !important;
        }
      `;
        document.head.appendChild(style);
      }
    }
    removeCursorStyle() {
      const style = document.getElementById("recordly-cursor-style");
      if (style) {
        style.remove();
      }
    }
    attachListeners() {
      this.clickListener = (e) => {
        if (!isContextValid || this.isCleanedUp) {
          this.cleanup();
          return;
        }
        const target = e.target;
        if (!target || target.id?.startsWith("recordly-")) return;
        if (this.isAssertionMode) {
          console.log("[Recordly] Click in assertion mode detected!");
          console.log("[Recordly] Target element:", target.tagName, target.textContent?.substring(0, 30));
          e.preventDefault();
          e.stopPropagation();
          const selector = LocatorGenerator.generateLocator(target);
          console.log("[Recordly] Generated selector:", selector);
          console.log("[Recordly] Opening assertion dialog...");
          this.showAssertionDialog(target, selector);
          return;
        }
        this.recordStep("click", target);
      };
      this.inputListener = (e) => {
        if (!isContextValid || this.isCleanedUp) {
          this.cleanup();
          return;
        }
        const target = e.target;
        if (!target) return;
        const existingTimer = this.inputDebounceTimers.get(target);
        if (existingTimer) {
          clearTimeout(existingTimer);
        }
        const timer = window.setTimeout(() => {
          if (!isContextValid || this.isCleanedUp) return;
          this.recordStep("input", target, target.value);
          this.inputDebounceTimers.delete(target);
        }, 500);
        this.inputDebounceTimers.set(target, timer);
      };
      this.changeListener = (e) => {
        if (!isContextValid || this.isCleanedUp) {
          this.cleanup();
          return;
        }
        const target = e.target;
        if (!target || target.tagName !== "SELECT") return;
        this.recordStep("change", target, target.value);
      };
      this.hoverListener = (e) => {
        if (!isContextValid || this.isCleanedUp) {
          this.cleanup();
          return;
        }
        if (!this.isAssertionMode) return;
        const target = e.target;
        if (!target || target.id?.startsWith("recordly-")) return;
        if (this.lastHoveredElement && this.lastHoveredElement !== target) {
          this.lastHoveredElement.style.outline = "";
          this.lastHoveredElement.style.outlineOffset = "";
        }
        target.style.outline = "3px solid #4A90E2";
        target.style.outlineOffset = "2px";
        this.lastHoveredElement = target;
      };
      document.addEventListener("click", this.clickListener, true);
      document.addEventListener("input", this.inputListener, true);
      document.addEventListener("change", this.changeListener, true);
      document.addEventListener("mouseover", this.hoverListener, true);
      console.log("Event listeners attached");
    }
    removeListeners() {
      if (this.clickListener) {
        document.removeEventListener("click", this.clickListener, true);
        this.clickListener = null;
      }
      if (this.inputListener) {
        document.removeEventListener("input", this.inputListener, true);
        this.inputListener = null;
      }
      if (this.changeListener) {
        document.removeEventListener("change", this.changeListener, true);
        this.changeListener = null;
      }
      if (this.hoverListener) {
        document.removeEventListener("mouseover", this.hoverListener, true);
        this.hoverListener = null;
      }
      this.inputDebounceTimers.forEach((timer) => clearTimeout(timer));
      this.inputDebounceTimers.clear();
      console.log("Event listeners removed");
    }
    showAssertionDialog(element, selector) {
      if (!isContextValid) return;
      AssertionDialog.show(
        element,
        selector,
        (assertionType, expectedValue) => {
          if (isExtensionContextValid()) {
            this.recordAssertion(element, selector, assertionType, expectedValue);
          }
        },
        () => {
        }
      );
    }
    recordAssertion(element, selector, assertionType, expectedValue) {
      if (!isContextValid) return;
      const confidence = LocatorGenerator.calculateConfidence(selector);
      const attributes = {};
      for (let i = 0; i < element.attributes.length; i++) {
        const attr = element.attributes[i];
        attributes[attr.name] = attr.value;
      }
      const assertion = {
        id: `step-${Date.now()}-${Math.random()}`,
        type: "assertion",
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
        type: "ADD_ASSERTION",
        assertion
      });
      highlightElement(element);
    }
    async recordStep(type, target, value) {
      if (!isContextValid || this.isCleanedUp) return;
      const attributes = {};
      for (let i = 0; i < target.attributes.length; i++) {
        const attr = target.attributes[i];
        attributes[attr.name] = attr.value;
      }
      let selector;
      let confidence;
      if (this.useAILocators && this.apiKey && isContextValid) {
        try {
          const context = {
            tagName: target.tagName.toLowerCase(),
            id: target.id || void 0,
            className: target.className || void 0,
            attributes,
            textContent: target.textContent?.trim().substring(0, 100) || void 0,
            parentTagName: target.parentElement?.tagName.toLowerCase(),
            siblingCount: target.parentElement?.children.length,
            role: target.getAttribute("role") || void 0
          };
          selector = await AILocatorService.generateLocator(context, this.apiKey, this.model);
          confidence = 95;
          console.log("AI-generated locator:", selector);
        } catch (error) {
          if (!isContextValid) return;
          console.error("AI locator generation failed, using fallback:", error);
          selector = LocatorGenerator.generateLocator(target);
          confidence = LocatorGenerator.calculateConfidence(selector);
        }
      } else {
        selector = LocatorGenerator.generateLocator(target);
        confidence = LocatorGenerator.calculateConfidence(selector);
      }
      if (!isContextValid) return;
      const step = {
        id: `step-${Date.now()}-${Math.random()}`,
        type,
        target: target.tagName.toLowerCase(),
        selector,
        value,
        timestamp: Date.now(),
        index: this.stepIndex++,
        innerHTML: target.innerHTML.substring(0, 200),
        // Limit size
        attributes,
        confidence
      };
      safeSendMessage({
        type: "NEW_STEP_RECORDED",
        step
      });
    }
  }
  const recorder = new Recorder();
  function setupMessageListener() {
    try {
      chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
        if (!isContextValid) {
          return false;
        }
        console.log("Content script received message:", message);
        try {
          if (message.type === "RECORDING_STATUS_UPDATE") {
            if (message.isRecording) {
              recorder.start();
            } else {
              recorder.stop();
            }
            sendResponse({ success: true, isRecording: recorder.getRecordingStatus() });
            return true;
          } else if (message.type === "ASSERTION_MODE_UPDATE") {
            console.log(`[Recordly Content] Received ASSERTION_MODE_UPDATE: ${message.isAssertionMode}`);
            if (message.isAssertionMode) {
              recorder.enableAssertionMode();
            } else {
              recorder.disableAssertionMode();
            }
            sendResponse({ success: true, isAssertionMode: message.isAssertionMode });
            return true;
          } else if (message.type === "VALIDATE_SELECTOR") {
            try {
              const selector = message.selector;
              let elements = null;
              let error = null;
              let valid = false;
              try {
                elements = document.querySelectorAll(selector);
                valid = elements.length > 0;
              } catch (cssError) {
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
                  error = "Invalid selector syntax";
                  valid = false;
                }
              }
              if (valid && elements && elements.length > 0) {
                const elementsArray = Array.from(elements);
                elementsArray.forEach((el) => {
                  if (el instanceof HTMLElement) {
                    const originalOutline = el.style.outline;
                    el.style.outline = "3px solid orange";
                    setTimeout(() => {
                      el.style.outline = originalOutline;
                    }, 3e3);
                  }
                });
              }
              sendResponse({
                valid,
                count: elements ? elements.length : 0,
                error
              });
              return true;
            } catch (error) {
              sendResponse({
                valid: false,
                count: 0,
                error: error instanceof Error ? error.message : "Validation failed"
              });
              return true;
            }
          }
        } catch (error) {
          console.error("[Recordly] Error handling message:", error);
          invalidateContext();
          try {
            sendResponse({ success: false, error: "Message handling failed" });
          } catch (e) {
            console.error("[Recordly] Failed to send error response:", e);
          }
        }
        return false;
      });
    } catch (error) {
      console.error("[Recordly] Failed to setup message listener:", error);
      invalidateContext();
    }
  }
  setupMessageListener();
  const contextCheckInterval = setInterval(() => {
    if (!isExtensionContextValid()) {
      invalidateContext();
      clearInterval(contextCheckInterval);
    }
  }, 5e3);
  console.log("Recordly content script ready");
})();
//# sourceMappingURL=content.js.map
