// src/components/ui/UnifiedCard.tsx
// Corporate-grade card primitive — clean, no glass-morphism on default

import React from 'react';
import { useTheme } from '../../context/ThemeContext';

interface UnifiedCardProps {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outline' | 'flat';
  onClick?: () => void;
  className?: string;
  hover?: boolean;
  style?: React.CSSProperties;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const UnifiedCard: React.FC<UnifiedCardProps> = ({
  children,
  variant = 'default',
  onClick,
  className = '',
  hover = true,
  style,
  padding = 'md',
}) => {
  const { isDark } = useTheme();

  const paddingClasses = {
    none: 'p-0',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6',
  };

  const baseClasses = `rounded-2xl transition-all duration-200 ${paddingClasses[padding]}`;

  const variantClasses: Record<string, string> = {
    default: isDark
      ? 'bg-[#1a1f2e] border border-[#2e3548] shadow-sm'
      : 'bg-white border border-[#e2e8f0] shadow-sm',
    elevated: isDark
      ? 'bg-[#242938] border border-[#3a4158] shadow-[0_8px_24px_rgba(0,0,0,0.4)]'
      : 'bg-white border border-[#c8d3e0] shadow-[0_8px_24px_rgba(0,0,0,0.1)]',
    outline: isDark
      ? 'bg-transparent border border-[#2e3548]'
      : 'bg-transparent border border-[#e2e8f0]',
    flat: isDark
      ? 'bg-[#242938] border-0 shadow-none rounded-xl'
      : 'bg-[#f1f4f9] border-0 shadow-none rounded-xl',
  };

  const hoverClasses =
    hover && onClick
      ? 'cursor-pointer hover:shadow-md hover:-translate-y-px active:translate-y-0'
      : '';

  const combinedClasses = `${baseClasses} ${variantClasses[variant]} ${hoverClasses} ${className}`;

  return (
    <div className={combinedClasses} onClick={onClick} style={style}>
      {children}
    </div>
  );
};

export default UnifiedCard;
