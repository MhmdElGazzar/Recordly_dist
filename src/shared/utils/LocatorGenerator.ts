/**
 * Advanced Locator Generator
 * Generates robust, maintainable selectors with priority-based strategy
 */

export class LocatorGenerator {
  private static readonly DYNAMIC_ID_PATTERN = /\d+|ember|guid|uuid|random/i;
  
  /**
   * Generate the best possible locator for an element
   * Following priority order: test attributes > aria > id > classes > text > css path
   */
  public static generateLocator(element: HTMLElement): string {
    // Priority 1: Test attributes (data-testid, data-test)
    const testId = element.getAttribute('data-testid') || element.getAttribute('data-test');
    if (testId) {
      return `[data-testid="${testId}"]`;
    }
    
    // Priority 2: ARIA attributes
    const ariaLabel = element.getAttribute('aria-label');
    if (ariaLabel) {
      return `[aria-label="${this.escapeSelector(ariaLabel)}"]`;
    }
    
    const placeholder = element.getAttribute('placeholder');
    if (placeholder && element instanceof HTMLInputElement) {
      return `input[placeholder="${this.escapeSelector(placeholder)}"]`;
    }
    
    // Priority 3: ID (only if not dynamic)
    if (element.id && !this.isDynamicId(element.id)) {
      return `#${element.id}`;
    }
    
    // Priority 4: Unique class combinations
    const classSelector = this.generateUniqueClassSelector(element);
    if (classSelector) {
      return classSelector;
    }
    
    // Priority 5: Text content (for buttons, links, labels)
    const textSelector = this.generateTextSelector(element);
    if (textSelector) {
      return textSelector;
    }
    
    // Priority 6: CSS Path fallback
    return this.generateCssPath(element);
  }
  
  /**
   * Check if ID appears to be dynamically generated
   */
  private static isDynamicId(id: string): boolean {
    return this.DYNAMIC_ID_PATTERN.test(id);
  }
  
  /**
   * Generate unique class-based selector
   */
  private static generateUniqueClassSelector(element: HTMLElement): string | null {
    if (!element.className || typeof element.className !== 'string') {
      return null;
    }
    
    const classes = element.className.trim().split(/\s+/).filter(Boolean);
    if (classes.length === 0) {
      return null;
    }
    
    const tagName = element.tagName.toLowerCase();
    
    // Try single class
    for (const cls of classes) {
      // Skip utility classes (common in Tailwind, Bootstrap, etc.)
      if (this.isUtilityClass(cls)) {
        continue;
      }
      
      const selector = `${tagName}.${cls}`;
      if (this.isUnique(selector, element)) {
        return selector;
      }
    }
    
    // Try combinations of classes (non-utility)
    if (classes.length > 1) {
      const meaningfulClasses = classes.filter(cls => !this.isUtilityClass(cls));
      if (meaningfulClasses.length > 0) {
        const selector = `${tagName}.${meaningfulClasses.join('.')}`;
        if (this.isUnique(selector, element)) {
          return selector;
        }
      }
    }
    
    // Try all classes as last resort
    if (classes.length > 1) {
      const selector = `${tagName}.${classes.join('.')}`;
      if (this.isUnique(selector, element)) {
        return selector;
      }
    }
    
    return null;
  }
  
  /**
   * Check if class name is a utility class (should be avoided in selectors)
   */
  private static isUtilityClass(className: string): boolean {
    // Common utility class patterns
    const utilityPatterns = [
      /^(m|p|mt|mb|ml|mr|mx|my|pt|pb|pl|pr|px|py)-/, // margin/padding
      /^(w|h|min-w|min-h|max-w|max-h)-/, // width/height
      /^(text|font|leading|tracking)-/, // typography
      /^(bg|border|rounded|shadow)-/, // visual
      /^(flex|grid|block|inline|hidden|visible)-/, // layout
      /^(absolute|relative|fixed|sticky)-/, // positioning
      /^(opacity|z)-/, // z-index/opacity
      /^(hover|focus|active|disabled):/, // states
    ];
    
    return utilityPatterns.some(pattern => pattern.test(className));
  }
  
  /**
   * Generate text-based selector for elements with meaningful text
   */
  private static generateTextSelector(element: HTMLElement): string | null {
    const tagName = element.tagName.toLowerCase();
    
    // Only for specific elements that commonly have text
    if (!['button', 'a', 'label', 'span', 'div', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tagName)) {
      return null;
    }
    
    // Try direct text content first
    let text = this.getDirectTextContent(element);
    
    // If no direct text, get all text content (including children)
    if (!text) {
      text = element.textContent?.trim() || '';
    }
    
    // Skip if too long or empty
    if (!text || text.length > 100) {
      return null;
    }
    
    // Check if text is unique enough
    const selector = `${tagName}:has-text("${this.escapeSelector(text)}")`;
    
    // For Playwright-style text selector, also try getByText
    // This will be more reliable in generated code
    if (text.length < 50 && text.length > 2) {
      return `text=${this.escapeSelector(text)}`;
    }
    
    return selector;
  }
  
  /**
   * Get direct text content (not from child elements)
   */
  private static getDirectTextContent(element: HTMLElement): string {
    let text = '';
    
    for (const node of Array.from(element.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE) {
        text += node.textContent || '';
      }
    }
    
    return text.trim();
  }
  
  /**
   * Generate CSS path from root or nearest parent with ID
   */
  private static generateCssPath(element: HTMLElement): string {
    const path: string[] = [];
    let current: HTMLElement | null = element;
    
    while (current && current !== document.body) {
      let selector = current.tagName.toLowerCase();
      
      // If parent has ID, use it as anchor
      if (current.id && !this.isDynamicId(current.id)) {
        selector = `#${current.id}`;
        path.unshift(selector);
        break;
      }
      
      // Add nth-child if needed for uniqueness among siblings
      if (current.parentElement) {
        const siblings = Array.from(current.parentElement.children).filter(
          (el) => el.tagName === current!.tagName
        );
        
        if (siblings.length > 1) {
          const index = siblings.indexOf(current) + 1;
          selector += `:nth-child(${index})`;
        }
      }
      
      path.unshift(selector);
      current = current.parentElement;
    }
    
    return path.join(' > ');
  }
  
  /**
   * Check if selector uniquely identifies the element
   */
  private static isUnique(selector: string, element: HTMLElement): boolean {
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
  private static escapeSelector(value: string): string {
    return value.replace(/["'\\]/g, '\\$&');
  }
  
  /**
   * Calculate confidence score for generated selector (0-100)
   */
  public static calculateConfidence(selector: string): number {
    if (selector.includes('[data-testid')) return 1;
    if (selector.includes('[data-test')) return 1;
    if (selector.includes('[aria-label')) return 0.9;
    if (selector.includes('[placeholder')) return 0.9;
    if (selector.startsWith('#')) return 0.8;
    if (selector.includes('.') && !selector.includes('>')) return 0.7;
    if (selector.includes(':has-text')) return 0.6;
    return 0.4; // CSS path fallback
  }
}
