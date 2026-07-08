// src/utils/d3-helpers.ts
// D3 visualization helpers - FINAL with all constants

import { 
  categoryColors, 
  statusColors,
  borderColors
} from '../constants/colors';

// Category color mapping (technical, coaching, strategic, delivery, leadership)
export const getCategoryColor = (category: string): string => {
  const normalized = category.toLowerCase();
  const map: Record<string, string> = {
    technical: categoryColors.technical,
    coaching: categoryColors.coaching,
    strategic: categoryColors.strategic,
    delivery: categoryColors.delivery,
    leadership: categoryColors.leadership
  };
  return map[normalized] || categoryColors.technical;
};

// Priority color mapping (high, medium, low, critical)
export const getPriorityColor = (priority: string): string => {
  const normalized = priority.toLowerCase();
  const map: Record<string, string> = {
    high: statusColors.error,      // Red for high priority
    medium: statusColors.warning,   // Yellow for medium
    low: statusColors.success,      // Green for low priority
    critical: statusColors.critical // Dark red for critical
  };
  return map[normalized] || statusColors.warning;
};

// Score-based color (for performance indicators)
export const getScoreColor = (score: number): string => {
  if (score >= 75) return statusColors.success;
  if (score >= 50) return statusColors.warning;
  return statusColors.error;
};

// Theme-aware colors for D3 visualizations
export const getThemeColors = (isDark: boolean) => ({
  background: isDark ? '#0f172a' : '#ffffff',
  text: isDark ? '#f1f5f9' : '#0f172a',
  textSecondary: isDark ? '#94a3b8' : '#64748b',
  border: isDark ? '#334155' : '#e2e8f0',
  gridLine: isDark ? '#1e293b' : '#f1f5f9',
  tooltipBg: isDark ? '#1e293b' : '#ffffff',
  tooltipBorder: isDark ? '#475569' : '#cbd5e1',
});

// Chart-specific color palettes
export const getChartPalette = (type: 'category' | 'priority' | 'status' = 'category'): string[] => {
  switch (type) {
    case 'category':
      return [
        categoryColors.technical,
        categoryColors.coaching,
        categoryColors.strategic,
        categoryColors.delivery,
        categoryColors.leadership
      ];
    case 'priority':
      return [
        statusColors.error,    // High priority (red)
        statusColors.warning,  // Medium priority (yellow)
        statusColors.success   // Low priority (green)
      ];
    case 'status':
      return [
        statusColors.success,
        statusColors.warning,
        statusColors.error
      ];
    default:
      return [
        categoryColors.technical,
        categoryColors.coaching,
        categoryColors.strategic,
        categoryColors.delivery,
        categoryColors.leadership
      ];
  }
};

// D3 tooltip helper with theme awareness
export const createTooltip = (isDark: boolean) => {
  const colors = getThemeColors(isDark);
  
  return {
    style: {
      backgroundColor: colors.tooltipBg,
      color: colors.text,
      border: `1px solid ${colors.tooltipBorder}`,
      borderRadius: '8px',
      padding: '8px 12px',
      fontSize: '14px',
      boxShadow: isDark 
        ? '0 4px 6px -1px rgba(0, 0, 0, 0.3)' 
        : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    }
  };
};

// ============================================================
// VIBRANT MODE SYSTEM
// ============================================================

// Vibrant color palette (brighter, more saturated versions)
const VIBRANT_COLORS = {
  technical: '#60a5fa',   // Bright blue
  coaching: '#4ade80',    // Bright green
  strategic: '#fb923c',   // Bright orange
  delivery: '#f87171',    // Bright red
  leadership: '#c084fc',  // Bright purple
  success: '#4ade80',     // Bright green
  error: '#f87171',       // Bright red
};

// Vibrant mode color enhancement
export const getVibrantColor = (baseColor: string, isVibrant: boolean): string => {
  if (!isVibrant) return baseColor;
  
  // Map base colors to vibrant equivalents (NO DUPLICATES)
  const vibrantMap: Record<string, string> = {
    // Category colors
    [categoryColors.technical]: VIBRANT_COLORS.technical,
    [categoryColors.coaching]: VIBRANT_COLORS.coaching,
    [categoryColors.strategic]: VIBRANT_COLORS.strategic,
    [categoryColors.delivery]: VIBRANT_COLORS.delivery,
    [categoryColors.leadership]: VIBRANT_COLORS.leadership,
    // Status colors (only if different from category colors)
    ...(statusColors.success !== categoryColors.coaching && { [statusColors.success]: VIBRANT_COLORS.success }),
    ...(statusColors.error !== categoryColors.delivery && { [statusColors.error]: VIBRANT_COLORS.error }),
  };
  
  return vibrantMap[baseColor] || baseColor;
};

// Opacity helper for vibrant mode
export const getVibrantOpacity = (isVibrant: boolean, baseOpacity: number): number => {
  return isVibrant ? Math.min(baseOpacity * 1.5, 1) : baseOpacity;
};

// Stroke width helper for vibrant mode
export const getVibrantStrokeWidth = (isVibrant: boolean, baseWidth: number): number => {
  return isVibrant ? baseWidth * 1.5 : baseWidth;
};

// Glow effect for vibrant mode
export const getVibrantGlow = (color: string, isVibrant: boolean): string => {
  if (!isVibrant) return 'none';
  
  const intensity = 12;
  const alpha = '60';
  
  return `drop-shadow(0 0 ${intensity}px ${color}${alpha})`;
};

// Shadow intensity for vibrant mode
export const getVibrantShadow = (isVibrant: boolean): string => {
  return isVibrant
    ? '0 0 20px rgba(59, 130, 246, 0.4)'
    : '0 2px 4px rgba(0, 0, 0, 0.1)';
};
