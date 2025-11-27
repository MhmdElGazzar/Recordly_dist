import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AILocatorService, type ElementContext } from '../../../shared/services/AILocatorService';

describe('AILocatorService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    global.fetch = fetchMock as any;
    
    // Clear the cache before each test by accessing the private CACHE property
    // @ts-ignore - accessing private property for testing
    AILocatorService['CACHE'].clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const mockElementContext: ElementContext = {
    tagName: 'button',
    id: 'submit-btn',
    className: 'btn btn-primary',
    attributes: {
      'type': 'submit',
      'data-testid': 'submit-button',
    },
    textContent: 'Submit',
    parentTagName: 'form',
    siblingCount: 3,
    role: 'button',
  };

  describe('generateLocator', () => {
    it('should generate locator using AI', async () => {
      const mockResponse = {
        choices: [
          {
            message: {
              content: '[data-testid="submit-button"]',
            },
          },
        ],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const locator = await AILocatorService.generateLocator(
        mockElementContext,
        'sk-test123',
        'gpt-4o-mini'
      );

      expect(locator).toBe('[data-testid="submit-button"]');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('should use cache for repeated element contexts', async () => {
      const mockResponse = {
        choices: [
          {
            message: {
              content: '[data-testid="submit-button"]',
            },
          },
        ],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      // Verify cache is empty at start
      // @ts-ignore
      const cacheSize = AILocatorService['CACHE'].size;
      expect(cacheSize).toBe(0);

      // First call
      const locator1 = await AILocatorService.generateLocator(
        mockElementContext,
        'sk-test123',
        'gpt-4o-mini'
      );

      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Second call with same context
      const locator2 = await AILocatorService.generateLocator(
        mockElementContext,
        'sk-test123',
        'gpt-4o-mini'
      );

      expect(locator1).toBe(locator2);
      expect(fetchMock).toHaveBeenCalledTimes(1); // Still only called once due to cache
    });

    it('should fallback to basic locator on API error', async () => {
      fetchMock.mockRejectedValue(new Error('API Error'));

      const locator = await AILocatorService.generateLocator(
        mockElementContext,
        'sk-test123',
        'gpt-4o-mini'
      );

      // Should return a fallback locator (likely #submit-btn or data-testid)
      expect(locator).toBeTruthy();
      expect(typeof locator).toBe('string');
    });

    it('should use correct model in API request', async () => {
      const mockResponse = {
        choices: [{ message: { content: '#submit-btn' } }],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      await AILocatorService.generateLocator(
        mockElementContext,
        'sk-test123',
        'gpt-4o-mini'
      );

      const firstCall = fetchMock.mock.calls[0];
      const requestBody = JSON.parse(firstCall[1].body as string);
      expect(requestBody.model).toBe('gpt-4o-mini');
    });

    it('should set low temperature for consistent results', async () => {
      const mockResponse = {
        choices: [{ message: { content: '#submit-btn' } }],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      await AILocatorService.generateLocator(
        mockElementContext,
        'sk-test123',
        'gpt-4o-mini'
      );

      const firstCall = fetchMock.mock.calls[0];
      const requestBody = JSON.parse(firstCall[1].body as string);
      expect(requestBody.temperature).toBe(0.1);
    });

    it('should include element context in prompt', async () => {
      const mockResponse = {
        choices: [{ message: { content: '#submit-btn' } }],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      await AILocatorService.generateLocator(
        mockElementContext,
        'sk-test123',
        'gpt-4o-mini'
      );

      const firstCall = fetchMock.mock.calls[0];
      const requestBody = JSON.parse(firstCall[1].body as string);
      const userPrompt = requestBody.messages[1].content;

      expect(userPrompt).toContain('button');
      expect(userPrompt).toContain('submit-btn');
      expect(userPrompt).toContain('data-testid');
      expect(userPrompt).toContain('Submit');
    });

    it('should handle elements without optional fields', async () => {
      const minimalContext: ElementContext = {
        tagName: 'div',
        attributes: {},
      };

      const mockResponse = {
        choices: [{ message: { content: 'div' } }],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const locator = await AILocatorService.generateLocator(
        minimalContext,
        'sk-test123',
        'gpt-4o-mini'
      );

      expect(locator).toBeTruthy();
    });

    it('should handle API response with no content', async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => ({ choices: [] }),
      });

      const locator = await AILocatorService.generateLocator(
        mockElementContext,
        'sk-test123',
        'gpt-4o-mini'
      );

      // Should fallback
      expect(locator).toBeTruthy();
    });

    it('should create different cache keys for different contexts', async () => {
      const mockResponse = {
        choices: [{ message: { content: 'locator' } }],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const context1 = { ...mockElementContext };
      const context2 = { ...mockElementContext, id: 'different-id', attributes: { ...mockElementContext.attributes, id: 'different-id' } };

      const locator1 = await AILocatorService.generateLocator(context1, 'sk-test123', 'gpt-4o-mini');
      expect(locator1).toBeTruthy();
      
      const locator2 = await AILocatorService.generateLocator(context2, 'sk-test123', 'gpt-4o-mini');
      expect(locator2).toBeTruthy();

      expect(fetchMock).toHaveBeenCalledTimes(2); // Different contexts = no cache hit
    });

    it('should prioritize data-testid in fallback', async () => {
      fetchMock.mockRejectedValue(new Error('API Error'));

      const contextWithTestId: ElementContext = {
        tagName: 'button',
        attributes: {
          'data-testid': 'my-button',
        },
      };

      const locator = await AILocatorService.generateLocator(
        contextWithTestId,
        'sk-test123',
        'gpt-4o-mini'
      );

      expect(locator).toContain('data-testid');
      expect(locator).toContain('my-button');
    });

    it('should handle API rate limit errors', async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 429,
        json: async () => ({
          error: { message: 'Rate limit exceeded' },
        }),
      });

      const locator = await AILocatorService.generateLocator(
        mockElementContext,
        'sk-test123',
        'gpt-4o-mini'
      );

      // Should fallback gracefully
      expect(locator).toBeTruthy();
    });

    it('should set correct Authorization header', async () => {
      const mockResponse = {
        choices: [{ message: { content: 'locator' } }],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      await AILocatorService.generateLocator(
        mockElementContext,
        'sk-test-api-key',
        'gpt-4o-mini'
      );

      const firstCall = fetchMock.mock.calls[0];
      const headers = firstCall[1].headers;
      expect(headers['Authorization']).toBe('Bearer sk-test-api-key');
    });
  });

  describe('Fallback Behavior', () => {
    it('should generate fallback locator for button with data-testid', async () => {
      fetchMock.mockRejectedValue(new Error('API Error'));

      const context: ElementContext = {
        tagName: 'button',
        attributes: {
          'data-testid': 'submit',
        },
      };

      const locator = await AILocatorService.generateLocator(
        context,
        'sk-test123',
        'gpt-4o-mini'
      );

      expect(locator).toBe('[data-testid="submit"]');
    });

    it('should generate fallback locator for input with id', async () => {
      fetchMock.mockRejectedValue(new Error('API Error'));

      const context: ElementContext = {
        tagName: 'input',
        id: 'email',
        attributes: {
          id: 'email',
        },
      };

      const locator = await AILocatorService.generateLocator(
        context,
        'sk-test123',
        'gpt-4o-mini'
      );

      expect(locator).toBe('#email');
    });
  });
});

