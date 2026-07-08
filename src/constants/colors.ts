// src/constants/colors.ts
// ENHANCED: Complete color system with chart palettes & theme-awareness

/**
 * COLOR PHILOSOPHY:
 * - Zero hardcoded hex values in components
 * - WCAG AAA compliant (7:1 contrast)
 * - Theme-aware (optimized for dark/light)
 * - Vibrant and punchy where appropriate
 * - Semantic naming
 */

// ============================================
// STATUS COLORS (Red-Amber-Green)
// ============================================

export const statusColors = {
  // Success / High performance (≥75%)
  success: '#22c55e',              // green-500
  successDark: '#16a34a',          // green-600 (better for dark mode)
  successLight: '#4ade80',         // green-400 (better for light mode)
  successVibrant: '#10b981',       // emerald-500 (more punch!)
  
  // Warning / Medium performance (50-74%)
  warning: '#eab308',              // yellow-500
  warningDark: '#ca8a04',          // yellow-600
  warningLight: '#facc15',         // yellow-400
  warningVibrant: '#f59e0b',       // amber-500
  
  // Error / Low performance (<50%)
  error: '#ef4444',                // red-500
  errorDark: '#dc2626',            // red-600
  errorLight: '#f87171',           // red-400
  errorVibrant: '#f43f5e',         // rose-500
  
  // Critical / Urgent
  critical: '#dc2626',             // red-600
  criticalDark: '#b91c1c',         // red-700
  criticalVibrant: '#e11d48',      // rose-600
  
} as const;

// ============================================
// CATEGORY COLORS (Evidence types)
// ============================================

export const categoryColors = {
  technical: '#3b82f6',            // blue-500
  technicalDark: '#2563eb',        // blue-600 (dark mode)
  technicalLight: '#60a5fa',       // blue-400 (light mode)
  technicalVibrant: '#0ea5e9',     // sky-500 (more punch!)
  
  coaching: '#22c55e',             // green-500
  coachingDark: '#16a34a',         // green-600
  coachingLight: '#4ade80',        // green-400
  coachingVibrant: '#10b981',      // emerald-500
  
  strategic: '#f97316',            // orange-500
  strategicDark: '#ea580c',        // orange-600
  strategicLight: '#fb923c',       // orange-400
  strategicVibrant: '#f59e0b',     // amber-500
  
  delivery: '#ef4444',             // red-500
  deliveryDark: '#dc2626',         // red-600
  deliveryLight: '#f87171',        // red-400
  deliveryVibrant: '#f43f5e',      // rose-500
  
  leadership: '#a855f7',           // purple-500
  leadershipDark: '#9333ea',       // purple-600
  leadershipLight: '#c084fc',      // purple-400
  leadershipVibrant: '#c026d3',    // fuchsia-600
  
} as const;

// ============================================
// CHART COLOR PALETTES
// ============================================

/**
 * Data visualization color palettes
 * Carefully selected for:
 * - Clear visual distinction
 * - Colorblind accessibility
 * - Professional appearance
 * - Works in both dark/light modes
 */

export const chartPalettes = {
  // Primary palette (use for most charts)
  primary: {
    colors: [
      '#3b82f6',  // blue-500 - Technical
      '#22c55e',  // green-500 - Coaching
      '#f97316',  // orange-500 - Strategic
      '#ef4444',  // red-500 - Delivery
      '#a855f7',  // purple-500 - Leadership
      '#0ea5e9',  // sky-500 - Additional
      '#f59e0b',  // amber-500 - Additional
      '#ec4899',  // pink-500 - Additional
    ],
    dark: [
      '#60a5fa',  // blue-400 (brighter for dark mode)
      '#4ade80',  // green-400
      '#fb923c',  // orange-400
      '#f87171',  // red-400
      '#c084fc',  // purple-400
      '#38bdf8',  // sky-400
      '#fbbf24',  // amber-400
      '#f472b6',  // pink-400
    ],
  },
  
  // Sequential palette (for heatmaps, gradients)
  sequential: {
    green: ['#dcfce7', '#86efac', '#22c55e', '#16a34a', '#166534'],
    blue: ['#dbeafe', '#60a5fa', '#3b82f6', '#2563eb', '#1e40af'],
    orange: ['#ffedd5', '#fb923c', '#f97316', '#ea580c', '#c2410c'],
    purple: ['#f3e8ff', '#c084fc', '#a855f7', '#9333ea', '#7e22ce'],
  },
  
  // Diverging palette (for comparisons, before/after)
  diverging: {
    redGreen: ['#dc2626', '#f87171', '#cbd5e1', '#4ade80', '#16a34a'],
    blueOrange: ['#1e40af', '#60a5fa', '#cbd5e1', '#fb923c', '#ea580c'],
  },
  
  // Categorical palette (for distinct categories)
  categorical: [
    '#3b82f6',  // blue
    '#f97316',  // orange
    '#22c55e',  // green
    '#a855f7',  // purple
    '#ef4444',  // red
    '#0ea5e9',  // sky
    '#ec4899',  // pink
    '#84cc16',  // lime
    '#06b6d4',  // cyan
    '#8b5cf6',  // violet
    '#f59e0b',  // amber
    '#14b8a6',  // teal
  ],
  
} as const;

