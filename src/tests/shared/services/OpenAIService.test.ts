import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OpenAIService } from '../../../shared/services/OpenAIService';
import type { Step } from '../../../shared/types';

describe('OpenAIService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    global.fetch = fetchMock as any;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const mockSteps: Step[] = [
    {
      id: 'step-1',
      type: 'click',
      target: 'button',
      selector: '[data-testid="login-button"]',
      timestamp: Date.now(),
      index: 0,
      confidence: 100,
    },
    {
      id: 'step-2',
      type: 'input',
      target: 'input',
      selector: '#username',
      value: 'testuser',
      timestamp: Date.now() + 1000,
      index: 1,
      confidence: 80,
    },
    {
      id: 'step-3',
      type: 'assertion',
      target: 'div',
      selector: '.success-message',
      timestamp: Date.now() + 2000,
      index: 2,
      confidence: 90,
    },
  ];

  describe('generateCode', () => {
    it('should throw error for invalid API key', async () => {
      await expect(
        OpenAIService.generateCode(mockSteps, 'playwright', 'invalid-key', 'gpt-4o')
      ).rejects.toThrow('Invalid API key');
    });

    it('should throw error for empty steps array', async () => {
      await expect(
        OpenAIService.generateCode([], 'playwright', 'sk-test123', 'gpt-4o')
      ).rejects.toThrow('No steps to generate code from');
    });

    it('should generate Playwright code successfully', async () => {
      const mockResponse = {
        choices: [
          {
            message: {
              content: 'export default class LoginPage { }',
            },
          },
        ],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await OpenAIService.generateCode(
        mockSteps,
        'playwright',
        'sk-test123',
        'gpt-4o'
      );

      expect(result).toHaveProperty('pom');
      expect(result).toHaveProperty('test');
      expect(fetchMock).toHaveBeenCalledTimes(2); // POM and Test
    });

    it('should generate Robot Framework code successfully', async () => {
      const mockResponse = {
        choices: [
          {
            message: {
              content: '*** Keywords ***\nLogin User\n    Click Element    ${LOGIN_BUTTON}',
            },
          },
        ],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await OpenAIService.generateCode(
        mockSteps,
        'robot',
        'sk-test123',
        'gpt-4o'
      );

      expect(result).toHaveProperty('pom');
      expect(result).toHaveProperty('test');
      expect(fetchMock).toHaveBeenCalledTimes(2); // Keywords and Test Cases
    });

    it('should handle OpenAI API errors', async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({
          error: { message: 'Invalid API key' },
        }),
      });

      await expect(
        OpenAIService.generateCode(mockSteps, 'playwright', 'sk-test123', 'gpt-4o')
      ).rejects.toThrow('Invalid API key');
    });

    it('should handle network errors', async () => {
      fetchMock.mockRejectedValue(new Error('Network error'));

      await expect(
        OpenAIService.generateCode(mockSteps, 'playwright', 'sk-test123', 'gpt-4o')
      ).rejects.toThrow();
    });

    it('should handle empty response from OpenAI', async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => ({ choices: [] }),
      });

      await expect(
        OpenAIService.generateCode(mockSteps, 'playwright', 'sk-test123', 'gpt-4o')
      ).rejects.toThrow('No response from OpenAI');
    });

    it('should use correct model in API request', async () => {
      const mockResponse = {
        choices: [{ message: { content: 'test code' } }],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      await OpenAIService.generateCode(
        mockSteps,
        'playwright',
        'sk-test123',
        'gpt-4o-mini'
      );

      const firstCall = fetchMock.mock.calls[0];
      const requestBody = JSON.parse(firstCall[1].body as string);
      expect(requestBody.model).toBe('gpt-4o-mini');
    });

    it('should include network requests in prompt', async () => {
      const stepsWithNetwork: Step[] = [
        {
          ...mockSteps[0],
          relatedNetworkRequests: [
            {
              id: 'net-1',
              url: 'https://api.example.com/login',
              method: 'POST',
              timestamp: Date.now(),
              responseStatus: 200,
              duration: 150,
            },
          ],
        },
      ];

      const mockResponse = {
        choices: [{ message: { content: 'test code' } }],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      await OpenAIService.generateCode(
        stepsWithNetwork,
        'playwright',
        'sk-test123',
        'gpt-4o'
      );

      const firstCall = fetchMock.mock.calls[0];
      const requestBody = JSON.parse(firstCall[1].body as string);
      const userPrompt = requestBody.messages[1].content;

      expect(userPrompt).toContain('relatedNetworkRequests');
      expect(userPrompt).toContain('https://api.example.com/login');
      expect(userPrompt).toContain('POST');
    });

    it('should include assertions in prompt metadata', async () => {
      const mockResponse = {
        choices: [{ message: { content: 'test code' } }],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      await OpenAIService.generateCode(
        mockSteps,
        'playwright',
        'sk-test123',
        'gpt-4o'
      );

      const firstCall = fetchMock.mock.calls[0];
      const requestBody = JSON.parse(firstCall[1].body as string);
      const userPrompt = requestBody.messages[1].content;

      expect(userPrompt).toContain('hasAssertions');
    });

    it('should set correct headers for OpenAI API', async () => {
      const mockResponse = {
        choices: [{ message: { content: 'test code' } }],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      await OpenAIService.generateCode(
        mockSteps,
        'playwright',
        'sk-test123',
        'gpt-4o'
      );

      const firstCall = fetchMock.mock.calls[0];
      const headers = firstCall[1].headers;

      expect(headers['Content-Type']).toBe('application/json');
      expect(headers['Authorization']).toBe('Bearer sk-test123');
    });

    it('should use temperature 0.3 for consistent results', async () => {
      const mockResponse = {
        choices: [{ message: { content: 'test code' } }],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      await OpenAIService.generateCode(
        mockSteps,
        'playwright',
        'sk-test123',
        'gpt-4o'
      );

      const firstCall = fetchMock.mock.calls[0];
      const requestBody = JSON.parse(firstCall[1].body as string);

      expect(requestBody.temperature).toBe(0.3);
    });
  });

  describe('Prompt Construction', () => {
    it('should build proper user prompt with recording data', async () => {
      const mockResponse = {
        choices: [{ message: { content: 'test code' } }],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      await OpenAIService.generateCode(
        mockSteps,
        'playwright',
        'sk-test123',
        'gpt-4o'
      );

      const firstCall = fetchMock.mock.calls[0];
      const requestBody = JSON.parse(firstCall[1].body as string);
      const userPrompt = requestBody.messages[1].content;

      expect(userPrompt).toContain('Generate a Playwright TypeScript test');
      expect(userPrompt).toContain('```json');
      expect(userPrompt).toContain('totalSteps');
      expect(userPrompt).toContain('hasAssertions');
      expect(userPrompt).toContain('hasNetworkRequests');
    });

    it('should include system prompt for Playwright POM', async () => {
      const mockResponse = {
        choices: [{ message: { content: 'test code' } }],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      await OpenAIService.generateCode(
        mockSteps,
        'playwright',
        'sk-test123',
        'gpt-4o'
      );

      const firstCall = fetchMock.mock.calls[0];
      const requestBody = JSON.parse(firstCall[1].body as string);
      const systemPrompt = requestBody.messages[0].content;

      expect(systemPrompt).toContain('Page Object Model');
      expect(systemPrompt).toContain('TypeScript');
      expect(systemPrompt).toContain('locator');
    });

    it('should include system prompt for Robot Framework Keywords', async () => {
      const mockResponse = {
        choices: [{ message: { content: 'test code' } }],
      };

      fetchMock.mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      await OpenAIService.generateCode(
        mockSteps,
        'robot',
        'sk-test123',
        'gpt-4o'
      );

      const firstCall = fetchMock.mock.calls[0];
      const requestBody = JSON.parse(firstCall[1].body as string);
      const systemPrompt = requestBody.messages[0].content;

      expect(systemPrompt).toContain('Robot Framework');
      expect(systemPrompt).toContain('*** Keywords ***');
      expect(systemPrompt).toContain('*** Variables ***');
    });
  });
});



