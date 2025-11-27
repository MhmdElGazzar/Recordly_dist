import React, { useState } from 'react';
import type { Step } from '../../shared/types';

interface StepCardProps {
  step: Step;
  index: number;
  onEdit: (step: Step) => void;
  onDelete: (stepId: string) => void;
}

const Icons = {
  click: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>,
  input: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="14" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  assert: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
  edit: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  delete: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  save: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>,
  x: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  network: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
  chevronDown: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>,
  chevronUp: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="18 15 12 9 6 15"/></svg>,
};

const StepCard: React.FC<StepCardProps> = ({
  step,
  index,
  onEdit,
  onDelete,
}) => {
  const [showNetwork, setShowNetwork] = useState(false);

  const getStepIcon = () => {
    if (step.type === 'assertion') return Icons.assert;
    if (step.type === 'input' || step.type === 'change') return Icons.input;
    return Icons.click;
  };

  const getBadgeClass = () => {
    if (step.type === 'assertion') return 'badge-assertion';
    if (step.type === 'input' || step.type === 'change') return 'badge-input';
    return 'badge-click';
  };

  const getConfidenceColor = () => {
    const score = step.confidence || 0;
    if (score >= 0.8) return 'var(--color-success)';
    if (score >= 0.5) return 'var(--color-warning)';
    return 'var(--color-danger)';
  };

  const networkCount = step.relatedNetworkRequests?.length || 0;

  return (
    <div className="step-card slide-up">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', flex: 1, minWidth: 0 }}>
          {/* Step Number */}
          <div style={{ 
            width: '32px', 
            height: '32px', 
            borderRadius: '10px',
            background: 'var(--gradient-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: '13px',
            fontWeight: '700',
            flexShrink: 0,
            boxShadow: '0 2px 8px rgba(99, 102, 241, 0.3)',
          }}>
            {index + 1}
          </div>
          
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Badges Row */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
              <span className={`badge ${getBadgeClass()}`}>
                {getStepIcon()}
                <span style={{ marginLeft: '4px' }}>{step.type.toUpperCase()}</span>
              </span>
              
              {step.confidence !== undefined && step.confidence > 0 && (
                <span 
                  className="badge"
                  style={{ 
                    backgroundColor: `${getConfidenceColor()}15`,
                    color: getConfidenceColor(),
                    borderLeft: `3px solid ${getConfidenceColor()}`,
                  }}
                >
                  {Math.round(step.confidence*100 )}%
                </span>
              )}
            </div>
            
            {/* Selector */}
            <code className="code-block" style={{ fontSize: '12px' }}>
              {step.selector}
            </code>
            
            {/* Value */}
            {step.value && (
              <div style={{ 
                marginTop: '10px',
                padding: '8px 12px',
                backgroundColor: 'var(--bg-tertiary)',
                borderRadius: '8px',
                fontSize: '13px',
                color: 'var(--text-secondary)',
              }}>
                <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>Value:</span> {step.value}
              </div>
            )}
            
            {/* Network Requests */}
            {networkCount > 0 && (
              <div style={{ marginTop: '10px' }}>
                <button
                  onClick={() => setShowNetwork(!showNetwork)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: 'var(--color-primary)',
                    backgroundColor: 'var(--color-primary-light)',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {Icons.network}
                  <span>Network Requests ({networkCount})</span>
                  {showNetwork ? Icons.chevronUp : Icons.chevronDown}
                </button>
                
                {showNetwork && (
                  <div style={{ 
                    marginTop: '8px',
                    padding: '10px',
                    backgroundColor: 'var(--bg-tertiary)',
                    borderRadius: '8px',
                    maxHeight: '200px',
                    overflowY: 'auto',
                  }}>
                    {step.relatedNetworkRequests?.map((req, i) => (
                      <div
                        key={i}
                        style={{
                          padding: '8px',
                          backgroundColor: 'var(--bg-secondary)',
                          borderRadius: '6px',
                          marginBottom: i < networkCount - 1 ? '6px' : 0,
                          fontSize: '11px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                          <span style={{
                            padding: '2px 6px',
                            backgroundColor: req.method === 'GET' ? 'var(--color-success-light)' : 'var(--color-primary-light)',
                            color: req.method === 'GET' ? 'var(--color-success)' : 'var(--color-primary)',
                            borderRadius: '4px',
                            fontWeight: '700',
                            fontSize: '10px',
                          }}>
                            {req.method}
                          </span>
                          {req.responseStatus && (
                            <span style={{
                              padding: '2px 6px',
                              backgroundColor: req.responseStatus < 400 ? 'var(--color-success-light)' : 'var(--color-danger-light)',
                              color: req.responseStatus < 400 ? 'var(--color-success)' : 'var(--color-danger)',
                              borderRadius: '4px',
                              fontWeight: '600',
                              fontSize: '10px',
                            }}>
                              {req.responseStatus}
                            </span>
                          )}
                        </div>
                        <code style={{ 
                          display: 'block',
                          fontSize: '10px',
                          color: 'var(--text-secondary)',
                          wordBreak: 'break-all',
                        }}>
                          {req.url}
                        </code>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        
        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
          <button
            onClick={() => onEdit(step)}
            className="btn btn-secondary btn-icon"
            style={{ width: '34px', height: '34px' }}
            title="Edit step"
          >
            {Icons.edit}
          </button>
          <button
            onClick={() => onDelete(step.id)}
            className="btn btn-secondary btn-icon"
            style={{ 
              width: '34px', 
              height: '34px',
              color: 'var(--color-danger)',
            }}
            title="Delete step"
          >
            {Icons.delete}
          </button>
        </div>
      </div>
    </div>
  );
};

export default StepCard;
