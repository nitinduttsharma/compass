// src/components/canvas/CanvasSettings.tsx
// COMPLETE with universal vibrant mode support

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings, X, RotateCcw } from 'lucide-react';
import { useCanvas } from '../../context/CanvasContext';
import { useTheme } from '../../context/ThemeContext';
import { categoryColors, borderColors, statusColors } from '../../constants/colors';
import { getVibrantColor, getVibrantGlow, getVibrantOpacity } from '../../utils/d3-helpers';

interface CanvasConfig {
  gridSize: number;
  gridDotSize: number;
  gridOpacity: number;
  snapThreshold: number;
  autoHideDock: boolean;
  dockPosition: 'bottom' | 'left' | 'right';
  panelShadowIntensity: 'low' | 'medium' | 'high';
  animationSpeed: 'slow' | 'normal' | 'fast';
}

const DEFAULT_CONFIG: CanvasConfig = {
  gridSize: 20,
  gridDotSize: 2,
  gridOpacity: 0.2,
  snapThreshold: 20,
  autoHideDock: true,
  dockPosition: 'bottom',
  panelShadowIntensity: 'medium',
  animationSpeed: 'normal'
};

export const CanvasSettings: React.FC = () => {
  const { isCanvasMode, resetPanelLayout } = useCanvas();
  const { isDark, isVibrantMode } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState<CanvasConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    const saved = localStorage.getItem('compass-canvas-config');
    if (saved) {
      try {
        setConfig({ ...DEFAULT_CONFIG, ...JSON.parse(saved) });
      } catch (error) {
        console.error('Failed to load canvas config:', error);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('compass-canvas-config', JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('canvas-config-changed', { detail: config }));
  }, [config]);

  const updateConfig = <K extends keyof CanvasConfig>(key: K, value: CanvasConfig[K]) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const resetToDefaults = () => {
    setConfig(DEFAULT_CONFIG);
    resetPanelLayout();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.shiftKey &&
        e.key === 'G' &&
        isCanvasMode &&
        document.activeElement?.tagName !== 'INPUT'
      ) {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCanvasMode]);

  if (!isCanvasMode) return null;

  // Vibrant colors
  const vibrantBlue = getVibrantColor(categoryColors.technical, isVibrantMode);
  const vibrantPurple = getVibrantColor(categoryColors.leadership, isVibrantMode);

  return (
    <>
      {/* Settings Toggle Button with Vibrant */}
      <motion.button
        onClick={() => setIsOpen(true)}
        className={`
          fixed top-20 right-6 z-[9997]
          p-3 rounded-xl
          shadow-lg
          hover:scale-105
          transition-all duration-300
        `}
        style={{
          backgroundColor: isDark 
            ? `${vibrantBlue}${Math.round(getVibrantOpacity(isVibrantMode, 0.2) * 255).toString(16).padStart(2, '0')}`
            : `${vibrantBlue}${Math.round(getVibrantOpacity(isVibrantMode, 0.15) * 255).toString(16).padStart(2, '0')}`,
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: isDark ? borderColors.dark.default : borderColors.light.default,
          boxShadow: isVibrantMode ? `0 0 15px ${vibrantBlue}40` : undefined
        }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        title="Canvas Settings (Shift+G)"
      >
        <Settings 
          size={20} 
          style={{ color: vibrantBlue }}
        />
      </motion.button>

      {/* Settings Panel with Vibrant */}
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
              w-full max-w-2xl rounded-2xl p-8 shadow-2xl transition-all duration-300
            `}
            style={{
              backgroundColor: isDark ? '#1e293b' : '#ffffff',
              borderWidth: '2px',
              borderStyle: 'solid',
              borderColor: isDark ? '#475569' : '#cbd5e1',
              boxShadow: isVibrantMode 
                ? `0 0 40px ${vibrantPurple}30`
                : undefined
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
                  Canvas Settings
                </h2>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Customize your canvas mode experience
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}
              >
                <X size={20} className={isDark ? 'text-slate-400' : 'text-slate-600'} />
              </button>
            </div>

            {/* Settings */}
            <div className="space-y-6">
              {/* Grid Settings */}
              <div>
                <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Grid Background
                </h3>
                
                <div className="space-y-4">
                  {/* Grid Size */}
                  <div>
                    <label className={`flex items-center justify-between text-sm mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      <span>Grid Spacing</span>
                      <span 
                        className="font-mono font-semibold"
                        style={{ color: vibrantBlue }}
                      >
                        {config.gridSize}px
                      </span>
                    </label>
                    <input
                      type="range"
                      min="10"
                      max="50"
                      step="5"
                      value={config.gridSize}
                      onChange={(e) => updateConfig('gridSize', parseInt(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  {/* Dot Size */}
                  <div>
                    <label className={`flex items-center justify-between text-sm mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      <span>Dot Size</span>
                      <span 
                        className="font-mono font-semibold"
                        style={{ color: vibrantBlue }}
                      >
                        {config.gridDotSize}px
                      </span>
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="0.5"
                      value={config.gridDotSize}
                      onChange={(e) => updateConfig('gridDotSize', parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  {/* Opacity */}
                  <div>
                    <label className={`flex items-center justify-between text-sm mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      <span>Grid Opacity</span>
                      <span 
                        className="font-mono font-semibold"
                        style={{ color: vibrantBlue }}
                      >
                        {Math.round(config.gridOpacity * 100)}%
                      </span>
                    </label>
                    <input
                      type="range"
                      min="0.05"
                      max="0.5"
                      step="0.05"
                      value={config.gridOpacity}
                      onChange={(e) => updateConfig('gridOpacity', parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              </div>

              {/* Snap Settings */}
              <div 
                className={`pt-6 border-t`}
                style={{ borderColor: isDark ? borderColors.dark.default : borderColors.light.default }}
              >
                <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Magnetic Snapping
                </h3>
                
                <div>
                  <label className={`flex items-center justify-between text-sm mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    <span>Snap Threshold</span>
                    <span 
                      className="font-mono font-semibold"
                      style={{ color: vibrantBlue }}
                    >
                      {config.snapThreshold}px
                    </span>
                  </label>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    step="5"
                    value={config.snapThreshold}
                    onChange={(e) => updateConfig('snapThreshold', parseInt(e.target.value))}
                    className="w-full"
                  />
                  <p className={`text-xs mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    How close panels need to be before snapping
                  </p>
                </div>
              </div>

              {/* Dock Settings */}
              <div 
                className={`pt-6 border-t`}
                style={{ borderColor: isDark ? borderColors.dark.default : borderColors.light.default }}
              >
                <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Floating Dock
                </h3>
                
                <div className="space-y-4">
                  {/* Auto-hide */}
                  <label className="flex items-center justify-between">
                    <span className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      Auto-hide after 3 seconds
                    </span>
                    <input
                      type="checkbox"
                      checked={config.autoHideDock}
                      onChange={(e) => updateConfig('autoHideDock', e.target.checked)}
                      className="w-4 h-4"
                    />
                  </label>

                  {/* Position */}
                  <div>
                    <label className={`block text-sm mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      Dock Position
                    </label>
                    <div className="flex gap-2">
                      {(['bottom', 'left', 'right'] as const).map((pos) => {
                        const isSelected = config.dockPosition === pos;
                        
                        return (
                          <button
                            key={pos}
                            onClick={() => updateConfig('dockPosition', pos)}
                            className={`
                              flex-1 px-4 py-2 rounded-lg capitalize text-sm font-medium transition-all duration-300
                            `}
                            style={{
                              backgroundColor: isSelected
                                ? vibrantBlue
                                : isDark ? '#334155' : '#f1f5f9',
                              color: isSelected ? '#ffffff' : isDark ? '#cbd5e1' : '#475569',
                              boxShadow: isSelected && isVibrantMode ? `0 0 12px ${vibrantBlue}60` : undefined
                            }}
                          >
                            {pos}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Visual Settings */}
              <div 
                className={`pt-6 border-t`}
                style={{ borderColor: isDark ? borderColors.dark.default : borderColors.light.default }}
              >
                <h3 className={`font-semibold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Visual Effects
                </h3>
                
                <div className="space-y-4">
                  {/* Shadow Intensity */}
                  <div>
                    <label className={`block text-sm mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      Panel Shadow Depth
                    </label>
                    <div className="flex gap-2">
                      {(['low', 'medium', 'high'] as const).map((intensity) => {
                        const isSelected = config.panelShadowIntensity === intensity;
                        
                        return (
                          <button
                            key={intensity}
                            onClick={() => updateConfig('panelShadowIntensity', intensity)}
                            className={`
                              flex-1 px-4 py-2 rounded-lg capitalize text-sm font-medium transition-all duration-300
                            `}
                            style={{
                              backgroundColor: isSelected
                                ? vibrantBlue
                                : isDark ? '#334155' : '#f1f5f9',
                              color: isSelected ? '#ffffff' : isDark ? '#cbd5e1' : '#475569',
                              boxShadow: isSelected && isVibrantMode ? `0 0 12px ${vibrantBlue}60` : undefined
                            }}
                          >
                            {intensity}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Animation Speed */}
                  <div>
                    <label className={`block text-sm mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      Animation Speed
                    </label>
                    <div className="flex gap-2">
                      {(['slow', 'normal', 'fast'] as const).map((speed) => {
                        const isSelected = config.animationSpeed === speed;
                        
                        return (
                          <button
                            key={speed}
                            onClick={() => updateConfig('animationSpeed', speed)}
                            className={`
                              flex-1 px-4 py-2 rounded-lg capitalize text-sm font-medium transition-all duration-300
                            `}
                            style={{
                              backgroundColor: isSelected
                                ? vibrantBlue
                                : isDark ? '#334155' : '#f1f5f9',
                              color: isSelected ? '#ffffff' : isDark ? '#cbd5e1' : '#475569',
                              boxShadow: isSelected && isVibrantMode ? `0 0 12px ${vibrantBlue}60` : undefined
                            }}
                          >
                            {speed}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions with Vibrant */}
            <div className="flex gap-4 mt-8">
              <button
                onClick={resetToDefaults}
                className={`
                  flex-1 px-6 py-3 rounded-xl font-semibold
                  flex items-center justify-center gap-2
                  transition-all duration-300
                `}
                style={{
                  backgroundColor: isDark ? '#334155' : '#e2e8f0',
                  color: isDark ? '#ffffff' : '#0f172a'
                }}
              >
                <RotateCcw size={18} />
                Reset to Defaults
              </button>
              
              <button
                onClick={() => setIsOpen(false)}
                className="px-6 py-3 rounded-xl font-semibold transition-all duration-300"
                style={{
                  backgroundColor: vibrantBlue,
                  color: '#ffffff',
                  boxShadow: isVibrantMode ? `0 0 20px ${vibrantBlue}60` : undefined
                }}
              >
                Done
              </button>
            </div>

            {/* Keyboard hint */}
            <div 
              className={`text-center text-xs mt-4`}
              style={{ color: isDark ? '#64748b' : '#94a3b8' }}
            >
              Press <kbd 
                className={`px-2 py-1 rounded`}
                style={{ backgroundColor: isDark ? '#334155' : '#e2e8f0' }}
              >Shift+G</kbd> to toggle settings
            </div>
          </motion.div>
        </motion.div>
      )}
    </>
  );
};

export default CanvasSettings;
