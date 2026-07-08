// src/components/canvas/KeyboardShortcuts.tsx
// COMPLETE with universal vibrant mode support

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Keyboard, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { categoryColors, borderColors } from '../../constants/colors';
import { getVibrantColor, getVibrantOpacity } from '../../utils/d3-helpers';

interface KeyboardShortcutsProps {
  isDark: boolean;
}

const SHORTCUTS = [
  {
    category: 'Canvas Mode',
    shortcuts: [
      { key: 'C', description: 'Toggle canvas mode on/off' },
      { key: 'Shift+G', description: 'Open canvas settings' },
      { key: 'Esc', description: 'Exit canvas mode' },
      { key: '⌘R', description: 'Reset all panels to default positions' },
    ]
  },
  {
    category: 'Panel Operations',
    shortcuts: [
      { key: 'Click header', description: 'Drag panel' },
      { key: 'Click corner/edge', description: 'Resize panel' },
      { key: 'Click minimize', description: 'Minimize to dock' },
      { key: 'Click panel', description: 'Bring to front' },
    ]
  },
  {
    category: 'Workspaces',
    shortcuts: [
      { key: '⌘1-6', description: 'Switch to workspace 1-6' },
      { key: '⌘Shift+W', description: 'Open workspace switcher' },
      { key: '⌘6', description: 'Canvas workspace (floating panels)' },
    ]
  },
  {
    category: 'Other',
    shortcuts: [
      { key: '⌘K', description: 'Command palette' },
      { key: '⌘Shift+S', description: 'Toggle split view' },
      { key: '?', description: 'Show this help' },
    ]
  }
];

export const KeyboardShortcuts: React.FC<KeyboardShortcutsProps> = ({ isDark }) => {
  const { isVibrantMode } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '?' &&
        !e.metaKey &&
        !e.ctrlKey &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }

      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Vibrant colors
  const vibrantBlue = getVibrantColor(categoryColors.technical, isVibrantMode);
  const vibrantPurple = getVibrantColor(categoryColors.leadership, isVibrantMode);

  return (
    <>
      {/* Help Button with Vibrant */}
      <motion.button
        onClick={() => setIsOpen(true)}
        className={`
          fixed bottom-6 right-6 z-[9997]
          w-12 h-12 rounded-full
          shadow-lg
          flex items-center justify-center
          transition-all duration-300
        `}
        style={{
          backgroundColor: isDark 
            ? `${vibrantBlue}${Math.round(getVibrantOpacity(isVibrantMode, 0.2) * 255).toString(16).padStart(2, '0')}`
            : `${vibrantBlue}${Math.round(getVibrantOpacity(isVibrantMode, 0.15) * 255).toString(16).padStart(2, '0')}`,
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: isDark ? borderColors.dark.default : borderColors.light.default,
          boxShadow: isVibrantMode ? `0 0 20px ${vibrantBlue}60` : undefined
        }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        title="Keyboard Shortcuts (?)"
      >
        <Keyboard 
          size={20} 
          style={{ color: vibrantBlue }}
        />
      </motion.button>

      {/* Shortcuts Panel with Vibrant */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              className={`
                w-full max-w-3xl rounded-2xl p-8
                shadow-2xl max-h-[80vh] overflow-auto
                transition-all duration-300
              `}
              style={{
                backgroundColor: isDark ? '#1e293b' : '#ffffff',
                borderWidth: '2px',
                borderStyle: 'solid',
                borderColor: isDark ? '#475569' : '#cbd5e1',
                boxShadow: isVibrantMode ? `0 0 40px ${vibrantPurple}30` : undefined
              }}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Keyboard Shortcuts
                  </h2>
                  <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Master Compass with your keyboard
                  </p>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}
                >
                  <X size={20} className={isDark ? 'text-slate-400' : 'text-slate-600'} />
                </button>
              </div>

              {/* Shortcuts Grid */}
              <div className="grid md:grid-cols-2 gap-6">
                {SHORTCUTS.map((section, idx) => (
                  <div key={idx}>
                    <h3 
                      className={`font-semibold mb-3`}
                      style={{ color: vibrantBlue }}
                    >
                      {section.category}
                    </h3>
                    <div className="space-y-2">
                      {section.shortcuts.map((shortcut, i) => (
                        <div
                          key={i}
                          className={`
                            flex items-center justify-between p-3 rounded-lg
                          `}
                          style={{
                            backgroundColor: isDark ? '#33415580' : '#f8fafc'
                          }}
                        >
                          <span className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            {shortcut.description}
                          </span>
                          <kbd 
                            className={`
                              px-3 py-1 rounded font-mono text-xs font-semibold
                            `}
                            style={{
                              backgroundColor: isDark ? '#1e293b' : '#ffffff',
                              color: isDark ? '#cbd5e1' : '#475569',
                              borderWidth: '1px',
                              borderStyle: 'solid',
                              borderColor: isDark ? '#475569' : '#cbd5e1'
                            }}
                          >
                            {shortcut.key}
                          </kbd>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Pro Tip with Vibrant */}
              <div 
                className={`
                  mt-6 p-4 rounded-lg
                `}
                style={{
                  backgroundColor: `${vibrantBlue}${Math.round(getVibrantOpacity(isVibrantMode, 0.2) * 255).toString(16).padStart(2, '0')}`,
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: `${vibrantBlue}50`
                }}
              >
                <div 
                  className={`text-sm`}
                  style={{ color: vibrantBlue }}
                >
                  <strong>Pro Tip:</strong> Canvas mode is perfect for multi-tasking! 
                  Arrange panels spatially, resize to focus on what matters, and save your layout to workspaces.
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
