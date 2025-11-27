/**
 * AI-Powered Locator Generator
 * Uses OpenAI to generate optimal selectors based on element context
 */

export interface ElementContext {
  tagName: string;
  id?: string;
  className?: string;
  attributes: Record<string, string>;
  textContent?: string;
  innerHTML?: string;
  parentTagName?: string;
  siblingCount?: number;
  role?: string;
}

export class AILocatorService {
  private static readonly API_URL = 'https://api.openai.com/v1/chat/completions';
  private static readonly CACHE = new Map<string, string>();
  private static readonly MAX_CACHE_SIZE = 100;

  /**
   * Generate optimal locator using AI
   */
  static async generateLocator(
    elementContext: ElementContext,
    apiKey: string,
    model: string = 'gpt-4o-mini' // Use faster/cheaper model for locators
  ): Promise<string> {
    // Create cache key from element context
    const cacheKey = this.createCacheKey(elementContext);
    
    // Check cache first
    if (this.CACHE.has(cacheKey)) {
      return this.CACHE.get(cacheKey)!;
    }

    try {
      const locator = await this.callOpenAI(elementContext, apiKey, model);
      
      // Cache the result
      this.cacheLocator(cacheKey, locator);
      
      return locator;
    } catch (error) {
      console.error('AI locator generation failed, using fallback:', error);
      // Fallback to basic locator if AI fails
      return this.generateFallbackLocator(elementContext);
    }
  }

  /**
   * Call OpenAI API to generate locator
   */
  private static async callOpenAI(
    context: ElementContext,
    apiKey: string,
    model: string
  ): Promise<string> {
    const systemPrompt = this.getSystemPrompt();
    const userPrompt = this.buildUserPrompt(context);

    const response = await fetch(this.API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.1, // Low temperature for consistent results
        max_tokens: 4000 // Short response needed
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    const locator = data.choices[0]?.message?.content?.trim();

    if (!locator) {
      throw new Error('No locator returned from AI');
    }

    return locator;
  }

  /**
   * System prompt for AI locator generation
   */
  private static getSystemPrompt(): string {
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
  private static buildUserPrompt(context: ElementContext): string {
    const parts: string[] = [];

    // Build HTML representation
    parts.push(`Analyze this element and provide the BEST selector:\n`);
    parts.push(`<${context.tagName}`);

    if (context.id) {
      parts.push(` id="${context.id}"`);
    }

    if (context.className) {
      parts.push(` class="${context.className}"`);
    }

    // Add all attributes
    for (const [key, value] of Object.entries(context.attributes)) {
      if (key !== 'id' && key !== 'class') {
        parts.push(` ${key}="${value}"`);
      }
    }

    parts.push(`>`);

    if (context.textContent && context.textContent.length < 100) {
      parts.push(context.textContent);
    }

    parts.push(`</${context.tagName}>`);

    // Add context
    if (context.parentTagName) {
      parts.push(`\n\nParent: <${context.parentTagName}>`);
    }

    if (context.siblingCount) {
      parts.push(`\nSiblings: ${context.siblingCount}`);
    }

    parts.push(`\n\nProvide ONLY the selector string:`);

    return parts.join('');
  }

  /**
   * Generate fallback locator if AI fails
   */
  private static generateFallbackLocator(context: ElementContext): string {
    // Priority 1: data-testid
    if (context.attributes['data-testid']) {
      return `[data-testid="${context.attributes['data-testid']}"]`;
    }

    // Priority 2: aria-label
    if (context.attributes['aria-label']) {
      return `[aria-label="${context.attributes['aria-label']}"]`;
    }

    // Priority 3: ID (if not dynamic)
    if (context.id && !this.isDynamicId(context.id)) {
      return `#${context.id}`;
    }

    // Priority 4: name attribute
    if (context.attributes['name']) {
      return `${context.tagName}[name="${context.attributes['name']}"]`;
    }

    // Priority 5: text content
    if (context.textContent && context.textContent.length < 50) {
      return `text=${context.textContent}`;
    }

    // Fallback: tag with first class
    if (context.className) {
      const firstClass = context.className.split(' ')[0];
      return `${context.tagName}.${firstClass}`;
    }

    // Last resort: just tag name
    return context.tagName;
  }

  /**
   * Check if ID is dynamic
   */
  private static isDynamicId(id: string): boolean {
    return /\d{3,}|uuid|guid|random|ember|react/i.test(id);
  }

  /**
   * Create cache key from element context
   */
  private static createCacheKey(context: ElementContext): string {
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
  private static cacheLocator(key: string, locator: string): void {
    if (this.CACHE.size >= this.MAX_CACHE_SIZE) {
      // Remove oldest entry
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
  static clearCache(): void {
    this.CACHE.clear();
  }
}

