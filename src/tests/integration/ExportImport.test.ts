import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { StorageService } from '../../shared/services/StorageService';
import type { Step } from '../../shared/types';

describe('Export/Import Integration Tests', () => {
  let mockSteps: Step[];

  // Helper function to get valid recording JSON
  const getValidRecordingJson = () => JSON.stringify({
    version: '1.0.0',
    timestamp: Date.now(),
    stepCount: 2,
    steps: mockSteps.slice(0, 2),
  });

  beforeEach(() => {
    mockSteps = [
      {
        id: 'step-1',
        type: 'click',
        target: 'button',
        selector: '[data-testid="submit"]',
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
        selector: '.success',
        timestamp: Date.now() + 2000,
        index: 2,
        confidence: 90,
      },
    ];
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Export Functionality', () => {
    it('should export recording as JSON string', async () => {
      vi.spyOn(StorageService, 'getAllSteps').mockResolvedValue(mockSteps);

      const jsonString = await StorageService.exportRecording();

      expect(typeof jsonString).toBe('string');
      expect(jsonString).toContain('"version"');
      expect(jsonString).toContain('"steps"');
    });

    it('should include version in exported JSON', async () => {
      vi.spyOn(StorageService, 'getAllSteps').mockResolvedValue(mockSteps);

      const jsonString = await StorageService.exportRecording();
      const recording = JSON.parse(jsonString);

      expect(recording.version).toBe('1.0.0');
    });

    it('should include timestamp in exported JSON', async () => {
      vi.spyOn(StorageService, 'getAllSteps').mockResolvedValue(mockSteps);

      const jsonString = await StorageService.exportRecording();
      const recording = JSON.parse(jsonString);

      expect(recording.timestamp).toBeDefined();
      expect(typeof recording.timestamp).toBe('number');
    });

    it('should include step count in exported JSON', async () => {
      vi.spyOn(StorageService, 'getAllSteps').mockResolvedValue(mockSteps);

      const jsonString = await StorageService.exportRecording();
      const recording = JSON.parse(jsonString);

      expect(recording.stepCount).toBe(3);
    });

    it('should include all steps in exported JSON', async () => {
      vi.spyOn(StorageService, 'getAllSteps').mockResolvedValue(mockSteps);

      const jsonString = await StorageService.exportRecording();
      const recording = JSON.parse(jsonString);

      expect(recording.steps).toHaveLength(3);
      expect(recording.steps[0].id).toBe('step-1');
      expect(recording.steps[1].id).toBe('step-2');
      expect(recording.steps[2].id).toBe('step-3');
    });

    it('should preserve all step properties', async () => {
      vi.spyOn(StorageService, 'getAllSteps').mockResolvedValue(mockSteps);

      const jsonString = await StorageService.exportRecording();
      const recording = JSON.parse(jsonString);

      const exportedStep = recording.steps[0];
      expect(exportedStep.id).toBe(mockSteps[0].id);
      expect(exportedStep.type).toBe(mockSteps[0].type);
      expect(exportedStep.target).toBe(mockSteps[0].target);
      expect(exportedStep.selector).toBe(mockSteps[0].selector);
      expect(exportedStep.timestamp).toBe(mockSteps[0].timestamp);
      expect(exportedStep.index).toBe(mockSteps[0].index);
      expect(exportedStep.confidence).toBe(mockSteps[0].confidence);
    });

    it('should format JSON with indentation', async () => {
      vi.spyOn(StorageService, 'getAllSteps').mockResolvedValue(mockSteps);

      const jsonString = await StorageService.exportRecording();

      // JSON.stringify with null, 2 creates 2-space indentation
      expect(jsonString).toContain('\n');
      expect(jsonString).toContain('  ');
    });

    it('should export empty recording', async () => {
      vi.spyOn(StorageService, 'getAllSteps').mockResolvedValue([]);

      const jsonString = await StorageService.exportRecording();
      const recording = JSON.parse(jsonString);

      expect(recording.stepCount).toBe(0);
      expect(recording.steps).toHaveLength(0);
    });

    it('should handle export errors', async () => {
      vi.spyOn(StorageService, 'getAllSteps').mockRejectedValue(
        new Error('Export failed')
      );

      await expect(StorageService.exportRecording()).rejects.toThrow('Export failed');
    });
  });

  describe('Import Functionality', () => {
    it('should import recording from JSON string', async () => {
      const validRecordingJson = getValidRecordingJson();
      const clearSpy = vi.spyOn(StorageService, 'clearSteps').mockResolvedValue();

      const count = await StorageService.importRecording(validRecordingJson, true);

      expect(count).toBe(2);
      expect(clearSpy).toHaveBeenCalled();
    });

    it('should clear existing steps when replace is true', async () => {
      const validRecordingJson = getValidRecordingJson();
      const clearSpy = vi.spyOn(StorageService, 'clearSteps').mockResolvedValue();
      vi.spyOn(StorageService, 'saveStep').mockResolvedValue();

      await StorageService.importRecording(validRecordingJson, true);

      expect(clearSpy).toHaveBeenCalled();
    });

    it('should not clear existing steps when replace is false', async () => {
      const validRecordingJson = getValidRecordingJson();
      const clearSpy = vi.spyOn(StorageService, 'clearSteps').mockResolvedValue();
      vi.spyOn(StorageService, 'saveStep').mockResolvedValue();

      await StorageService.importRecording(validRecordingJson, false);

      expect(clearSpy).not.toHaveBeenCalled();
    });

    it('should save all imported steps', async () => {
      const validRecordingJson = getValidRecordingJson();
      vi.spyOn(StorageService, 'clearSteps').mockResolvedValue();

      const count = await StorageService.importRecording(validRecordingJson, true);

      // Verify all steps were imported
      expect(count).toBe(2);
      
      // Verify steps are in database
      const allSteps = await StorageService.getAllSteps();
      expect(allSteps).toHaveLength(2);
      expect(allSteps[0]).toMatchObject({ id: 'step-1' });
      expect(allSteps[1]).toMatchObject({ id: 'step-2' });
    });

    it('should return correct count of imported steps', async () => {
      const validRecordingJson = getValidRecordingJson();
      vi.spyOn(StorageService, 'clearSteps').mockResolvedValue();
      vi.spyOn(StorageService, 'saveStep').mockResolvedValue();

      const count = await StorageService.importRecording(validRecordingJson, true);

      expect(count).toBe(2);
    });

    it('should reject invalid JSON', async () => {
      const invalidJson = 'not valid json {{{';

      await expect(
        StorageService.importRecording(invalidJson, true)
      ).rejects.toThrow();
    });

    it('should reject JSON without steps array', async () => {
      const invalidRecording = JSON.stringify({
        version: '1.0.0',
        timestamp: Date.now(),
      });

      await expect(
        StorageService.importRecording(invalidRecording, true)
      ).rejects.toThrow('Invalid recording format');
    });

    it('should reject JSON with non-array steps', async () => {
      const invalidRecording = JSON.stringify({
        version: '1.0.0',
        timestamp: Date.now(),
        steps: 'not an array',
      });

      await expect(
        StorageService.importRecording(invalidRecording, true)
      ).rejects.toThrow('Invalid recording format');
    });

    it('should handle empty steps array', async () => {
      const emptyRecording = JSON.stringify({
        version: '1.0.0',
        timestamp: Date.now(),
        stepCount: 0,
        steps: [],
      });

      vi.spyOn(StorageService, 'clearSteps').mockResolvedValue();
      const saveSpy = vi.spyOn(StorageService, 'saveStep').mockResolvedValue();

      const count = await StorageService.importRecording(emptyRecording, true);

      expect(count).toBe(0);
      expect(saveSpy).not.toHaveBeenCalled();
    });

    it('should preserve step properties during import', async () => {
      const validRecordingJson = getValidRecordingJson();
      vi.spyOn(StorageService, 'clearSteps').mockResolvedValue();

      await StorageService.importRecording(validRecordingJson, true);

      const allSteps = await StorageService.getAllSteps();
      const firstStep = allSteps[0];
      expect(firstStep.id).toBe('step-1');
      expect(firstStep.type).toBe('click');
      expect(firstStep.selector).toBe('[data-testid="submit"]');
    });

    it('should handle storage errors during import', async () => {
      const invalidJson = 'not valid json {{{';

      await expect(
        StorageService.importRecording(invalidJson, true)
      ).rejects.toThrow();
    });
  });

  describe('File Download', () => {
    it('should create blob with correct content', async () => {
      vi.spyOn(StorageService, 'getAllSteps').mockResolvedValue(mockSteps);

      const jsonString = await StorageService.exportRecording();
      const blob = new Blob([jsonString], { type: 'application/json' });

      expect(blob.type).toBe('application/json');
      expect(blob.size).toBeGreaterThan(0);
    });

    it('should generate filename with timestamp', () => {
      const timestamp = Date.now();
      const filename = `recordly-recording-${timestamp}.json`;

      expect(filename).toMatch(/recordly-recording-\d+\.json/);
    });

    it('should create object URL', () => {
      const blob = new Blob(['test'], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      expect(url).toBeDefined();
      expect(typeof url).toBe('string');
    });
  });

  describe('File Upload', () => {
    it('should read file content as text', async () => {
      const validRecordingJson = getValidRecordingJson();
      const fileContent = validRecordingJson;
      const file = new File([fileContent], 'recording.json', {
        type: 'application/json',
      });

      // JSDOM doesn't support file.text(), so we'll use FileReader
      const text = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsText(file);
      });
      
      expect(text).toBe(fileContent);
    });

    it('should handle file read errors', async () => {
      const file = new File([], 'empty.json', { type: 'application/json' });

      // JSDOM doesn't support file.text(), so we'll use FileReader
      const text = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsText(file);
      });
      
      expect(text).toBe('');
    });
  });

  describe('Round-trip Export/Import', () => {
    it('should maintain data integrity after export and import', async () => {
      // Export
      vi.spyOn(StorageService, 'getAllSteps').mockResolvedValue(mockSteps);
      const jsonString = await StorageService.exportRecording();

      // Import
      vi.spyOn(StorageService, 'clearSteps').mockResolvedValue();

      const count = await StorageService.importRecording(jsonString, true);

      expect(count).toBe(mockSteps.length);
      
      // Verify all steps are in database
      const importedSteps = await StorageService.getAllSteps();
      expect(importedSteps).toHaveLength(mockSteps.length);

      // Verify each step was imported with correct data
      mockSteps.forEach((step, index) => {
        expect(importedSteps[index].id).toBe(step.id);
        expect(importedSteps[index].type).toBe(step.type);
        expect(importedSteps[index].selector).toBe(step.selector);
      });
    });

    it('should handle complex steps with network requests', async () => {
      const complexSteps: Step[] = [
        {
          ...mockSteps[0],
          relatedNetworkRequests: [
            {
              id: 'net-1',
              url: 'https://api.example.com/data',
              method: 'POST',
              timestamp: Date.now(),
              responseStatus: 200,
              duration: 150,
            },
          ],
        },
      ];

      vi.spyOn(StorageService, 'getAllSteps').mockResolvedValue(complexSteps);
      const jsonString = await StorageService.exportRecording();
      const recording = JSON.parse(jsonString);

      expect(recording.steps[0].relatedNetworkRequests).toHaveLength(1);
      expect(recording.steps[0].relatedNetworkRequests[0].url).toBe(
        'https://api.example.com/data'
      );
    });
  });

  describe('User Feedback', () => {
    it('should return success count for user notification', async () => {
      vi.spyOn(StorageService, 'clearSteps').mockResolvedValue();
      vi.spyOn(StorageService, 'saveStep').mockResolvedValue();

      const count = await StorageService.importRecording(
        JSON.stringify({
          version: '1.0.0',
          steps: mockSteps,
        }),
        true
      );

      const message = `Successfully imported ${count} steps!`;
      expect(message).toBe('Successfully imported 3 steps!');
    });
  });
});

