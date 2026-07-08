// src/components/ui/Button.tsx
// Corporate-grade button — accent-aware, density-optimised

import React from 'react';
import { useTheme } from '../../context/ThemeContext';

interface ButtonProps {
  variant: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

const Button: React.FC<ButtonProps> = ({
  variant,
  size = 'md',
  children,
  onClick,
  disabled = false,
  loading = false,
  className = '',
  icon,
  fullWidth = false,
}) => {
  const { isDark, colorScheme } = useTheme();

  const isDisabled = disabled || loading;

  const baseClasses =
    'font-semibold transition-all duration-150 flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2';

  const variantClasses: Record<string, string> = {
    primary: `text-white shadow-sm hover:shadow-md active:shadow-none`,
    secondary: isDark
      ? 'bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600 hover:border-slate-500'
      : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 hover:border-slate-400',
    ghost: isDark
      ? 'bg-slate-800/50 hover:bg-slate-700/70 text-slate-400 hover:text-slate-200 border border-slate-700/50'
      : 'bg-slate-100/70 hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200/80',
    danger:
      'bg-red-600 hover:bg-red-700 active:bg-red-800 text-white shadow-sm hover:shadow-md',
  };

  const sizeClasses: Record<string, string> = {
    sm: 'px-3 py-1.5 rounded-lg text-xs',
    md: 'px-4 py-2 rounded-xl text-sm',
    lg: 'px-6 py-2.5 rounded-xl text-base',
  };

  const disabledClasses = isDisabled
    ? 'opacity-50 cursor-not-allowed pointer-events-none'
    : 'cursor-pointer active:scale-[0.98]';

  const widthClass = fullWidth ? 'w-full' : '';

  const primaryStyle =
    variant === 'primary'
      ? {
          backgroundColor: colorScheme.accentHex,
          '--tw-ring-color': colorScheme.accentHex,
        } as React.CSSProperties
      : undefined;

  const combinedClasses = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${disabledClasses} ${widthClass} ${className}`;

  return (
    <button
      className={combinedClasses}
      style={primaryStyle}
      onClick={isDisabled ? undefined : onClick}
      disabled={isDisabled}
    >
      {loading ? (
        <span
          className="ring-spinner"
          style={{ width: '0.875rem', height: '0.875rem', borderWidth: '2px' }}
        />
      ) : (
        icon && <span className="flex-shrink-0">{icon}</span>
      )}
      {children}
    </button>
  );
};

export default Button;
