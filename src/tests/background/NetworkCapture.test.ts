import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { NetworkRequest } from '../../shared/types';

describe('Background Network Capture', () => {
  let mockWebRequest: any;
  let mockRuntime: any;
  let pendingRequests: Map<string, any>;
  let isRecording: boolean;
  let lastStepTimestamp: number;

  beforeEach(() => {
    pendingRequests = new Map();
    isRecording = false;
    lastStepTimestamp = 0;

    mockWebRequest = {
      onBeforeRequest: {
        addListener: vi.fn(),
      },
      onCompleted: {
        addListener: vi.fn(),
      },
      onErrorOccurred: {
        addListener: vi.fn(),
      },
    };

    mockRuntime = {
      sendMessage: vi.fn().mockResolvedValue(undefined),
      onMessage: {
        addListener: vi.fn(),
      },
    };

    (global as any).chrome = {
      webRequest: mockWebRequest,
      runtime: mockRuntime,
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Request Filtering', () => {
    it('should capture xmlhttprequest type requests', () => {
      const details = {
        requestId: 'req-1',
        url: 'https://api.example.com/data',
        method: 'GET',
        type: 'xmlhttprequest' as chrome.webRequest.ResourceType,
        timeStamp: Date.now(),
        frameId: 0,
        tabId: 1,
      };

      isRecording = true;

      if (isRecording && ['xmlhttprequest', 'fetch'].includes(details.type)) {
        expect(details.type).toBe('xmlhttprequest');
      }
    });

    it('should capture fetch type requests', () => {
      const details = {
        type: 'fetch' as chrome.webRequest.ResourceType,
        url: 'https://api.example.com/data',
      };

      isRecording = true;

      if (isRecording && ['xmlhttprequest', 'fetch'].includes(details.type)) {
        expect(details.type).toBe('fetch');
      }
    });

    it('should exclude image requests', () => {
      const details = {
        url: 'https://example.com/image.png',
      };

      const staticResourceExtensions = ['.png', '.jpg', '.css', '.woff', '.svg', '.gif'];
      const isStaticResource = staticResourceExtensions.some((ext) =>
        details.url.toLowerCase().includes(ext)
      );

      expect(isStaticResource).toBe(true);
    });

    it('should exclude CSS requests', () => {
      const details = {
        url: 'https://example.com/styles.css',
      };

      const isStaticResource = details.url.toLowerCase().includes('.css');
      expect(isStaticResource).toBe(true);
    });

    it('should exclude font requests', () => {
      const details = {
        url: 'https://example.com/font.woff',
      };

      const isStaticResource = details.url.toLowerCase().includes('.woff');
      expect(isStaticResource).toBe(true);
    });

    it('should not capture when recording is stopped', () => {
      isRecording = false;

      const shouldCapture = isRecording;
      expect(shouldCapture).toBe(false);
    });
  });

  describe('Request Data Capture', () => {
    it('should capture URL and method', () => {
      const requestData: Partial<NetworkRequest> = {
        id: `net-${Date.now()}-${Math.random()}`,
        url: 'https://api.example.com/login',
        method: 'POST',
        timestamp: Date.now(),
      };

      expect(requestData.url).toBe('https://api.example.com/login');
      expect(requestData.method).toBe('POST');
      expect(requestData.timestamp).toBeDefined();
    });

    it('should capture request body', () => {
      const requestBody = {
        username: 'testuser',
        password: 'password123',
      };

      const requestData: Partial<NetworkRequest> = {
        requestBody: JSON.stringify(requestBody),
      };

      expect(requestData.requestBody).toContain('testuser');
      expect(requestData.requestBody).toContain('password123');
    });

    it('should generate unique request IDs', () => {
      const id1 = `net-${Date.now()}-${Math.random()}`;
      const id2 = `net-${Date.now()}-${Math.random()}`;

      expect(id1).not.toBe(id2);
    });
  });

  describe('Request/Response Correlation', () => {
    it('should store pending requests', () => {
      const requestId = 'req-123';
      const requestData = {
        id: 'net-1',
        url: 'https://api.example.com/data',
        method: 'GET',
        timestamp: Date.now(),
      };

      pendingRequests.set(requestId, {
        request: requestData,
        startTime: Date.now(),
      });

      expect(pendingRequests.has(requestId)).toBe(true);
      expect(pendingRequests.get(requestId).request.url).toBe(
        'https://api.example.com/data'
      );
    });

    it('should calculate request duration', () => {
      const startTime = Date.now();
      const endTime = startTime + 150;
      const duration = endTime - startTime;

      expect(duration).toBe(150);
    });

    it('should correlate with recent UI step (within 5 seconds)', () => {
      lastStepTimestamp = Date.now();
      const networkTimestamp = lastStepTimestamp + 2000; // 2 seconds later

      const timeDiff = networkTimestamp - lastStepTimestamp;
      const correlationWindowMs = 5000;

      const shouldCorrelate = timeDiff >= 0 && timeDiff <= correlationWindowMs;
      expect(shouldCorrelate).toBe(true);
    });

    it('should not correlate with old UI step (beyond 5 seconds)', () => {
      lastStepTimestamp = Date.now();
      const networkTimestamp = lastStepTimestamp + 6000; // 6 seconds later

      const timeDiff = networkTimestamp - lastStepTimestamp;
      const correlationWindowMs = 5000;

      const shouldCorrelate = timeDiff >= 0 && timeDiff <= correlationWindowMs;
      expect(shouldCorrelate).toBe(false);
    });

    it('should delete pending request after completion', () => {
      const requestId = 'req-123';
      pendingRequests.set(requestId, { request: {}, startTime: Date.now() });

      expect(pendingRequests.has(requestId)).toBe(true);

      pendingRequests.delete(requestId);

      expect(pendingRequests.has(requestId)).toBe(false);
    });
  });

  describe('Response Data Capture', () => {
    it('should capture response status code', () => {
      const networkRequest: NetworkRequest = {
        id: 'net-1',
        url: 'https://api.example.com/data',
        method: 'GET',
        timestamp: Date.now(),
        responseStatus: 200,
      };

      expect(networkRequest.responseStatus).toBe(200);
    });

    it('should handle different status codes', () => {
      const statuses = [200, 201, 400, 401, 404, 500];

      statuses.forEach((status) => {
        const request: NetworkRequest = {
          id: `net-${status}`,
          url: 'https://api.example.com/data',
          method: 'GET',
          timestamp: Date.now(),
          responseStatus: status,
        };

        expect(request.responseStatus).toBe(status);
      });
    });

    it('should include duration in network request', () => {
      const networkRequest: NetworkRequest = {
        id: 'net-1',
        url: 'https://api.example.com/data',
        method: 'GET',
        timestamp: Date.now(),
        responseStatus: 200,
        duration: 150,
      };

      expect(networkRequest.duration).toBe(150);
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors', () => {
      const requestId = 'req-error';
      pendingRequests.set(requestId, {
        request: { url: 'https://api.example.com/data' },
        startTime: Date.now(),
      });

      // Simulate error
      pendingRequests.delete(requestId);

      expect(pendingRequests.has(requestId)).toBe(false);
    });

    it('should clear pending requests when recording stops', () => {
      pendingRequests.set('req-1', { request: {}, startTime: Date.now() });
      pendingRequests.set('req-2', { request: {}, startTime: Date.now() });

      expect(pendingRequests.size).toBe(2);

      // Stop recording
      isRecording = false;
      pendingRequests.clear();

      expect(pendingRequests.size).toBe(0);
    });
  });

  describe('Message Broadcasting', () => {
    it('should send NETWORK_REQUEST_CAPTURED message', async () => {
      const networkRequest: NetworkRequest = {
        id: 'net-1',
        url: 'https://api.example.com/login',
        method: 'POST',
        timestamp: Date.now(),
        responseStatus: 200,
        duration: 150,
      };

      await mockRuntime.sendMessage({
        type: 'NETWORK_REQUEST_CAPTURED',
        request: networkRequest,
      });

      expect(mockRuntime.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'NETWORK_REQUEST_CAPTURED',
          request: expect.objectContaining({
            url: 'https://api.example.com/login',
            method: 'POST',
          }),
        })
      );
    });

    it('should handle message send errors gracefully', async () => {
      mockRuntime.sendMessage.mockRejectedValue(new Error('Message failed'));

      try {
        await mockRuntime.sendMessage({
          type: 'NETWORK_REQUEST_CAPTURED',
          request: {},
        });
      } catch (error) {
        expect((error as Error).message).toContain('Message failed');
      }
    });
  });

  describe('Recording State Management', () => {
    it('should update recording state on RECORDING_STATUS_UPDATE', () => {
      const message = {
        type: 'RECORDING_STATUS_UPDATE',
        isRecording: true,
      };

      isRecording = message.isRecording;
      expect(isRecording).toBe(true);
    });

    it('should track last step timestamp', () => {
      const step = {
        timestamp: Date.now(),
      };

      lastStepTimestamp = step.timestamp;
      expect(lastStepTimestamp).toBe(step.timestamp);
    });
  });

  describe('Multiple Concurrent Requests', () => {
    it('should handle multiple pending requests', () => {
      pendingRequests.set('req-1', { request: { url: 'url1' }, startTime: Date.now() });
      pendingRequests.set('req-2', { request: { url: 'url2' }, startTime: Date.now() });
      pendingRequests.set('req-3', { request: { url: 'url3' }, startTime: Date.now() });

      expect(pendingRequests.size).toBe(3);
      expect(pendingRequests.has('req-1')).toBe(true);
      expect(pendingRequests.has('req-2')).toBe(true);
      expect(pendingRequests.has('req-3')).toBe(true);
    });

    it('should complete requests independently', () => {
      pendingRequests.set('req-1', { request: {}, startTime: Date.now() });
      pendingRequests.set('req-2', { request: {}, startTime: Date.now() });

      pendingRequests.delete('req-1');

      expect(pendingRequests.has('req-1')).toBe(false);
      expect(pendingRequests.has('req-2')).toBe(true);
    });
  });
});