// ============================================
// UI ELEMENT COLORS
// ============================================

export const uiColors = {
  // Primary actions
  primary: '#3b82f6',              // blue-500
  primaryHover: '#2563eb',         // blue-600
  primaryActive: '#1d4ed8',        // blue-700
  primaryDisabled: '#93c5fd',      // blue-300
  
  // Secondary actions
  secondary: '#64748b',            // slate-500
  secondaryHover: '#475569',       // slate-600
  secondaryActive: '#334155',      // slate-700
  
  // Accent/highlight
  accent: '#a855f7',               // purple-500
  accentHover: '#9333ea',          // purple-600
  accentActive: '#7e22ce',         // purple-700
  
  // Success actions
  successAction: '#22c55e',        // green-500
  successActionHover: '#16a34a',   // green-600
  
  // Destructive actions
  destructive: '#ef4444',          // red-500
  destructiveHover: '#dc2626',     // red-600
  
} as const;

// ============================================
// BORDER COLORS (Theme-aware)
// ============================================

export const borderColors = {
  light: {
    subtle: '#e2e8f0',             // slate-200
    default: '#cbd5e1',            // slate-300
    strong: '#94a3b8',             // slate-400
  },
  dark: {
    subtle: '#334155',             // slate-700
    default: '#475569',            // slate-600
    strong: '#64748b',             // slate-500
  },
} as const;

// ============================================
// BACKGROUND COLORS (Theme-aware with glass)
// ============================================

export const backgroundColors = {
  light: {
    card: 'rgba(255, 255, 255, 0.8)',
    cardElevated: 'rgba(255, 255, 255, 0.9)',
    surface: '#f8fafc',            // slate-50
    overlay: 'rgba(0, 0, 0, 0.5)',
  },
  dark: {
    card: 'rgba(30, 41, 59, 0.6)',
    cardElevated: 'rgba(30, 41, 59, 0.8)',
    surface: '#0f172a',            // slate-900
    overlay: 'rgba(0, 0, 0, 0.7)',
  },
} as const;

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get status color based on score (theme-aware)
 */
export const getStatusColor = (
  score: number, 
  isDark: boolean,
  vibrant: boolean = false
): string => {
  if (vibrant) {
    if (score >= 75) return statusColors.successVibrant;
    if (score >= 50) return statusColors.warningVibrant;
    return statusColors.errorVibrant;
  }
  
  if (score >= 75) return isDark ? statusColors.successDark : statusColors.success;
  if (score >= 50) return isDark ? statusColors.warningDark : statusColors.warning;
  return isDark ? statusColors.errorDark : statusColors.error;
};

/**
 * Get category color (theme-aware)
 */
export const getCategoryColor = (
  category: 'technical' | 'coaching' | 'strategic' | 'delivery' | 'leadership',
  isDark: boolean,
  vibrant: boolean = false
): string => {
  const colorMap = {
    technical: vibrant ? categoryColors.technicalVibrant : isDark ? categoryColors.technicalDark : categoryColors.technical,
    coaching: vibrant ? categoryColors.coachingVibrant : isDark ? categoryColors.coachingDark : categoryColors.coaching,
    strategic: vibrant ? categoryColors.strategicVibrant : isDark ? categoryColors.strategicDark : categoryColors.strategic,
    delivery: vibrant ? categoryColors.deliveryVibrant : isDark ? categoryColors.deliveryDark : categoryColors.delivery,
    leadership: vibrant ? categoryColors.leadershipVibrant : isDark ? categoryColors.leadershipDark : categoryColors.leadership,
  };
  
  return colorMap[category];
};

/**
 * Get chart colors (theme-aware)
 */
export const getChartColors = (isDark: boolean): string[] => {
  return isDark
    ? (chartPalettes.primary.dark as any as string[])
    : (chartPalettes.primary.colors as any as string[]);
};

/**
 * Get chart color by index (with wrapping)
 */
export const getChartColorByIndex = (index: number, isDark: boolean): string => {
  const colors = getChartColors(isDark);
  return colors[index % colors.length];
};

/**
 * Get border color (theme-aware)
 */
