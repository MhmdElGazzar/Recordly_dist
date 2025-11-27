import { useState, useCallback } from 'react';
import type { Step } from '../../shared/types';
import { StorageService } from '../../shared/services/StorageService';

export const useStepHistory = (
  setSteps: (steps: Step[]) => void,
  saveToStorage: boolean = true
) => {
  const [history, setHistory] = useState<Step[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const saveToHistory = useCallback((newSteps: Step[]) => {
    setHistory((prevHistory) => {
      const newHistory = prevHistory.slice(0, historyIndex + 1);
      newHistory.push([...newSteps]);
      // Keep history limited to 50 states to prevent memory issues
      if (newHistory.length > 50) {
        newHistory.shift();
        return newHistory;
      }
      return newHistory;
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 49));
  }, [historyIndex]);

  const handleUndo = useCallback(async () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const previousState = history[newIndex];
      setSteps(previousState);
      setHistoryIndex(newIndex);
      
      if (saveToStorage) {
        try {
          await StorageService.clearSteps();
          for (const step of previousState) {
            await StorageService.saveStep(step);
          }
        } catch (error) {
          console.error('Failed to update storage on undo:', error);
        }
      }
    }
  }, [historyIndex, history, setSteps, saveToStorage]);
  
  const handleRedo = useCallback(async () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      const nextState = history[newIndex];
      setSteps(nextState);
      setHistoryIndex(newIndex);
      
      if (saveToStorage) {
        try {
          await StorageService.clearSteps();
          for (const step of nextState) {
            await StorageService.saveStep(step);
          }
        } catch (error) {
          console.error('Failed to update storage on redo:', error);
        }
      }
    }
  }, [historyIndex, history, setSteps, saveToStorage]);

  const resetHistory = useCallback((initialSteps: Step[]) => {
    setHistory([initialSteps]);
    setHistoryIndex(0);
  }, []);

  return {
    history,
    historyIndex,
    saveToHistory,
    handleUndo,
    handleRedo,
    resetHistory
  };
};


