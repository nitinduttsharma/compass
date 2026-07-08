// src/components/split-view/SplitHandle.tsx
// COMPLETE with universal vibrant mode support

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GripVertical, GripHorizontal } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { categoryColors } from '../../constants/colors';
import { getVibrantColor, getVibrantOpacity } from '../../utils/d3-helpers';

interface SplitHandleProps {
  direction: 'horizontal' | 'vertical';
  position: number;
  onPositionChange: (position: number) => void;
}

export function SplitHandle({ 
  direction, 
  position, 
  onPositionChange,
}: SplitHandleProps) {
  const { isDark, isVibrantMode } = useTheme();
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !containerRef.current) return;

    const container = containerRef.current.parentElement;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    
    if (direction === 'horizontal') {
      const newPosition = ((e.clientX - rect.left) / rect.width) * 100;
      onPositionChange(newPosition);
    } else {
      const newPosition = ((e.clientY - rect.top) / rect.height) * 100;
      onPositionChange(newPosition);
    }
  }, [isDragging, direction, onPositionChange]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = direction === 'horizontal' ? 'col-resize' : 'row-resize';
      document.body.style.userSelect = 'none';

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp, direction]);

  const isHorizontal = direction === 'horizontal';
  const GripIcon = isHorizontal ? GripVertical : GripHorizontal;

  // Vibrant colors
  const vibrantBlue = getVibrantColor(categoryColors.technical, isVibrantMode);

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      className={`flex items-center justify-center group transition-all ${
        isHorizontal 
          ? 'w-2 cursor-col-resize hover:w-3' 
          : 'h-2 cursor-row-resize hover:h-3'
      }`}
      style={{
        zIndex: 10,
        backgroundColor: isDragging
          ? vibrantBlue
          : isDark ? '#33415580' : '#cbd5e180',
        boxShadow: isDragging && isVibrantMode ? `0 0 15px ${vibrantBlue}80` : undefined
      }}
    >
      <div 
        className={`transition-colors`}
        style={{
          color: isDragging || isVibrantMode
            ? '#ffffff'
            : isDark ? '#9ca3af' : '#6b7280'
        }}
      >
        <GripIcon className={isHorizontal ? 'w-3 h-3' : 'w-3 h-3 rotate-90'} />
      </div>
    </div>
  );
}
