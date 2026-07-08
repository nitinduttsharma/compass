// src/components/split-view/SplitView.tsx
// COMPLETE with universal vibrant mode support

import React, { useRef, useEffect } from 'react';
import { SplitHandle } from './SplitHandle';
import { X, Maximize2, Link, Unlink } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { categoryColors, borderColors } from '../../constants/colors';
import { getVibrantColor, getVibrantOpacity } from '../../utils/d3-helpers';

interface SplitViewProps {
  direction: 'horizontal' | 'vertical';
  position: number;
  onPositionChange: (position: number) => void;
  leftContent: React.ReactNode;
  rightContent: React.ReactNode;
  syncScroll?: boolean;
  onToggleSyncScroll?: () => void;
  onClose?: () => void;
}

export function SplitView({
  direction,
  position,
  onPositionChange,
  leftContent,
  rightContent,
  syncScroll = false,
  onToggleSyncScroll,
  onClose,
}: SplitViewProps) {
  const { isDark, isVibrantMode } = useTheme();
  const leftPaneRef = useRef<HTMLDivElement>(null);
  const rightPaneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!syncScroll || !leftPaneRef.current || !rightPaneRef.current) return;

    let isLeftScrolling = false;
    let isRightScrolling = false;

    const handleLeftScroll = () => {
      if (isRightScrolling) return;
      isLeftScrolling = true;
      if (rightPaneRef.current && leftPaneRef.current) {
        rightPaneRef.current.scrollTop = leftPaneRef.current.scrollTop;
      }
      setTimeout(() => { isLeftScrolling = false; }, 50);
    };

    const handleRightScroll = () => {
      if (isLeftScrolling) return;
      isRightScrolling = true;
      if (leftPaneRef.current && rightPaneRef.current) {
        leftPaneRef.current.scrollTop = rightPaneRef.current.scrollTop;
      }
      setTimeout(() => { isRightScrolling = false; }, 50);
    };

    const leftPane = leftPaneRef.current;
    const rightPane = rightPaneRef.current;

    leftPane.addEventListener('scroll', handleLeftScroll);
    rightPane.addEventListener('scroll', handleRightScroll);

    return () => {
      leftPane.removeEventListener('scroll', handleLeftScroll);
      rightPane.removeEventListener('scroll', handleRightScroll);
    };
  }, [syncScroll]);

  const isHorizontal = direction === 'horizontal';

  // Vibrant colors
  const vibrantBlue = getVibrantColor(categoryColors.technical, isVibrantMode);

  return (
    <div className="relative h-full w-full flex flex-col">
      {/* Toolbar with Vibrant */}
      <div 
        className={`flex items-center justify-between px-4 py-2 transition-all duration-300`}
        style={{
          backgroundColor: isDark ? '#1e293b' : '#f1f5f9',
          borderBottomWidth: '1px',
          borderBottomStyle: 'solid',
          borderBottomColor: isDark ? borderColors.dark.default : borderColors.light.default
        }}
      >
        <div className="flex items-center gap-2">
          <div 
            className={`text-xs font-semibold uppercase tracking-wider`}
            style={{ color: isDark ? '#94a3b8' : '#64748b' }}
          >
            Split View: {direction === 'horizontal' ? 'Side by Side' : 'Top & Bottom'}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Sync Scroll Toggle with Vibrant */}
          {onToggleSyncScroll && (
            <button
              onClick={onToggleSyncScroll}
              className={`p-1.5 rounded transition-all duration-300`}
              style={{
                backgroundColor: syncScroll
                  ? `${vibrantBlue}30`
                  : 'transparent',
                color: syncScroll
                  ? vibrantBlue
                  : isDark ? '#94a3b8' : '#64748b',
                boxShadow: syncScroll && isVibrantMode ? `0 0 10px ${vibrantBlue}40` : undefined
              }}
              title={syncScroll ? 'Disable sync scroll' : 'Enable sync scroll'}
            >
              {syncScroll ? <Link className="w-4 h-4" /> : <Unlink className="w-4 h-4" />}
            </button>
          )}

          {/* Maximize/Restore */}
          <button
            className={`p-1.5 rounded transition-colors ${
              isDark 
                ? 'hover:bg-slate-700 text-slate-400' 
                : 'hover:bg-slate-200 text-slate-600'
            }`}
            title="Maximize pane (coming soon)"
          >
            <Maximize2 className="w-4 h-4" />
          </button>

          {/* Close Split */}
          {onClose && (
            <button
              onClick={onClose}
              className={`p-1.5 rounded transition-colors ${
                isDark 
                  ? 'hover:bg-slate-700 text-slate-400' 
                  : 'hover:bg-slate-200 text-slate-600'
              }`}
              title="Close split view (⌘\)"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Split Panes */}
      <div className={`flex-1 flex ${isHorizontal ? 'flex-row' : 'flex-col'} overflow-hidden`}>
        {/* Left/Top Pane */}
        <div
          ref={leftPaneRef}
          className="overflow-auto"
          style={{
            [isHorizontal ? 'width' : 'height']: `${position}%`,
          }}
        >
          {leftContent}
        </div>

        {/* Resize Handle */}
        <SplitHandle
          direction={direction}
          position={position}
          onPositionChange={onPositionChange}
        />

        {/* Right/Bottom Pane */}
        <div
          ref={rightPaneRef}
          className="overflow-auto"
          style={{
            [isHorizontal ? 'width' : 'height']: `${100 - position}%`,
          }}
        >
          {rightContent}
        </div>
      </div>
    </div>
  );
}
