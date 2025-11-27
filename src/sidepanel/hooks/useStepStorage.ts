import { useState, useEffect, useCallback } from 'react';
import type { Step, NetworkRequest } from '../../shared/types';
import { StorageService } from '../../shared/services/StorageService';
import { useStepHistory } from './useStepHistory';

export const useStepStorage = () => {
  const [steps, setSteps] = useState<Step[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize history hook
  const { 
    historyIndex, 
    history,
    saveToHistory, 
    handleUndo, 
    handleRedo,
    resetHistory 
  } = useStepHistory(setSteps);

  // Load steps from IndexedDB on mount
  useEffect(() => {
    const loadSteps = async () => {
      try {
        const savedSteps = await StorageService.getAllSteps();
        setSteps(savedSteps);
        if (savedSteps.length > 0) {
          resetHistory(savedSteps);
        }
      } catch (error) {
        console.error('Failed to load steps:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadSteps();
  }, [resetHistory]);

  const addStep = useCallback((step: Step) => {
    setSteps((prevSteps) => {
      // Logic for deduping
      if (prevSteps.length > 0) {
        const lastStep = prevSteps[prevSteps.length - 1];
        const isConsecutiveDuplicate = 
          lastStep.selector === step.selector &&
          lastStep.type === step.type &&
          (() => {
            if (step.type === 'click') {
              return Math.abs(lastStep.timestamp - step.timestamp) < 1000;
            }
            if (step.type === 'input' || step.type === 'change') {
              const timeDiff = Math.abs(lastStep.timestamp - step.timestamp);
              const sameValue = lastStep.value === step.value;
              return sameValue && timeDiff < 2000;
            }
            return false;
          })();
        
        if (isConsecutiveDuplicate) {
          return prevSteps;
        }
      }
      
      StorageService.saveStep(step).catch((error) => {
        console.error('Failed to save step:', error);
      });
      
      const newSteps = [...prevSteps, step];
      setTimeout(() => saveToHistory(newSteps), 0);
      return newSteps;
    });
  }, [saveToHistory]);

  const updateStep = useCallback(async (updatedStep: Step) => {
    try {
      setSteps((prevSteps) => {
        const newSteps = prevSteps.map((step) => {
          if (step.id === updatedStep.id) {
            StorageService.saveStep(updatedStep).catch((error) => {
              console.error('Failed to update step in IndexedDB:', error);
            });
            return updatedStep;
          }
          return step;
        });
        
        saveToHistory(newSteps);
        return newSteps;
      });
    } catch (error) {
      console.error('Failed to save edited step:', error);
    }
  }, [saveToHistory]);

  const deleteStep = useCallback(async (stepId: string) => {
    try {
      await StorageService.deleteStep(stepId);
      setSteps((prevSteps) => {
        const newSteps = prevSteps.filter((s) => s.id !== stepId);
        saveToHistory(newSteps);
        return newSteps;
      });
    } catch (error) {
      console.error('Failed to delete step:', error);
    }
  }, [saveToHistory]);

  const clearSteps = useCallback(async () => {
    try {
      await StorageService.clearSteps();
      setSteps([]);
    } catch (error) {
      console.error('Failed to clear steps:', error);
    }
  }, []);

  const addNetworkRequest = useCallback((networkRequest: NetworkRequest) => {
    setSteps((prevSteps) => {
      if (prevSteps.length === 0) return prevSteps;
      
      const now = networkRequest.timestamp;
      const recentSteps = prevSteps.filter(
        (step) => now - step.timestamp >= 0 && now - step.timestamp <= 5000
      );
      
      if (recentSteps.length === 0) return prevSteps;
      
      const mostRecentStep = recentSteps[recentSteps.length - 1];
      const updatedSteps = prevSteps.map((step) => {
        if (step.id === mostRecentStep.id) {
          const updatedStep = {
            ...step,
            relatedNetworkRequests: [
              ...(step.relatedNetworkRequests || []),
              networkRequest
            ]
          };
          
          StorageService.saveStep(updatedStep).catch((error) => {
            console.error('Failed to update step with network request:', error);
          });
          
          return updatedStep;
        }
        return step;
      });
      
      return updatedSteps;
    });
  }, []);

  return {
    steps,
    setSteps,
    isLoading,
    historyIndex,
    history, // Exposed for enabling/disabling Undo/Redo buttons
    addStep,
    updateStep,
    deleteStep,
    clearSteps,
    handleUndo,
    handleRedo,
    addNetworkRequest
  };
};