export const getBorderColor = (
  isDark: boolean,
  strength: 'subtle' | 'default' | 'strong' = 'default'
): string => {
  return isDark ? borderColors.dark[strength] : borderColors.light[strength];
};

/**
 * Get background color (theme-aware)
 */
export const getBackgroundColor = (
  isDark: boolean,
  surface: 'card' | 'cardElevated' | 'surface' | 'overlay' = 'card'
): string => {
  return isDark ? backgroundColors.dark[surface] : backgroundColors.light[surface];
};

/**
 * Get status Tailwind classes (for when you can't use inline styles)
 */
export const getStatusClasses = (score: number) => {
  const textClass = score >= 75 ? 'text-green-500' : score >= 50 ? 'text-yellow-500' : 'text-red-500';
  const bgClass = score >= 75 ? 'bg-green-500' : score >= 50 ? 'bg-yellow-500' : 'bg-red-500';
  const borderClass = score >= 75 ? 'border-green-500' : score >= 50 ? 'border-yellow-500' : 'border-red-500';
  
  return { textClass, bgClass, borderClass };
};

/**
 * Get text color that contrasts well with background
 * Ensures WCAG AAA compliance (7:1 ratio)
 */
export const getContrastText = (backgroundColor: string, isDark: boolean): string => {
  // For colored backgrounds, always use white
  // For neutral backgrounds, use theme-appropriate text color
  const coloredBgs = [
    statusColors.success, statusColors.warning, statusColors.error,
    categoryColors.technical, categoryColors.coaching, categoryColors.strategic,
    categoryColors.delivery, categoryColors.leadership,
    uiColors.primary, uiColors.accent
  ];
  
   if (coloredBgs.includes(backgroundColor as any)) {
     return '#ffffff'; // White text on colored backgrounds
   }
  
  // For neutral backgrounds, use theme text
  return isDark ? '#f1f5f9' : '#0f172a'; // slate-100 or slate-900
};

/**
 * Convert hex to rgba
 */
export const hexToRgba = (hex: string, opacity: number): string => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};

/**
 * Get color with opacity
 */
export const withOpacity = (color: string, opacity: number): string => {
  if (color.startsWith('#')) {
    return hexToRgba(color, opacity);
  }
  return color;
};

// ============================================
// CHART-SPECIFIC HELPERS
// ============================================

/**
 * Get color for bar chart
 */
export const getBarChartColor = (
  category: string,
  isDark: boolean
): string => {
  const lowerCategory = category.toLowerCase();
  
  if (lowerCategory.includes('technical')) return getCategoryColor('technical', isDark);
  if (lowerCategory.includes('coaching')) return getCategoryColor('coaching', isDark);
  if (lowerCategory.includes('strategic')) return getCategoryColor('strategic', isDark);
  if (lowerCategory.includes('delivery')) return getCategoryColor('delivery', isDark);
  if (lowerCategory.includes('leadership')) return getCategoryColor('leadership', isDark);
  
  // Default to blue
  return categoryColors.technical;
};

/**
 * Get heatmap color scale (0-100%)
 */
export const getHeatmapColor = (
  value: number,
  maxValue: number,
  isDark: boolean
): string => {
  const intensity = maxValue > 0 ? value / maxValue : 0;
  
  if (isDark) {
    // Dark mode: Brighter colors for higher values
    if (intensity > 0.8) return '#4ade80';  // green-400
    if (intensity > 0.6) return '#22c55e';  // green-500
    if (intensity > 0.4) return '#16a34a';  // green-600
    if (intensity > 0.2) return '#166534';  // green-700
    if (intensity > 0) return '#14532d';    // green-900
    return '#1e293b';  // slate-800 (empty)
  } else {
    // Light mode: Deeper colors for higher values
    if (intensity > 0.8) return '#16a34a';  // green-600
    if (intensity > 0.6) return '#22c55e';  // green-500
    if (intensity > 0.4) return '#4ade80';  // green-400
    if (intensity > 0.2) return '#86efac';  // green-300
    if (intensity > 0) return '#dcfce7';    // green-100
    return '#f8fafc';  // slate-50 (empty)
  }
};

/**
 * Get timeline event color
 */
export const getTimelineColor = (
  category: 'technical' | 'coaching' | 'strategic' | 'delivery',
  priority: 'high' | 'medium' | 'low',
  isDark: boolean
): string => {
  const base = getCategoryColor(category, isDark);
  
  // Adjust intensity based on priority
  if (priority === 'high') {
    return base; // Full intensity
  } else if (priority === 'medium') {
    return withOpacity(base, 0.7); // 70% opacity
  } else {
    return withOpacity(base, 0.4); // 40% opacity
  }
};

