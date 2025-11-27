import React from 'react';
import Tooltip from './Tooltip';

interface ButtonProps {
  children?: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'purple';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  tooltip?: string;
  shortcut?: string;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  style?: React.CSSProperties;
  className?: string;
}

const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  tooltip,
  shortcut,
  onClick,
  type = 'button',
  style,
  className = '',
}) => {
  const sizeStyles: Record<string, React.CSSProperties> = {
    sm: { padding: '8px 14px', fontSize: '13px' },
    md: { padding: '10px 18px', fontSize: '14px' },
    lg: { padding: '14px 24px', fontSize: '15px' },
  };

  const button = (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`btn btn-${variant} ${className}`}
      style={{
        ...sizeStyles[size],
        ...style,
      }}
    >
      {loading ? (
        <span className="spinner" />
      ) : (
        <>
          {icon && <span style={{ display: 'flex' }}>{icon}</span>}
          {children}
        </>
      )}
    </button>
  );

  if (tooltip) {
    return (
      <Tooltip content={tooltip} shortcut={shortcut}>
        {button}
      </Tooltip>
    );
  }

  return button;
};

export default Button;
