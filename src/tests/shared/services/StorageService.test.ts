import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { StorageService } from '@/shared/services/StorageService';
import type { Step } from '@/shared/types';
import 'fake-indexeddb/auto';

describe('StorageService', () => {
  // Clear database before each test
  beforeEach(async () => {
    await StorageService.clearSteps();
  });

  afterEach(async () => {
    await StorageService.clearSteps();
  });

  describe('saveStep', () => {
    it('should save a step to IndexedDB', async () => {
      const step: Step = {
        id: 'test-1',
        type: 'click',
        target: 'button',
        selector: '#submit-btn',
        timestamp: Date.now(),
        index: 0,
      };

      await StorageService.saveStep(step);
      const steps = await StorageService.getAllSteps();

      expect(steps).toHaveLength(1);
      expect(steps[0]).toEqual(step);
    });

    it('should update existing step with same id', async () => {
      const step: Step = {
        id: 'test-1',
        type: 'click',
        target: 'button',
        selector: '#submit-btn',
        timestamp: Date.now(),
        index: 0,
      };

      await StorageService.saveStep(step);
      
      const updatedStep = { ...step, value: 'updated' };
      await StorageService.saveStep(updatedStep);

      const steps = await StorageService.getAllSteps();
      expect(steps).toHaveLength(1);
      expect(steps[0].value).toBe('updated');
    });
  });

  describe('getAllSteps', () => {
    it('should return empty array when no steps exist', async () => {
      const steps = await StorageService.getAllSteps();
      expect(steps).toEqual([]);
    });

    it('should return all steps ordered by timestamp', async () => {
      const step1: Step = {
        id: 'test-1',
        type: 'click',
        target: 'button',
        selector: '#btn1',
        timestamp: 1000,
        index: 0,
      };

      const step2: Step = {
        id: 'test-2',
        type: 'input',
        target: 'input',
        selector: '#input1',
        timestamp: 2000,
        index: 1,
      };

      const step3: Step = {
        id: 'test-3',
        type: 'change',
        target: 'select',
        selector: '#select1',
        timestamp: 1500,
        index: 2,
      };

      await StorageService.saveStep(step1);
      await StorageService.saveStep(step2);
      await StorageService.saveStep(step3);

      const steps = await StorageService.getAllSteps();
      expect(steps).toHaveLength(3);
      expect(steps[0].timestamp).toBe(1000);
      expect(steps[1].timestamp).toBe(1500);
      expect(steps[2].timestamp).toBe(2000);
    });
  });

  describe('deleteStep', () => {
    it('should delete a specific step by id', async () => {
      const step1: Step = {
        id: 'test-1',
        type: 'click',
        target: 'button',
        selector: '#btn1',
        timestamp: Date.now(),
        index: 0,
      };

      const step2: Step = {
        id: 'test-2',
        type: 'input',
        target: 'input',
        selector: '#input1',
        timestamp: Date.now(),
        index: 1,
      };

      await StorageService.saveStep(step1);
      await StorageService.saveStep(step2);

      await StorageService.deleteStep('test-1');

      const steps = await StorageService.getAllSteps();
      expect(steps).toHaveLength(1);
      expect(steps[0].id).toBe('test-2');
    });

    it('should not throw error when deleting non-existent step', async () => {
      await expect(
        StorageService.deleteStep('non-existent')
      ).resolves.not.toThrow();
    });
  });

  describe('clearSteps', () => {
    it('should clear all steps', async () => {
      const step1: Step = {
        id: 'test-1',
        type: 'click',
        target: 'button',
        selector: '#btn1',
        timestamp: Date.now(),
        index: 0,
      };

      const step2: Step = {
        id: 'test-2',
        type: 'input',
        target: 'input',
        selector: '#input1',
        timestamp: Date.now(),
        index: 1,
      };

      await StorageService.saveStep(step1);
      await StorageService.saveStep(step2);

      await StorageService.clearSteps();

      const steps = await StorageService.getAllSteps();
      expect(steps).toHaveLength(0);
    });
  });

  describe('getStepCount', () => {
    it('should return 0 when no steps exist', async () => {
      const count = await StorageService.getStepCount();
      expect(count).toBe(0);
    });

    it('should return correct count of steps', async () => {
      const step1: Step = {
        id: 'test-1',
        type: 'click',
        target: 'button',
        selector: '#btn1',
        timestamp: Date.now(),
        index: 0,
      };

      const step2: Step = {
        id: 'test-2',
        type: 'input',
        target: 'input',
        selector: '#input1',
        timestamp: Date.now(),
        index: 1,
      };

      await StorageService.saveStep(step1);
      await StorageService.saveStep(step2);

      const count = await StorageService.getStepCount();
      expect(count).toBe(2);
    });
  });

  describe('getStepsByType', () => {
    it('should return only steps of specified type', async () => {
      const clickStep: Step = {
        id: 'test-1',
        type: 'click',
        target: 'button',
        selector: '#btn1',
        timestamp: Date.now(),
        index: 0,
      };

      const inputStep: Step = {
        id: 'test-2',
        type: 'input',
        target: 'input',
        selector: '#input1',
        timestamp: Date.now(),
        index: 1,
      };

      const anotherClickStep: Step = {
        id: 'test-3',
        type: 'click',
        target: 'button',
        selector: '#btn2',
        timestamp: Date.now(),
        index: 2,
      };

      await StorageService.saveStep(clickStep);
      await StorageService.saveStep(inputStep);
      await StorageService.saveStep(anotherClickStep);

      const clickSteps = await StorageService.getStepsByType('click');
      expect(clickSteps).toHaveLength(2);
      expect(clickSteps.every(step => step.type === 'click')).toBe(true);

      const inputSteps = await StorageService.getStepsByType('input');
      expect(inputSteps).toHaveLength(1);
      expect(inputSteps[0].type).toBe('input');
    });

    it('should return empty array for non-existent type', async () => {
      const steps = await StorageService.getStepsByType('assertion');
      expect(steps).toEqual([]);
    });
  });

  describe('exportRecording', () => {
    it('should export recording as JSON string', async () => {
      const step: Step = {
        id: 'test-1',
        type: 'click',
        target: 'button',
        selector: '#btn1',
        timestamp: Date.now(),
        index: 0,
      };

      await StorageService.saveStep(step);

      const json = await StorageService.exportRecording();
      const recording = JSON.parse(json);

      expect(recording).toHaveProperty('version');
      expect(recording).toHaveProperty('timestamp');
      expect(recording).toHaveProperty('stepCount', 1);
      expect(recording).toHaveProperty('steps');
      expect(recording.steps).toHaveLength(1);
      expect(recording.steps[0]).toEqual(step);
    });

    it('should export empty recording when no steps exist', async () => {
      const json = await StorageService.exportRecording();
      const recording = JSON.parse(json);

      expect(recording.stepCount).toBe(0);
      expect(recording.steps).toEqual([]);
    });
  });

  describe('importRecording', () => {
    it('should import recording from JSON string', async () => {
      const recording = {
        version: '1.0.0',
        timestamp: Date.now(),
        stepCount: 2,
        steps: [
          {
            id: 'test-1',
            type: 'click',
            target: 'button',
            selector: '#btn1',
            timestamp: Date.now(),
            index: 0,
          },
          {
            id: 'test-2',
            type: 'input',
            target: 'input',
            selector: '#input1',
            timestamp: Date.now(),
            index: 1,
          },
        ],
      };

      const json = JSON.stringify(recording);
      const count = await StorageService.importRecording(json);

      expect(count).toBe(2);

      const steps = await StorageService.getAllSteps();
      expect(steps).toHaveLength(2);
    });

    it('should replace existing steps by default', async () => {
      const existingStep: Step = {
        id: 'existing-1',
        type: 'click',
        target: 'button',
        selector: '#btn1',
        timestamp: Date.now(),
        index: 0,
      };

      await StorageService.saveStep(existingStep);

      const recording = {
        version: '1.0.0',
        timestamp: Date.now(),
        stepCount: 1,
        steps: [
          {
            id: 'new-1',
            type: 'input',
            target: 'input',
            selector: '#input1',
            timestamp: Date.now(),
            index: 0,
          },
        ],
      };

      await StorageService.importRecording(JSON.stringify(recording));

      const steps = await StorageService.getAllSteps();
      expect(steps).toHaveLength(1);
      expect(steps[0].id).toBe('new-1');
    });

    it('should append steps when replace is false', async () => {
      const existingStep: Step = {
        id: 'existing-1',
        type: 'click',
        target: 'button',
        selector: '#btn1',
        timestamp: Date.now(),
        index: 0,
      };

      await StorageService.saveStep(existingStep);

      const recording = {
        version: '1.0.0',
        timestamp: Date.now(),
        stepCount: 1,
        steps: [
          {
            id: 'new-1',
            type: 'input',
            target: 'input',
            selector: '#input1',
            timestamp: Date.now(),
            index: 1,
          },
        ],
      };

      await StorageService.importRecording(JSON.stringify(recording), false);

      const steps = await StorageService.getAllSteps();
      expect(steps).toHaveLength(2);
    });

    it('should throw error for invalid JSON', async () => {
      await expect(
        StorageService.importRecording('invalid json')
      ).rejects.toThrow();
    });

    it('should throw error for invalid recording format', async () => {
      const invalidRecording = {
        version: '1.0.0',
        timestamp: Date.now(),
      };

      await expect(
        StorageService.importRecording(JSON.stringify(invalidRecording))
      ).rejects.toThrow('Invalid recording format');
    });
  });
});
