// src/components/canvas/ResizeHandle.tsx
// COMPLETE with universal vibrant mode support

import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { categoryColors } from '../../constants/colors';
import { getVibrantColor } from '../../utils/d3-helpers';
import { ResizeHandle as HandleType } from '../../hooks/useResize';

interface ResizeHandleProps {
  type: HandleType;
  onMouseDown: (e: React.MouseEvent) => void;
  isActive?: boolean;
}

const CURSOR_MAP: Record<HandleType, string> = {
  n: 'ns-resize',
  ne: 'nesw-resize',
  e: 'ew-resize',
  se: 'nwse-resize',
  s: 'ns-resize',
  sw: 'nesw-resize',
  w: 'ew-resize',
  nw: 'nwse-resize'
};

const POSITION_STYLES: Record<HandleType, React.CSSProperties> = {
  n: { top: -4, left: '50%', transform: 'translateX(-50%)', width: '100%', height: 8 },
  ne: { top: -4, right: -4, width: 12, height: 12 },
  e: { top: '50%', right: -4, transform: 'translateY(-50%)', width: 8, height: '100%' },
  se: { bottom: -4, right: -4, width: 12, height: 12 },
  s: { bottom: -4, left: '50%', transform: 'translateX(-50%)', width: '100%', height: 8 },
  sw: { bottom: -4, left: -4, width: 12, height: 12 },
  w: { top: '50%', left: -4, transform: 'translateY(-50%)', width: 8, height: '100%' },
  nw: { top: -4, left: -4, width: 12, height: 12 }
};

const isCorner = (type: HandleType): boolean => {
  return ['ne', 'se', 'sw', 'nw'].includes(type);
};

export const ResizeHandle: React.FC<ResizeHandleProps> = ({
  type,
  onMouseDown,
  isActive = false
}) => {
  const { isDark, isVibrantMode } = useTheme();
  const corner = isCorner(type);

  // Vibrant colors
  const vibrantBlue = getVibrantColor(categoryColors.technical, isVibrantMode);

  return (
    <div
      className={`
        absolute z-10
        ${corner ? 'rounded-full' : ''}
        transition-all duration-200
      `}
      style={{
        ...POSITION_STYLES[type],
        cursor: CURSOR_MAP[type],
        backgroundColor: isActive
          ? vibrantBlue
          : 'transparent',
        boxShadow: isActive && isVibrantMode ? `0 0 10px ${vibrantBlue}80` : undefined
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
        onMouseDown(e);
      }}
      title={`Resize ${type.toUpperCase()}`}
    >
      {/* Visual indicator for corners */}
      {corner && (
        <div
          className={`
            w-full h-full rounded-full
          `}
          style={{
            borderWidth: '2px',
            borderStyle: 'solid',
            borderColor: isActive
              ? vibrantBlue
              : isDark ? '#4b5563' : '#6b7280',
            backgroundColor: isActive
              ? '#ffffff'
              : isDark ? '#1f2937' : '#ffffff'
          }}
        />
      )}
    </div>
  );
};
