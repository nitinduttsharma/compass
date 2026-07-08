// src/components/canvas/SnapIndicator.tsx
// COMPLETE with universal vibrant mode support

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { statusColors, categoryColors } from '../../constants/colors';
import { getVibrantColor } from '../../utils/d3-helpers';
import { SnapLine } from '../../hooks/useSnap';

interface SnapIndicatorProps {
  snapLines: SnapLine[];
}

export const SnapIndicator: React.FC<SnapIndicatorProps> = ({ snapLines }) => {
  const { isVibrantMode } = useTheme();

  // Vibrant colors for snap lines
  const vibrantRed = getVibrantColor(statusColors.error, isVibrantMode);
  const vibrantBlue = getVibrantColor(categoryColors.technical, isVibrantMode);

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999]">
      <AnimatePresence>
        {snapLines.map((line, index) => {
          const lineColor = line.color === 'red' ? vibrantRed : vibrantBlue;
          
          return (
            <motion.div
              key={`${line.type}-${line.position}-${index}`}
              className={`absolute`}
              style={{
                backgroundColor: lineColor,
                boxShadow: isVibrantMode ? `0 0 10px ${lineColor}80` : undefined,
                ...(line.type === 'vertical'
                  ? {
                      left: line.position,
                      top: line.start,
                      width: 2,
                      height: line.end - line.start
                    }
                  : {
                      top: line.position,
                      left: line.start,
                      height: 2,
                      width: line.end - line.start
                    })
              }}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 0.8, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.15 }}
            />
          );
        })}
      </AnimatePresence>
    </div>
  );
};