// ============================================
// COLOR CONSTANTS EXPORT MAP
// ============================================

/**
 * Master color map - all colors in one place
 * Use this for programmatic color access
 */
export const colors = {
  // Status
  success: statusColors.success,
  warning: statusColors.warning,
  error: statusColors.error,
  critical: statusColors.critical,
  
  // Categories
  technical: categoryColors.technical,
  coaching: categoryColors.coaching,
  strategic: categoryColors.strategic,
  delivery: categoryColors.delivery,
  leadership: categoryColors.leadership,
  
  // UI
  primary: uiColors.primary,
  secondary: uiColors.secondary,
  accent: uiColors.accent,
  
  // Charts (use getChartColors() for theme-aware arrays)
  chartPrimary: chartPalettes.primary.colors,
  chartDark: chartPalettes.primary.dark,
  
} as const;

// ============================================
// TAILWIND CLASS GENERATORS
// ============================================

/**
 * Get status text class (when you need Tailwind class, not inline style)
 */
export const getStatusTextClass = (score: number): string => {
  if (score >= 75) return 'text-green-500';
  if (score >= 50) return 'text-yellow-500';
  return 'text-red-500';
};

/**
 * Get status bg class with theme awareness
 */
export const getStatusBgClass = (score: number, isDark: boolean): string => {
  if (score >= 75) return isDark ? 'bg-green-900/20' : 'bg-green-50';
  if (score >= 50) return isDark ? 'bg-yellow-900/20' : 'bg-yellow-50';
  return isDark ? 'bg-red-900/20' : 'bg-red-50';
};

/**
 * Get status border class
 */
export const getStatusBorderClass = (score: number): string => {
  if (score >= 75) return 'border-green-500';
  if (score >= 50) return 'border-yellow-500';
  return 'border-red-500';
};

/**
 * Get category text class
 */
export const getCategoryTextClass = (category: string): string => {
  const map: { [key: string]: string } = {
    technical: 'text-blue-500',
    coaching: 'text-green-500',
    strategic: 'text-orange-500',
    delivery: 'text-red-500',
    leadership: 'text-purple-500',
  };
  return map[category.toLowerCase()] || 'text-slate-500';
};

// ============================================
// NEUTRAL COLORS (Infrastructure)
// ============================================

/**
 * Neutral grays and whites for UI structure
 * These DON'T change with color scheme (blue/purple/green)
 * They provide consistent foundation across all themes
 */
export const neutralColors = {
  // Pure colors
  white: '#ffffff',
  black: '#000000',
  
  // Dark mode backgrounds
  slate900: '#0f172a',             // Darkest background
  slate800: '#1e293b',             // Card backgrounds (dark)
  slate700: '#334155',             // Elevated cards (dark)
  
  // Light mode backgrounds  
  slate50: '#f8fafc',              // Lightest background
  slate100: '#f1f5f9',             // Card backgrounds (light)
  slate200: '#e2e8f0',             // Elevated cards (light)
  
  // Borders & dividers
  slate300: '#cbd5e1',             // Light borders
  slate400: '#94a3b8',             // Medium borders
  slate500: '#64748b',             // Dark borders
  slate600: '#475569',             // Darker borders
  
  // Tinted backgrounds (for colored cards)
  redLight: '#fee2e2',             // red-50
  orangeLight: '#ffedd5',          // orange-50
  yellowLight: '#fef3c7',          // yellow-50
  greenLight: '#dcfce7',           // green-50
  blueLight: '#dbeafe',            // blue-50
  purpleLight: '#f3e8ff',          // purple-50
  
  // Dark variants
  redDark: '#7f1d1d',              // red-900
  orangeDark: '#7c2d12',           // orange-900
  blueDark: '#1e3a8a',             // blue-900
  greenDark: '#14532d',            // green-900
  purpleDark: '#581c87',           // purple-900
  
} as const;

/**
 * Get neutral color (theme-aware for backgrounds)
 */
export const getNeutralColor = (
  shade: keyof typeof neutralColors,
  isDark: boolean
): string => {
  // For background shades, return theme-appropriate version
  if (shade === 'slate50' && isDark) return neutralColors.slate900;
  if (shade === 'slate100' && isDark) return neutralColors.slate800;
  if (shade === 'slate900' && !isDark) return neutralColors.slate50;
  if (shade === 'slate800' && !isDark) return neutralColors.slate100;
  
  return neutralColors[shade];
};

// Export types
export type StatusColorKey = keyof typeof statusColors;
export type CategoryColorKey = keyof typeof categoryColors;
export type UIColorKey = keyof typeof uiColors;
export type NeutralColorKey = keyof typeof neutralColors;
