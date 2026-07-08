// src/components/canvas/FloatingDock.tsx
// COMPLETE with universal vibrant mode support

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCanvas } from '../../context/CanvasContext';
import { useTheme } from '../../context/ThemeContext';
import { categoryColors } from '../../constants/colors';
import { getVibrantColor, getVibrantOpacity } from '../../utils/d3-helpers';
import { DockItem } from './DockItem';

interface FloatingDockProps {
  position?: 'bottom' | 'left' | 'right';
  autoHide?: boolean;
}

export const FloatingDock: React.FC<FloatingDockProps> = ({
  position = 'bottom',
  autoHide = true
}) => {
  const { isCanvasMode, panels } = useCanvas();
  const { isDark, isVibrantMode } = useTheme();
  const [isHovered, setIsHovered] = useState(false);
  const [shouldShow, setShouldShow] = useState(true);

  const minimizedPanels = Array.from(panels.entries())
    .filter(([_, state]) => state.isMinimized)
    .map(([panelId, state]) => ({ 
      panelId, 
      position: state.position,
      size: state.size,
      zIndex: state.zIndex,
      isMinimized: state.isMinimized,
      isVisible: state.isVisible
    }));

  useEffect(() => {
    if (!autoHide) {
      setShouldShow(true);
      return;
    }

    let hideTimer: ReturnType<typeof setTimeout>;

    if (!isHovered && minimizedPanels.length > 0) {
      hideTimer = setTimeout(() => {
        setShouldShow(false);
      }, 3000);
    } else {
      setShouldShow(true);
    }

    return () => clearTimeout(hideTimer);
  }, [isHovered, minimizedPanels.length, autoHide]);

  useEffect(() => {
    if (!autoHide || !isCanvasMode) return;

    const handleMouseMove = (e: MouseEvent) => {
      const distanceFromBottom = window.innerHeight - e.clientY;
      if (distanceFromBottom < 100) {
        setShouldShow(true);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [autoHide, isCanvasMode]);

  if (!isCanvasMode || minimizedPanels.length === 0) {
    return null;
  }

  const dockVariants = {
    hidden: {
      y: 100,
      opacity: 0,
      scale: 0.8
    },
    visible: {
      y: 0,
      opacity: 1,
      scale: 1,
      transition: {
        type: 'spring' as const,
        stiffness: 300,
        damping: 30
      }
    }
  };

  // Vibrant colors
  const vibrantBlue = getVibrantColor(categoryColors.technical, isVibrantMode);

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-[9998]"
          variants={dockVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div 
            className="
              rounded-2xl
              px-4 py-3
              shadow-2xl
              flex items-center gap-2
              transition-all duration-300
            "
            style={{
              backgroundColor: isDark 
                ? `${vibrantBlue}${Math.round(getVibrantOpacity(isVibrantMode, 0.9) * 255).toString(16).padStart(2, '0')}`
                : `${vibrantBlue}${Math.round(getVibrantOpacity(isVibrantMode, 0.9) * 255).toString(16).padStart(2, '0')}`,
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: `${vibrantBlue}50`,
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              boxShadow: isVibrantMode ? `0 0 30px ${vibrantBlue}60` : undefined
            }}
          >
            {minimizedPanels.map((panel, index) => (
              <DockItem
                key={panel.panelId}
                panelId={panel.panelId}
                title={getPanelTitle(panel.panelId)}
                icon={getPanelIcon(panel.panelId)}
                index={index}
              />
            ))}
          </div>

          {/* Hover indicator with Vibrant */}
          {isHovered && (
            <motion.div
              className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-16 h-1 rounded-full"
              style={{ backgroundColor: vibrantBlue }}
              layoutId="dock-indicator"
            />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

function getPanelTitle(panelId: string): string {
  const titles: Record<string, string> = {
    'dashboard-panel': 'Command Center',
    'execution-panel': 'Execution & Delivery',
    'ai-panel': 'AI Tools',
    'system-panel': 'System Settings'
  };
  return titles[panelId] || panelId;
}

function getPanelIcon(panelId: string): string {
  const icons: Record<string, string> = {
    'dashboard-panel': '📊',
    'execution-panel': '🚀',
    'ai-panel': '🤖',
    'system-panel': '⚙️'
  };
  return icons[panelId] || '📄';
}

export default FloatingDock;
