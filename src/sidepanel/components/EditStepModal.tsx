import React, { useState, useEffect } from 'react';
import type { Step, AssertionStep } from '../../shared/types';

interface EditStepModalProps {
  step: Step;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedStep: Step) => void;
}

// Type guard to check if step is an assertion
function isAssertionStep(step: Step): step is AssertionStep {
  return step.type === 'assertion';
}

const Icons = {
  close: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  spinner: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="spinner">
      <circle cx="12" cy="12" r="10" opacity="0.25" />
      <path d="M12 2 A10 10 0 0 1 22 12" opacity="0.75" />
    </svg>
  ),
};

const EditStepModal: React.FC<EditStepModalProps> = ({ step, isOpen, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    type: step.type,
    selector: step.selector,
    value: step.value || '',
    waitTime: 0,
    notes: '',
    // Assertion-specific fields
    assertionType: isAssertionStep(step) ? step.assertionType : 'visible' as const,
    expectedValue: isAssertionStep(step) ? step.expectedValue : '',
  });

  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    count: number;
    error: string | null;
  } | null>(null);

  const [isValidating, setIsValidating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFormData({
        type: step.type,
        selector: step.selector,
        value: step.value || '',
        waitTime: 0,
        notes: '',
        // Assertion-specific fields
        assertionType: isAssertionStep(step) ? step.assertionType : 'visible',
        expectedValue: isAssertionStep(step) ? step.expectedValue : '',
      });
      setValidationResult(null);
    }
  }, [isOpen, step]);

  const handleValidateSelector = async () => {
    setIsValidating(true);
    setValidationResult(null);

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab.id) {
        setValidationResult({ valid: false, count: 0, error: 'No active tab found' });
        return;
      }

      const response = await chrome.tabs.sendMessage(tab.id, {
        type: 'VALIDATE_SELECTOR',
        selector: formData.selector,
      });

      setValidationResult(response);
    } catch (error) {
      setValidationResult({
        valid: false,
        count: 0,
        error: error instanceof Error ? error.message : 'Validation failed',
      });
    } finally {
      setIsValidating(false);
    }
  };

  const handleSave = () => {
    if (formData.type === 'assertion') {
      // Create assertion step
      const updatedStep: AssertionStep = {
        ...step,
        type: 'assertion',
        selector: formData.selector,
        assertionType: formData.assertionType,
        expectedValue: formData.expectedValue,
      };
      onSave(updatedStep);
    } else {
      // Create regular step
      const updatedStep: Step = {
        ...step,
        type: formData.type as 'click' | 'input' | 'change',
        selector: formData.selector,
        value: formData.value || undefined,
      };
      onSave(updatedStep);
    }
  };
  
  // Generate assertion preview text
  const getAssertionPreview = (): string => {
    if (formData.type !== 'assertion') return '';
    
    const elementName = formData.selector.substring(0, 30);
    switch (formData.assertionType) {
      case 'visible':
        return `Assert that element "${elementName}" is visible`;
      case 'text':
        return `Assert that element "${elementName}" contains text "${formData.expectedValue}"`;
      case 'value':
        return `Assert that element "${elementName}" has value "${formData.expectedValue}"`;
      case 'attribute':
        return `Assert that element "${elementName}" has attribute "${formData.expectedValue}"`;
      case 'enabled':
        return `Assert that element "${elementName}" is enabled`;
      default:
        return 'Assertion preview';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      handleSave();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      onKeyDown={handleKeyDown}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        backdropFilter: 'blur(4px)',
      }}
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--bg-primary)',
          borderRadius: '16px',
          maxWidth: '600px',
          width: '90%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          border: '1px solid var(--border-color)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '20px 24px',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: '20px',
              fontWeight: '700',
              color: formData.type === 'assertion' ? '#10b981' : 'var(--text-primary)',
            }}
          >
            {formData.type === 'assertion' ? '🎯 Edit Assertion' : 'Edit Step'} #{step.index + 1}
          </h2>
          <button
            onClick={onClose}
            className="btn btn-secondary btn-icon"
            style={{ padding: '8px' }}
            aria-label="Close modal"
          >
            {Icons.close}
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px' }}>
          {/* Step Type */}
          <div style={{ marginBottom: '20px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '600',
                color: 'var(--text-primary)',
                marginBottom: '8px',
              }}
            >
              Step Type
            </label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
              className="select"
              style={{ width: '100%' }}
            >
              <option value="click">Click</option>
              <option value="input">Input</option>
              <option value="change">Change (Select)</option>
              <option value="assertion">Assertion</option>
            </select>
          </div>

          {/* Selector */}
          <div style={{ marginBottom: '20px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '600',
                color: 'var(--text-primary)',
                marginBottom: '8px',
              }}
            >
              Selector
            </label>
            <textarea
              value={formData.selector}
              onChange={(e) => setFormData({ ...formData, selector: e.target.value })}
              placeholder="#my-element or [data-testid='button']"
              className="input"
              rows={3}
              style={{
                width: '100%',
                fontFamily: "'SF Mono', 'Monaco', 'Consolas', monospace",
                fontSize: '13px',
                resize: 'vertical',
              }}
            />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginTop: '8px',
              }}
            >
              <button
                onClick={handleValidateSelector}
                disabled={isValidating || !formData.selector.trim()}
                className="btn btn-secondary"
                style={{ fontSize: '13px', padding: '6px 12px' }}
              >
                {isValidating ? (
                  <>
                    {Icons.spinner} Validating...
                  </>
                ) : (
                  'Validate Selector'
                )}
              </button>

              {validationResult && (
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: '500',
                    color: validationResult.valid ? 'var(--color-success)' : 'var(--color-danger)',
                  }}
                >
                  {validationResult.valid ? (
                    <>
                      {Icons.check} Valid ({validationResult.count}{' '}
                      {validationResult.count === 1 ? 'match' : 'matches'})
                    </>
                  ) : (
                    <>✗ {validationResult.error || 'Invalid selector'}</>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Value (for input/change types) */}
          {(formData.type === 'input' || formData.type === 'change') && (
            <div style={{ marginBottom: '20px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: 'var(--text-primary)',
                  marginBottom: '8px',
                }}
              >
                Value
              </label>
              <input
                type="text"
                value={formData.value}
                onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                placeholder="Enter value..."
                className="input"
                style={{ width: '100%' }}
              />
            </div>
          )}

          {/* Assertion-specific fields */}
          {formData.type === 'assertion' && (
            <>
              {/* Assertion Type */}
              <div style={{ marginBottom: '20px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: 'var(--text-primary)',
                    marginBottom: '8px',
                  }}
                >
                  Assertion Type
                </label>
                <select
                  value={formData.assertionType}
                  onChange={(e) => setFormData({ ...formData, assertionType: e.target.value as any })}
                  className="select"
                  style={{ width: '100%' }}
                >
                  <option value="visible">Element is Visible</option>
                  <option value="text">Contains Text</option>
                  <option value="value">Has Value</option>
                  <option value="attribute">Has Attribute</option>
                  <option value="enabled">Is Enabled</option>
                </select>
              </div>

              {/* Expected Value (for non-visible assertions) */}
              {formData.assertionType !== 'visible' && formData.assertionType !== 'enabled' && (
                <div style={{ marginBottom: '20px' }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: 'var(--text-primary)',
                      marginBottom: '8px',
                    }}
                  >
                    Expected Value
                  </label>
                  <input
                    type="text"
                    value={formData.expectedValue}
                    onChange={(e) => setFormData({ ...formData, expectedValue: e.target.value })}
                    placeholder={
                      formData.assertionType === 'text'
                        ? 'Expected text...'
                        : formData.assertionType === 'value'
                        ? 'Expected value...'
                        : 'Attribute name or value...'
                    }
                    className="input"
                    style={{ width: '100%' }}
                  />
                </div>
              )}

              {/* Assertion Preview */}
              <div
                style={{
                  marginBottom: '20px',
                  padding: '12px',
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  borderRadius: '8px',
                }}
              >
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#10b981',
                    marginBottom: '4px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  Preview
                </div>
                <div
                  style={{
                    fontSize: '14px',
                    color: 'var(--text-primary)',
                    fontStyle: 'italic',
                  }}
                >
                  {getAssertionPreview()}
                </div>
              </div>
            </>
          )}

          {/* Wait Time */}
          <div style={{ marginBottom: '20px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '600',
                color: 'var(--text-primary)',
                marginBottom: '8px',
              }}
            >
              Wait Time (ms)
            </label>
            <input
              type="number"
              value={formData.waitTime}
              onChange={(e) =>
                setFormData({ ...formData, waitTime: parseInt(e.target.value) || 0 })
              }
              min="0"
              max="10000"
              step="100"
              className="input"
              style={{ width: '100%' }}
            />
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Delay before executing this step (0-10000ms)
            </div>
          </div>

          {/* Notes */}
          <div style={{ marginBottom: '20px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '600',
                color: 'var(--text-primary)',
                marginBottom: '8px',
              }}
            >
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Add notes about this step..."
              className="input"
              rows={3}
              maxLength={500}
              style={{ width: '100%', resize: 'vertical' }}
            />
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {formData.notes.length}/500 characters
            </div>
          </div>

          {/* Element Info (read-only) */}
          <div
            style={{
              padding: '16px',
              backgroundColor: 'var(--bg-tertiary)',
              borderRadius: '8px',
              marginBottom: '20px',
            }}
          >
            <div
              style={{
                fontSize: '13px',
                fontWeight: '600',
                color: 'var(--text-secondary)',
                marginBottom: '8px',
              }}
            >
              Element Information
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: '1.6' }}>
              <div>
                <strong>Tag:</strong> {step.target}
              </div>
              {step.innerHTML && (
                <div>
                  <strong>Content:</strong> {step.innerHTML.substring(0, 100)}
                  {step.innerHTML.length > 100 ? '...' : ''}
                </div>
              )}
              {step.confidence !== undefined && (
                <div>
                  <strong>Confidence:</strong> {step.confidence}%
                </div>
              )}
            </div>
          </div>

          {/* Keyboard Shortcuts Hint */}
          <div
            style={{
              fontSize: '12px',
              color: 'var(--text-secondary)',
              fontStyle: 'italic',
              textAlign: 'center',
            }}
          >
            Press <kbd>Esc</kbd> to cancel • <kbd>Ctrl+Enter</kbd> to save
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '12px',
            padding: '16px 24px',
            borderTop: '1px solid var(--border-color)',
          }}
        >
          <button onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button onClick={handleSave} className="btn btn-primary">
            {Icons.check} Save Changes
          </button>
        </div>
      </div>

      <style>{`
        .spinner {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        kbd {
          padding: 2px 6px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-color);
          border-radius: 4px;
          font-family: monospace;
          font-size: 11px;
        }
      `}</style>
    </div>
  );
};

export default EditStepModal;


