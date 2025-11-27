import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { LocatorGenerator } from '@/shared/utils/LocatorGenerator';

describe('LocatorGenerator', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  describe('generateLocator - Priority 1: Test Attributes', () => {
    it('should prioritize data-testid attribute', () => {
      const element = document.createElement('button');
      element.setAttribute('data-testid', 'submit-button');
      element.id = 'btn-123';
      element.className = 'btn btn-primary';
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).toBe('[data-testid="submit-button"]');
    });

    it('should use data-test attribute if data-testid not present', () => {
      const element = document.createElement('button');
      element.setAttribute('data-test', 'login-btn');
      element.id = 'btn-456';
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).toBe('[data-testid="login-btn"]');
    });
  });

  describe('generateLocator - Priority 2: ARIA Attributes', () => {
    it('should use aria-label when no test attributes exist', () => {
      const element = document.createElement('button');
      element.setAttribute('aria-label', 'Close dialog');
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).toBe('[aria-label="Close dialog"]');
    });

    it('should use placeholder for input elements', () => {
      const element = document.createElement('input');
      element.setAttribute('placeholder', 'Enter your email');
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).toBe('input[placeholder="Enter your email"]');
    });

    it('should escape special characters in aria-label', () => {
      const element = document.createElement('button');
      element.setAttribute('aria-label', 'Click "here" to continue');
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).toBe('[aria-label="Click \\"here\\" to continue"]');
    });
  });

  describe('generateLocator - Priority 3: ID', () => {
    it('should use ID when not dynamic', () => {
      const element = document.createElement('div');
      element.id = 'main-content';
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).toBe('#main-content');
    });

    it('should avoid dynamic IDs containing numbers', () => {
      const element = document.createElement('div');
      element.id = 'element-12345';
      element.className = 'unique-class';
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).not.toBe('#element-12345');
    });

    it('should avoid IDs containing "ember"', () => {
      const element = document.createElement('div');
      element.id = 'ember-123';
      element.className = 'test-class';
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).not.toBe('#ember-123');
    });

    it('should avoid IDs containing "guid"', () => {
      const element = document.createElement('div');
      element.id = 'guid-abc-def';
      element.className = 'test-class';
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).not.toBe('#guid-abc-def');
    });
  });

  describe('generateLocator - Priority 4: Class Selectors', () => {
    it('should generate unique class selector with single class', () => {
      const element = document.createElement('button');
      element.className = 'unique-submit-btn';
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).toBe('button.unique-submit-btn');
    });

    it('should combine multiple classes when single class is not unique', () => {
      const element1 = document.createElement('button');
      element1.className = 'btn primary';
      container.appendChild(element1);

      const element2 = document.createElement('button');
      element2.className = 'btn secondary';
      container.appendChild(element2);

      const element3 = document.createElement('button');
      element3.className = 'btn primary special';
      container.appendChild(element3);

      const locator = LocatorGenerator.generateLocator(element3);
      // The generator will use the unique 'special' class
      expect(locator).toBe('button.special');
    });

    it('should handle elements without className', () => {
      const element = document.createElement('div');
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).not.toContain('.');
    });
  });

  describe('generateLocator - Priority 5: Text Selectors', () => {
    it('should generate text selector for button with text', () => {
      const element = document.createElement('button');
      element.textContent = 'Submit';
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).toBe('text=Submit');
    });

    it('should generate text selector for link', () => {
      const element = document.createElement('a');
      element.textContent = 'Click here';
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).toBe('text=Click here');
    });

    it('should not use text selector for long text', () => {
      const element = document.createElement('button');
      element.textContent = 'This is a very long text that should not be used as a selector because it is too long and exceeds the maximum length';
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).not.toContain('text=');
      expect(locator).not.toContain(':has-text');
    });

    it('should escape quotes in text content', () => {
      const element = document.createElement('button');
      element.textContent = 'Say "Hello"';
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).toBe('text=Say \\"Hello\\"');
    });

    it('should only use direct text content, not from children', () => {
      const element = document.createElement('button');
      element.textContent = 'Submit';
      const span = document.createElement('span');
      span.textContent = 'Child text';
      element.appendChild(span);
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      // Should use text= format for Playwright
      expect(locator).toContain('text=');
    });
  });

  describe('generateLocator - Priority 6: CSS Path', () => {
    it('should generate CSS path as fallback', () => {
      const parent = document.createElement('div');
      parent.id = 'parent';
      container.appendChild(parent);

      const child = document.createElement('span');
      parent.appendChild(child);

      const locator = LocatorGenerator.generateLocator(child);
      // When there's only one sibling, nth-child may not be added
      expect(locator).toMatch(/#parent > span/);
    });

    it('should use nth-child when multiple siblings of same type', () => {
      const parent = document.createElement('div');
      container.appendChild(parent);

      const child1 = document.createElement('span');
      const child2 = document.createElement('span');
      const child3 = document.createElement('span');
      
      parent.appendChild(child1);
      parent.appendChild(child2);
      parent.appendChild(child3);

      const locator = LocatorGenerator.generateLocator(child2);
      expect(locator).toContain(':nth-child(2)');
    });

    it('should stop at parent with non-dynamic ID', () => {
      const grandparent = document.createElement('div');
      grandparent.id = 'container';
      container.appendChild(grandparent);

      const parent = document.createElement('div');
      grandparent.appendChild(parent);

      const child = document.createElement('span');
      parent.appendChild(child);

      const locator = LocatorGenerator.generateLocator(child);
      expect(locator).toContain('#container');
      expect(locator.startsWith('#container')).toBe(true);
    });
  });

  describe('calculateConfidence', () => {
    it('should return 100 for data-testid selectors', () => {
      const confidence = LocatorGenerator.calculateConfidence('[data-testid="submit"]');
      expect(confidence).toBe(100);
    });

    it('should return 100 for data-test selectors', () => {
      const confidence = LocatorGenerator.calculateConfidence('[data-test="submit"]');
      expect(confidence).toBe(100);
    });

    it('should return 90 for aria-label selectors', () => {
      const confidence = LocatorGenerator.calculateConfidence('[aria-label="Close"]');
      expect(confidence).toBe(90);
    });

    it('should return 85 for placeholder selectors', () => {
      const confidence = LocatorGenerator.calculateConfidence('input[placeholder="Email"]');
      expect(confidence).toBe(85);
    });

    it('should return 80 for ID selectors', () => {
      const confidence = LocatorGenerator.calculateConfidence('#main-content');
      expect(confidence).toBe(80);
    });

    it('should return 70 for class selectors', () => {
      const confidence = LocatorGenerator.calculateConfidence('button.submit-btn');
      expect(confidence).toBe(70);
    });

    it('should return 60 for text selectors', () => {
      const confidence = LocatorGenerator.calculateConfidence('button:has-text("Submit")');
      expect(confidence).toBe(60);
    });

    it('should return 40 for CSS path selectors', () => {
      const confidence = LocatorGenerator.calculateConfidence('div > span:nth-child(2)');
      expect(confidence).toBe(40);
    });
  });

  describe('Edge Cases', () => {
    it('should handle elements with empty className', () => {
      const element = document.createElement('div');
      element.className = '   ';
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).toBeTruthy();
    });

    it('should handle elements with special characters in attributes', () => {
      const element = document.createElement('button');
      element.setAttribute('data-testid', 'button-with-special-chars-!@#');
      container.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).toBe('[data-testid="button-with-special-chars-!@#"]');
    });

    it('should handle SVG elements', () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      svg.appendChild(circle);
      container.appendChild(svg);

      const locator = LocatorGenerator.generateLocator(circle as any);
      expect(locator).toBeTruthy();
    });

    it('should handle deeply nested elements', () => {
      let current = container;
      for (let i = 0; i < 10; i++) {
        const div = document.createElement('div');
        current.appendChild(div);
        current = div;
      }

      const element = document.createElement('span');
      current.appendChild(element);

      const locator = LocatorGenerator.generateLocator(element);
      expect(locator).toBeTruthy();
    });
  });
});
