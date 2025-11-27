import React from 'react';

interface TooltipProps {
  content: string;
  shortcut?: string;
  children: React.ReactNode;
}

const Tooltip: React.FC<TooltipProps> = ({ content, shortcut, children }) => {
  return (
    <div className="tooltip-container">
      {children}
      <div className="tooltip">
        <span>{content}</span>
        {shortcut && (
          <span style={{ 
            marginLeft: '8px',
            padding: '2px 6px',
            backgroundColor: 'rgba(255, 255, 255, 0.15)',
            borderRadius: '4px',
            fontSize: '11px',
            fontFamily: "'SF Mono', 'Monaco', 'Consolas', monospace",
          }}>
            {shortcut}
          </span>
        )}
      </div>
    </div>
  );
};

export default Tooltip;
