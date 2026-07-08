// src/components/canvas/DockItem.tsx
// COMPLETE with universal vibrant mode support

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCanvas } from '../../context/CanvasContext';
import { useTheme } from '../../context/ThemeContext';
import { categoryColors, borderColors } from '../../constants/colors';
import { getVibrantColor, getVibrantOpacity } from '../../utils/d3-helpers';

interface DockItemProps {
  panelId: string;
  title: string;
  icon: string;
  index: number;
}

export const DockItem: React.FC<DockItemProps> = ({
  panelId,
  title,
  icon,
  index
}) => {
  const { restorePanel } = useCanvas();
  const { isDark, isVibrantMode } = useTheme();
  const [showPreview, setShowPreview] = useState(false);

  const handleClick = () => {
    restorePanel(panelId);
  };

  const itemVariants = {
    initial: { scale: 0, opacity: 0 },
    animate: {
      scale: 1,
      opacity: 1,
      transition: {
        type: 'spring' as const,
        stiffness: 300,
        damping: 25,
        delay: index * 0.05
      }
    },
    exit: {
      scale: 0,
      opacity: 0,
      transition: {
        duration: 0.2
      }
    },
    hover: {
      scale: 1.2,
      y: -8,
      transition: {
        type: 'spring' as const,
        stiffness: 400,
        damping: 20
      }
    },
    tap: {
      scale: 0.95
    }
  };

  // Vibrant colors
  const vibrantBlue = getVibrantColor(categoryColors.technical, isVibrantMode);

  return (
    <>
      <motion.button
        className="
          relative
          w-14 h-14
          rounded-xl
          flex items-center justify-center
          cursor-pointer
          transition-all duration-300
        "
        style={{
          backgroundColor: isDark ? '#1f2937' : '#374151',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: isDark ? '#4b5563' : '#6b7280',
          boxShadow: isVibrantMode ? `0 0 15px ${vibrantBlue}40` : undefined
        }}
        variants={itemVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        whileHover="hover"
        whileTap="tap"
        onClick={handleClick}
        onMouseEnter={() => setShowPreview(true)}
        onMouseLeave={() => setShowPreview(false)}
        title={title}
      >
        {/* Icon */}
        <span className="text-2xl">{icon}</span>

        {/* Active indicator dot with Vibrant */}
        <div 
          className="
            absolute -top-1 -right-1
            w-3 h-3
            rounded-full
            border-2
          "
          style={{
            backgroundColor: vibrantBlue,
            borderColor: isDark ? '#111827' : '#1f2937',
            boxShadow: isVibrantMode ? `0 0 8px ${vibrantBlue}80` : undefined
          }}
        />
      </motion.button>

      {/* Preview tooltip with Vibrant */}
      <AnimatePresence>
        {showPreview && (
          <motion.div
            className="
              absolute bottom-full mb-3 left-1/2 -translate-x-1/2
              text-white
              px-4 py-2
              rounded-lg
              shadow-xl
              whitespace-nowrap
              pointer-events-none
              transition-all duration-300
            "
            style={{
              backgroundColor: isDark ? '#1f2937' : '#1e293b',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: isDark ? '#374151' : '#475569',
              boxShadow: isVibrantMode ? `0 0 20px ${vibrantBlue}40` : undefined
            }}
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            transition={{ duration: 0.15 }}
          >
            <div className="text-sm font-medium">{title}</div>
            <div className={`text-xs mt-1`} style={{ color: '#9ca3af' }}>
              Click to restore
            </div>

            {/* Arrow pointing down */}
            <div 
              className="
                absolute top-full left-1/2 -translate-x-1/2 -mt-px
                w-0 h-0
                border-l-4 border-r-4 border-t-4
                border-l-transparent border-r-transparent
              "
              style={{
                borderTopColor: isDark ? '#1f2937' : '#1e293b'
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
