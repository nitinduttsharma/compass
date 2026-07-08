// src/components/canvas/CanvasGrid.tsx - WITH VIBRANT MODE SUPPORT
import React, { useState, useEffect } from 'react';
import { useCanvas } from '../../context/CanvasContext';
import { useTheme } from '../../context/ThemeContext';
import { getVibrantOpacity } from '../../utils/d3-helpers';

interface GridSettings {
  dotSize: number;
  spacing: number;
  opacity: number;
  color: string;
}

const COLOR_RGB: Record<string, string> = {
  slate: '100, 116, 139',
  blue: '59, 130, 246',
  purple: '168, 85, 247',
  green: '34, 197, 94',
  red: '239, 68, 68'
};

export const CanvasGrid: React.FC = () => {
  const { isCanvasMode } = useCanvas();
  const { isVibrantMode } = useTheme();
  const [settings, setSettings] = useState<GridSettings>({
    dotSize: 2,
    spacing: 20,
    opacity: 0.2,
    color: 'slate'
  });

  // Load settings on mount
  useEffect(() => {
    const saved = localStorage.getItem('compass-canvas-grid-settings');
    if (saved) {
      try {
        setSettings(JSON.parse(saved));
      } catch (error) {
        console.error('Failed to load grid settings:', error);
      }
    }
  }, []);

  // Listen for settings changes
  useEffect(() => {
    const handleSettingsChange = (e: CustomEvent<GridSettings>) => {
      setSettings(e.detail);
    };

    window.addEventListener('canvas-grid-settings-changed', handleSettingsChange as EventListener);
    return () => window.removeEventListener('canvas-grid-settings-changed', handleSettingsChange as EventListener);
  }, []);

  if (!isCanvasMode) return null;

  const rgbColor = COLOR_RGB[settings.color] || COLOR_RGB.slate;
  
  // Enhance opacity in vibrant mode
  const baseOpacity = settings.opacity;
  const enhancedOpacity = isVibrantMode ? baseOpacity * 1.5 : baseOpacity; // 50% brighter in vibrant mode
  
  const dotColor = `rgba(${rgbColor}, ${enhancedOpacity})`;

  return (
    <div 
      className="fixed inset-0 pointer-events-none"
      style={{
        backgroundImage: `radial-gradient(circle, ${dotColor} ${settings.dotSize}px, transparent ${settings.dotSize}px)`,
        backgroundSize: `${settings.spacing}px ${settings.spacing}px`,
        zIndex: 0
      }}
    />
  );
};

export default CanvasGrid;
