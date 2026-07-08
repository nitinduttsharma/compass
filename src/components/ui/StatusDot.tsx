// src/components/ui/StatusDot.tsx
// Status indicator with traffic light colors - REFACTORED with vibrant mode

import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { statusColors } from '../../constants/colors';
import { getVibrantColor, getVibrantGlow } from '../../utils/d3-helpers';

interface StatusDotProps {
  status: 'high' | 'medium' | 'low' | 'critical';
  size?: 'sm' | 'md' | 'lg';
  withLabel?: boolean;
  className?: string;
}

const StatusDot: React.FC<StatusDotProps> = ({ 
  status, 
  size = 'md', 
  withLabel = false,
  className = ''
}) => {
  const { isVibrantMode } = useTheme();

  // Map status to colors using constants
  const colorMap = {
    high: statusColors.success,      // green-500 (75%+)
    medium: statusColors.warning,    // yellow-500 (50-75%)
    low: statusColors.error,         // red-500 (<50%)
    critical: statusColors.critical  // red-600
  };

  const labelMap = {
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    critical: 'Critical'
  };

  const sizeMap = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4'
  };

  const baseColor = colorMap[status];
  const vibrantColor = getVibrantColor(baseColor, isVibrantMode);
  const glowEffect = getVibrantGlow(vibrantColor, isVibrantMode);

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span
        className={`${sizeMap[size]} rounded-full transition-all duration-300`}
        style={{
          backgroundColor: vibrantColor,
          filter: glowEffect,
          boxShadow: isVibrantMode ? `0 0 8px ${vibrantColor}60` : undefined
        }}
        title={labelMap[status]}
      />
      {withLabel && (
        <span className="text-xs font-medium" style={{ color: vibrantColor }}>
          {labelMap[status]}
        </span>
      )}
    </div>
  );
};

export default StatusDot;
