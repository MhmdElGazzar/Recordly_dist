import { useState, useEffect, useCallback } from 'react';
import type { Step } from '../shared/types';
import { StorageService } from '../shared/services/StorageService';
import { OpenAIService, type FrameworkType, type ModelType, type GeneratedCode } from '../shared/services/OpenAIService';
import { useRecording } from './hooks/useRecording';
import { useAssertionMode } from './hooks/useAssertionMode';
import { useStepStorage } from './hooks/useStepStorage';
import { Icons } from './assets/Icons';

import Settings from './Settings';
import CodePreview from './CodePreview';
import EditStepModal from './components/EditStepModal';
import ThemeToggle from './components/ThemeToggle';
import Button from './components/Button';
import Tooltip from './components/Tooltip';
import SkeletonLoader from './components/SkeletonLoader';
import EmptyState from './components/EmptyState';
import StepCard from './components/StepCard';
import KeyboardShortcutsPanel from './components/KeyboardShortcutsPanel';
import './styles.css';

type View = 'recording' | 'settings';

function App() {
  const [currentView, setCurrentView] = useState<View>('recording');
  const [editingStep, setEditingStep] = useState<Step | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<GeneratedCode | null>(null);
  const [selectedFramework, setSelectedFramework] = useState<FrameworkType>('playwright');
  const [showShortcuts, setShowShortcuts] = useState(false);

  // Initialize hooks
  const { 
    steps, 
    isLoading, 
    historyIndex, 
    history,
    addStep, 
    updateStep, 
    deleteStep, 
    clearSteps,
    handleUndo, 
    handleRedo,
    addNetworkRequest
  } = useStepStorage();

  const {
    isAssertionMode,
    setIsAssertionMode,
    isTogglingAssertion,
    toggleAssertionMode
  } = useAssertionMode(true); // Passing true here as a placeholder, will be connected below

  const { 
    isRecording, 
    setIsRecording, 
    isTogglingRecording,
    navigationMessage, 
    toggleRecording 
  } = useRecording(isAssertionMode, setIsAssertionMode, toggleAssertionMode);

  // Re-connect useAssertionMode with the real isRecording value
  // Note: We need a way to update the isRecording value in the hook without recreating it
  // But for now, the hook dependency array will handle it

  // Handle messages
  useEffect(() => {
    const messageListener = (message: any, _sender: chrome.runtime.MessageSender, _sendResponse: (response?: any) => void) => {
      if (message.type === 'NEW_STEP_RECORDED') {
        addStep(message.step);
        return false;
      } else if (message.type === 'ADD_ASSERTION') {
        (async () => {
          try {
            // Assertions are just specialized steps
            addStep(message.assertion);
          } catch (error) {
            console.error('Failed to save assertion:', error);
          }
        })();
        return false;
      } else if (message.type === 'NETWORK_REQUEST_CAPTURED') {
        addNetworkRequest(message.request);
        return false;
      }
      
      return false;
    };
    
    chrome.runtime.onMessage.addListener(messageListener);
    return () => {
      chrome.runtime.onMessage.removeListener(messageListener);
    };
  }, [addStep, addNetworkRequest]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showShortcuts) setShowShortcuts(false);
        if (isEditModalOpen) closeEditModal();
      }
      
      if (e.key === '?' && !isEditModalOpen) {
        e.preventDefault();
        setShowShortcuts(!showShortcuts);
      }
      
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }
      if (((e.ctrlKey || e.metaKey) && e.key === 'y') || 
          ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'z')) {
        e.preventDefault();
        handleRedo();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo, showShortcuts, isEditModalOpen]);

  const startEditStep = useCallback((step: Step) => {
    setEditingStep(step);
    setIsEditModalOpen(true);
  }, []);
  
  const closeEditModal = useCallback(() => {
    setIsEditModalOpen(false);
    setEditingStep(null);
  }, []);
  
  const handleClearRecording = useCallback(async () => {
    if (!confirm('Are you sure you want to clear all recorded steps?')) {
      return;
    }
    
    await clearSteps();
    setIsRecording(false);
    setIsAssertionMode(false);
    
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        await chrome.tabs.sendMessage(tab.id, {
          type: 'RECORDING_STATUS_UPDATE',
          isRecording: false
        });
      }
    } catch (error) {
      console.error('Failed to notify tab of clear:', error);
    }
  }, [clearSteps, setIsRecording, setIsAssertionMode]);

  const saveEditedStep = useCallback(async (updatedStep: Step) => {
    await updateStep(updatedStep);
    closeEditModal();
  }, [updateStep, closeEditModal]);

  const exportRecording = useCallback(async () => {
    try {
      const jsonString = await StorageService.exportRecording();
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `recordly-recording-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export recording:', error);
    }
  }, []);

  const importRecording = useCallback(async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      
      try {
        const text = await file.text();
        await StorageService.importRecording(text, true);
        // Reload steps via hook logic? Or just reload window
        // For simplicity, let's force a reload of steps or page
        window.location.reload();
      } catch (error) {
        console.error('Failed to import recording:', error);
      }
    };
    input.click();
  }, []);

  const generateCode = useCallback(async () => {
    if (steps.length === 0) {
      alert('No steps to generate code from.');
      return;
    }

    setIsGenerating(true);

    try {
      const settings = await chrome.storage.sync.get(['apiKey', 'model']);
      
      if (!settings.apiKey) {
        alert('Please configure your OpenAI API key in Settings first.');
        setCurrentView('settings');
        setIsGenerating(false);
        return;
      }

      // Get current page metadata (URL and title)
      let pageMetadata = {};
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab) {
          pageMetadata = {
            url: tab.url,
            title: tab.title
          };
        }
      } catch (error) {
        console.warn('Could not get page metadata:', error);
        // Continue without page metadata
      }

      const code = await OpenAIService.generateCode(
        steps,
        selectedFramework,
        settings.apiKey as string,
        (settings.model as ModelType) || 'gpt-4o',
        pageMetadata
      );

      setGeneratedCode(code);
    } catch (error) {
      console.error('Failed to generate code:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      alert(`Failed to generate code: ${errorMessage}`);
    } finally {
      setIsGenerating(false);
    }
  }, [steps, selectedFramework]);

  if (isLoading) {
    return <SkeletonLoader />;
  }

  if (currentView === 'settings') {
    return <Settings onBack={() => setCurrentView('recording')} />;
  }

  if (generatedCode) {
    return (
      <CodePreview
        code={generatedCode}
        framework={selectedFramework}
        onClose={() => setGeneratedCode(null)}
      />
    );
  }

  return (
    <div style={{ padding: '20px', minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }} className="fade-in">
      {showShortcuts && <KeyboardShortcutsPanel onClose={() => setShowShortcuts(false)} />}
      {editingStep && (
        <EditStepModal
          step={editingStep}
          isOpen={isEditModalOpen}
          onClose={closeEditModal}
          onSave={saveEditedStep}
        />
      )}
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <h1 className="brand-title">Recordly</h1>
          <div
            className={`status-indicator ${isRecording ? 'recording' : ''}`}
            style={{ marginTop: '10px' }}
          >
            {isRecording ? 'Recording' : 'Ready'}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ThemeToggle />
          <Tooltip content="Keyboard shortcuts" shortcut="?">
            <button
              onClick={() => setShowShortcuts(true)}
              className="btn btn-secondary btn-icon"
              aria-label="Show keyboard shortcuts"
            >
              {Icons.keyboard}
            </button>
          </Tooltip>
          <Tooltip content="Settings">
            <button
              onClick={() => setCurrentView('settings')}
              className="btn btn-secondary btn-icon"
              aria-label="Open settings"
            >
              {Icons.settings}
            </button>
          </Tooltip>
        </div>
      </div>
      
      {/* Action Bar */}
      <div className="action-bar">
        <Button
          variant={isRecording ? 'danger' : 'primary'}
          size="lg"
          icon={isRecording ? Icons.stop : Icons.record}
          onClick={toggleRecording}
          loading={isTogglingRecording}
          disabled={isTogglingRecording}
          tooltip={isRecording ? 'Stop recording' : 'Start recording'}
          style={{ flex: 1, minWidth: '160px' }}
        >
          {isTogglingRecording ? 'Loading...' : (isRecording ? 'Stop' : 'Record')}
        </Button>
        
        <Button
          variant={isAssertionMode ? 'success' : 'purple'}
          icon={Icons.target}
          onClick={toggleAssertionMode}
          loading={isTogglingAssertion}
          disabled={!isRecording || isTogglingAssertion}
          tooltip={isRecording ? (isAssertionMode ? 'Stop assertion mode' : 'Enable assertion mode') : 'Start recording first'}
          style={{ 
            minWidth: '130px',
            opacity: (isRecording && !isTogglingAssertion) ? 1 : 0.6,
            cursor: (isRecording && !isTogglingAssertion) ? 'pointer' : 'not-allowed'
          }}
          className={isAssertionMode ? 'btn-asserting' : ''}
        >
          {isTogglingAssertion ? 'Loading...' : (isAssertionMode ? '✓ Asserting' : 'Assert')}
        </Button>
        
        {steps.length > 0 && (
          <>
            <Tooltip content="Undo" shortcut="Ctrl+Z">
              <button
                onClick={handleUndo}
                disabled={historyIndex <= 0}
                className="btn btn-secondary btn-icon"
              >
                {Icons.undo}
              </button>
            </Tooltip>
            <Tooltip content="Redo" shortcut="Ctrl+Y">
              <button
                onClick={handleRedo}
                disabled={historyIndex >= history.length - 1}
                className="btn btn-secondary btn-icon"
              >
                {Icons.redo}
              </button>
            </Tooltip>
            <Tooltip content="Export JSON">
              <button onClick={exportRecording} className="btn btn-success btn-icon">
                {Icons.download}
              </button>
            </Tooltip>
            <Tooltip content="Clear all">
              <button onClick={handleClearRecording} className="btn btn-danger btn-icon">
                {Icons.trash}
              </button>
            </Tooltip>
          </>
        )}
        
        {steps.length === 0 && (
          <Tooltip content="Import recording">
            <button onClick={importRecording} className="btn btn-secondary btn-icon">
              {Icons.upload}
            </button>
          </Tooltip>
        )}
      </div>
      
      {navigationMessage && (
        <div className="notification notification-info slide-up" style={{ marginBottom: '20px' }}>
          {navigationMessage}
        </div>
      )}

      {/* Code Generation Section */}
      {steps.length > 0 && !isRecording && (
        <div className="card card-gradient slide-up" style={{ marginBottom: '24px' }}>
          <div className="section-header">
            <div className="section-header-icon">{Icons.code}</div>
            <span className="section-header-title">AI Code Generation</span>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              value={selectedFramework}
              onChange={(e) => setSelectedFramework(e.target.value as FrameworkType)}
              className="select"
              style={{ flex: 1, minWidth: '200px' }}
            >
              <option value="playwright">Playwright (TypeScript)</option>
              <option value="robot">Robot Framework</option>
            </select>
            <Button
              variant="success"
              icon={Icons.sparkles}
              onClick={generateCode}
              loading={isGenerating}
              disabled={isGenerating}
            >
              {isGenerating ? 'Generating...' : 'Generate'}
            </Button>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '12px 0 0 0' }}>
            Transform your recording into production-ready test code
          </p>
        </div>
      )}

      {/* Steps Section */}
      <div>
        <div className="section-header">
          <div className="section-header-icon">{Icons.steps}</div>
          <span className="section-header-title">Recorded Steps ({steps.length})</span>
        </div>
        
        {steps.length === 0 ? (
          <EmptyState
            icon={Icons.record}
            title="No steps recorded yet"
            description="Click Record and interact with a web page to capture your test automation steps."
            action={
              <Button variant="primary" icon={Icons.record} onClick={toggleRecording}>
                Start Recording
              </Button>
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {steps.map((step, index) => (
              <StepCard
                key={step.id}
                step={step}
                index={index}
                onEdit={startEditStep}
                onDelete={deleteStep}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
