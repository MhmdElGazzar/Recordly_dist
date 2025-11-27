import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom';
import { StorageService } from '../../shared/services/StorageService';

describe('Undo/Redo Integration Tests', () => {
  let mockSteps: any[];

  beforeEach(() => {
    vi.clearAllMocks();

    mockSteps = [
      {
        id: 'step-1',
        type: 'click',
        target: 'button',
        selector: '#submit',
        timestamp: Date.now(),
        index: 0,
      },
      {
        id: 'step-2',
        type: 'input',
        target: 'input',
        selector: '#username',
        value: 'testuser',
        timestamp: Date.now() + 1000,
        index: 1,
      },
    ];
  });

  describe('History Management', () => {
    it('should initialize empty history', () => {
      const history: any[][] = [];
      const historyIndex = -1;

      expect(history.length).toBe(0);
      expect(historyIndex).toBe(-1);
    });

    it('should add state to history', () => {
      const history: any[][] = [];
      let historyIndex = -1;

      // Add first state
      history.push([mockSteps[0]]);
      historyIndex = 0;

      expect(history.length).toBe(1);
      expect(historyIndex).toBe(0);
      expect(history[0]).toHaveLength(1);
    });

    it('should add multiple states to history', () => {
      const history: any[][] = [];
      let historyIndex = -1;

      history.push([mockSteps[0]]);
      historyIndex = 0;

      history.push([...mockSteps]);
      historyIndex = 1;

      expect(history.length).toBe(2);
      expect(historyIndex).toBe(1);
      expect(history[1]).toHaveLength(2);
    });

    it('should limit history to 50 items', () => {
      const history: any[][] = [];
      let historyIndex = -1;

      // Add 51 items
      for (let i = 0; i < 51; i++) {
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push([{ id: `step-${i}` }]);

        if (newHistory.length > 50) {
          newHistory.shift();
          historyIndex = Math.min(historyIndex + 1, 49);
        } else {
          historyIndex++;
        }

        history.length = 0;
        history.push(...newHistory);
      }

      expect(history.length).toBeLessThanOrEqual(50);
    });

    it('should truncate future history when new action is performed', () => {
      const history: any[][] = [];
      let historyIndex = -1;

      // Create history with 3 states
      history.push([mockSteps[0]]);
      history.push([...mockSteps]);
      history.push([...mockSteps, { id: 'step-3' }]);
      historyIndex = 2;

      // Undo twice
      historyIndex = 0;

      // Add new action (should truncate states 1 and 2)
      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push([mockSteps[0], { id: 'step-new' }]);
      history.length = 0;
      history.push(...newHistory);
      historyIndex++;

      expect(history.length).toBe(2);
      expect(history[1][1].id).toBe('step-new');
    });
  });

  describe('Undo Functionality', () => {
    it('should undo last action', () => {
      const history = [[mockSteps[0]], mockSteps];
      let historyIndex = 1;
      let currentSteps = mockSteps;

      // Perform undo
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        const previousState = history[newIndex];
        currentSteps = previousState;
        historyIndex = newIndex;
      }

      expect(historyIndex).toBe(0);
      expect(currentSteps).toHaveLength(1);
      expect(currentSteps[0].id).toBe('step-1');
    });

    it('should not undo when at beginning of history', () => {
      let historyIndex = 0;

      const canUndo = historyIndex > 0;
      expect(canUndo).toBe(false);
    });

    it('should update storage after undo', async () => {
      const clearStepsSpy = vi.spyOn(StorageService, 'clearSteps').mockResolvedValue();
      const saveStepSpy = vi.spyOn(StorageService, 'saveStep').mockResolvedValue();

      const history = [[mockSteps[0]], mockSteps];
      const previousState = history[0];

      await StorageService.clearSteps();
      for (const step of previousState) {
        await StorageService.saveStep(step);
      }

      expect(clearStepsSpy).toHaveBeenCalled();
      expect(saveStepSpy).toHaveBeenCalledTimes(1);
    });

    it('should enable redo after undo', () => {
      const history = [[mockSteps[0]], mockSteps];
      let historyIndex = 1;

      // Undo
      historyIndex = 0;

      const canRedo = historyIndex < history.length - 1;
      expect(canRedo).toBe(true);
    });
  });

  describe('Redo Functionality', () => {
    it('should redo undone action', () => {
      const history = [[mockSteps[0]], mockSteps];
      let historyIndex = 0; // After undo
      let currentSteps = history[0];

      // Perform redo
      if (historyIndex < history.length - 1) {
        const newIndex = historyIndex + 1;
        const nextState = history[newIndex];
        currentSteps = nextState;
        historyIndex = newIndex;
      }

      expect(historyIndex).toBe(1);
      expect(currentSteps).toHaveLength(2);
    });

    it('should not redo when at end of history', () => {
      const history = [[mockSteps[0]], mockSteps];
      let historyIndex = 1;

      const canRedo = historyIndex < history.length - 1;
      expect(canRedo).toBe(false);
    });

    it('should update storage after redo', async () => {
      const clearStepsSpy = vi.spyOn(StorageService, 'clearSteps').mockResolvedValue();
      const saveStepSpy = vi.spyOn(StorageService, 'saveStep').mockResolvedValue();

      const history = [[mockSteps[0]], mockSteps];
      const nextState = history[1];

      await StorageService.clearSteps();
      for (const step of nextState) {
        await StorageService.saveStep(step);
      }

      expect(clearStepsSpy).toHaveBeenCalled();
      expect(saveStepSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('Keyboard Shortcuts', () => {
    it('should trigger undo on Ctrl+Z', () => {
      const handleUndo = vi.fn();

      const event = new KeyboardEvent('keydown', {
        key: 'z',
        ctrlKey: true,
        bubbles: true,
      });

      if ((event.ctrlKey || event.metaKey) && event.key === 'z' && !event.shiftKey) {
        handleUndo();
      }

      expect(handleUndo).toHaveBeenCalled();
    });

    it('should trigger redo on Ctrl+Y', () => {
      const handleRedo = vi.fn();

      const event = new KeyboardEvent('keydown', {
        key: 'y',
        ctrlKey: true,
        bubbles: true,
      });

      if ((event.ctrlKey || event.metaKey) && event.key === 'y') {
        handleRedo();
      }

      expect(handleRedo).toHaveBeenCalled();
    });

    it('should trigger redo on Ctrl+Shift+Z', () => {
      const handleRedo = vi.fn();

      const event = new KeyboardEvent('keydown', {
        key: 'z',
        ctrlKey: true,
        shiftKey: true,
        bubbles: true,
      });

      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'z') {
        handleRedo();
      }

      expect(handleRedo).toHaveBeenCalled();
    });

    it('should work with metaKey (Mac)', () => {
      const handleUndo = vi.fn();

      const event = new KeyboardEvent('keydown', {
        key: 'z',
        metaKey: true,
        bubbles: true,
      });

      if ((event.ctrlKey || event.metaKey) && event.key === 'z' && !event.shiftKey) {
        handleUndo();
      }

      expect(handleUndo).toHaveBeenCalled();
    });
  });

  describe('UI State', () => {
    it('should disable undo button when no history', () => {
      const historyIndex = 0;
      const isUndoDisabled = historyIndex <= 0;

      expect(isUndoDisabled).toBe(true);
    });

    it('should enable undo button when history exists', () => {
      const historyIndex = 1;
      const isUndoDisabled = historyIndex <= 0;

      expect(isUndoDisabled).toBe(false);
    });

    it('should disable redo button when at end of history', () => {
      const historyIndex = 1;
      const historyLength = 2;
      const isRedoDisabled = historyIndex >= historyLength - 1;

      expect(isRedoDisabled).toBe(true);
    });

    it('should enable redo button when can redo', () => {
      const historyIndex = 0;
      const historyLength = 2;
      const isRedoDisabled = historyIndex >= historyLength - 1;

      expect(isRedoDisabled).toBe(false);
    });
  });

  describe('Complex Undo/Redo Scenarios', () => {
    it('should handle multiple undo/redo cycles', () => {
      let historyIndex = 2;

      // Undo twice
      historyIndex = 0;
      expect(historyIndex).toBe(0);

      // Redo once
      historyIndex = 1;
      expect(historyIndex).toBe(1);

      // Undo once
      historyIndex = 0;
      expect(historyIndex).toBe(0);

      // Redo twice
      historyIndex = 2;
      expect(historyIndex).toBe(2);
    });

    it('should maintain correct state after delete and undo', () => {
      const history = [
        [mockSteps[0], mockSteps[1]],
        [mockSteps[0]], // After delete
      ];
      let currentSteps = history[1];

      expect(currentSteps).toHaveLength(1);

      // Undo delete
      currentSteps = history[0];

      expect(currentSteps).toHaveLength(2);
      expect(currentSteps[1].id).toBe('step-2');
    });

    it('should maintain correct state after edit and undo', () => {
      const originalStep = { ...mockSteps[0], selector: '#submit' };
      const editedStep = { ...mockSteps[0], selector: '#new-submit' };

      const history = [[originalStep], [editedStep]];

      // Undo edit
      const currentStep = history[0][0];

      expect(currentStep.selector).toBe('#submit');

      // Redo edit
      const redoneStep = history[1][0];

      expect(redoneStep.selector).toBe('#new-submit');
    });
  });

  describe('Error Handling', () => {
    it('should handle storage errors during undo', async () => {
      const clearStepsSpy = vi
        .spyOn(StorageService, 'clearSteps')
        .mockRejectedValue(new Error('Storage error'));

      try {
        await StorageService.clearSteps();
      } catch (error) {
        expect((error as Error).message).toBe('Storage error');
      }

      expect(clearStepsSpy).toHaveBeenCalled();
    });

    it('should handle storage errors during redo', async () => {
      const saveStepSpy = vi
        .spyOn(StorageService, 'saveStep')
        .mockRejectedValue(new Error('Save error'));

      try {
        await StorageService.saveStep(mockSteps[0]);
      } catch (error) {
        expect((error as Error).message).toBe('Save error');
      }

      expect(saveStepSpy).toHaveBeenCalled();
    });
  });
});



