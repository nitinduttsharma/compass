// src/components/canvas/FloatingPanel.tsx
// COMPLETE with universal vibrant mode support

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCanvas } from '../../context/CanvasContext';
import { useTheme } from '../../context/ThemeContext';
import { Minimize2, X } from 'lucide-react';
import { useResize, ResizeHandle as HandleType } from '../../hooks/useResize';
import { useSnap } from '../../hooks/useSnap';
import { categoryColors, borderColors, statusColors } from '../../constants/colors';
import { getVibrantColor, getVibrantOpacity } from '../../utils/d3-helpers';
import { ResizeHandle } from './ResizeHandle';
import { SnapIndicator } from './SnapIndicator';

interface FloatingPanelProps {
  id: string;
  title: string;
  children: React.ReactNode;
  defaultPosition?: { x: number; y: number };
  defaultSize?: { width: number; height: number };
  minSize?: { width: number; height: number };
  maxSize?: { width: number; height: number };
  resizable?: boolean;
  minimizable?: boolean;
  closable?: boolean;
  onClose?: () => void;
}

export const FloatingPanel: React.FC<FloatingPanelProps> = ({
  id,
  title,
  children,
  defaultPosition = { x: 100, y: 100 },
  defaultSize = { width: 600, height: 400 },
  minSize = { width: 300, height: 200 },
  maxSize,
  resizable = true,
  minimizable = true,
  closable = false,
  onClose
}) => {
  const {
    isCanvasMode,
    panels,
    registerPanel,
    updatePanelPosition,
    updatePanelSize,
    minimizePanel,
    bringToFront,
    snapThreshold
  } = useCanvas();

  const { isDark, isVibrantMode } = useTheme();
  const panelRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [isMinimizing, setIsMinimizing] = useState(false);

  const panelState = panels.get(id);
  const position = panelState?.position || defaultPosition;
  const size = panelState?.size || defaultSize;
  const isMinimized = panelState?.isMinimized || false;
  const zIndex = panelState?.zIndex || 1000;

  const otherPanels = Array.from(panels.entries())
    .filter(([panelId]) => panelId !== id)
    .map(([panelId, state]) => ({
      id: panelId,
      position: state.position,
      size: state.size
    }));

  const { applySnap } = useSnap(
    { id, position, size },
    otherPanels,
    { threshold: snapThreshold, enabled: isCanvasMode }
  );

  const resize = useResize({
    position,
    size,
    constraints: {
      minWidth: minSize.width,
      minHeight: minSize.height,
      maxWidth: maxSize?.width,
      maxHeight: maxSize?.height
    },
    onResize: (newPosition, newSize) => {
      const snapped = applySnap(newPosition, newSize);
      updatePanelPosition(id, snapped.position);
      updatePanelSize(id, newSize);
      setSnapLines(snapped.snapLines);
    },
    snapThreshold
  });

  const [snapLines, setSnapLines] = useState<any[]>([]);

  useEffect(() => {
    registerPanel({
      id,
      title,
      component: () => null,
      defaultPosition,
      defaultSize,
      minSize,
      maxSize,
      resizable,
      minimizable
    });
  }, [id]);

  useEffect(() => {
    if (!resize.isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      resize.handleMouseMove(e);
    };

    const handleMouseUp = () => {
      resize.endResize();
      setSnapLines([]);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resize.isResizing, resize]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!dragStart) return;

      const deltaX = e.clientX - dragStart.x;
      const deltaY = e.clientY - dragStart.y;

      const newX = position.x + deltaX;
      const newY = position.y + deltaY;

      const snapped = applySnap({ x: newX, y: newY }, size);
      updatePanelPosition(id, snapped.position);
      setSnapLines(snapped.snapLines);
      setDragStart({ x: e.clientX, y: e.clientY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setDragStart(null);
      setSnapLines([]);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragStart, position, size, id, applySnap, updatePanelPosition]);

  const handleDragStart = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.resize-handle')) return;
    
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    bringToFront(id);
  }, [id, bringToFront]);

  const handleMinimize = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMinimizing(true);
    
    setTimeout(() => {
      minimizePanel(id);
      setIsMinimizing(false);
    }, 400);
  }, [id, minimizePanel]);

  const handleClose = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onClose?.();
  }, [onClose]);

  const handleMouseDown = useCallback(() => {
    if (isCanvasMode) {
      bringToFront(id);
    }
  }, [isCanvasMode, id, bringToFront]);

  if (!isCanvasMode) {
    return <div className="h-full overflow-auto">{children}</div>;
  }

  const dockPosition = {
    x: window.innerWidth / 2 - 40,
    y: window.innerHeight - 80
  };

  const handles: HandleType[] = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];

  // Vibrant colors
  const vibrantBlue = getVibrantColor(categoryColors.technical, isVibrantMode);
  const vibrantRed = getVibrantColor(statusColors.error, isVibrantMode);

  return (
    <>
      <SnapIndicator snapLines={snapLines} />

      <AnimatePresence>
        {!isMinimized && (
          <motion.div
            ref={panelRef}
            className={`
              fixed rounded-lg overflow-hidden
              transition-shadow duration-300
            `}
            style={{
              left: position.x,
              top: position.y,
              width: size.width,
              height: size.height,
              zIndex,
              backgroundColor: isDark ? '#1f2937' : '#ffffff',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: isDark ? '#374151' : '#cbd5e1',
              boxShadow: (isDragging || resize.isResizing) && isVibrantMode
                ? `0 0 30px ${vibrantBlue}60`
                : (isDragging || resize.isResizing)
                  ? '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                  : '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
            }}
            onMouseDown={handleMouseDown}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={isMinimizing ? {
              x: dockPosition.x - position.x,
              y: dockPosition.y - position.y,
              scale: 0.1,
              opacity: 0,
              transition: { duration: 0.4, ease: 'easeInOut' }
            } : {
              opacity: 1,
              scale: 1,
              transition: { duration: 0.2 }
            }}
            exit={{
              scale: 0.1,
              opacity: 0,
              transition: { duration: 0.2 }
            }}
          >
            {/* Panel Header */}
            <div 
              className="
                flex items-center justify-between
                px-4 py-3
                cursor-move select-none
              "
              style={{
                backgroundColor: isDark ? '#111827' : '#f9fafb',
                borderBottomWidth: '1px',
                borderBottomStyle: 'solid',
                borderBottomColor: isDark ? '#374151' : '#e5e7eb'
              }}
              onMouseDown={handleDragStart}
            >
              <h3 
                className="text-sm font-medium"
                style={{ color: isDark ? '#ffffff' : '#111827' }}
              >
                {title}
              </h3>
              
              <div className="flex items-center gap-1">
                {minimizable && (
                  <button
                    onClick={handleMinimize}
                    className={`
                      p-1.5 rounded-md
                      transition-colors
                    `}
                    style={{
                      color: isDark ? '#9ca3af' : '#6b7280'
                    }}
                    title="Minimize to dock"
                    type="button"
                  >
                    <Minimize2 size={14} />
                  </button>
                )}
                
                {closable && (
                  <button
                    onClick={handleClose}
                    className={`
                      p-1.5 rounded-md
                      transition-all duration-300
                    `}
                    style={{
                      color: vibrantRed
                    }}
                    title="Close"
                    type="button"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Panel Content */}
            <div className="h-[calc(100%-52px)] overflow-auto p-4">
              {children}
            </div>

            {/* Resize Handles */}
            {resizable && !isMinimizing && handles.map((handle) => (
              <div key={handle} className="resize-handle">
                <ResizeHandle
                  type={handle}
                  isActive={resize.activeHandle === handle}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    resize.startResize(handle, e.clientX, e.clientY);
                    bringToFront(id);
                  }}
                />
              </div>
            ))}

            {/* Drag/Resize indicator with Vibrant */}
            {(isDragging || resize.isResizing) && (
              <div 
                className="
                  absolute inset-0
                  rounded-lg
                  pointer-events-none
                  animate-pulse
                "
                style={{
                  borderWidth: '2px',
                  borderStyle: 'solid',
                  borderColor: vibrantBlue
                }}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default FloatingPanel;
