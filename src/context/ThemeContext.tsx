// src/context/ThemeContext.tsx
// Updated with vibrant mode support - Compatible with existing Sidebar
//
// ⚠️  WKWebView localStorage truncation fix:
// Tauri's WKWebView can truncate localStorage values to first character when the
// WAL file hasn't been checkpointed ("purple" → "p", "true" → "t", "dark" → "d").
// All read helpers below handle both full and truncated forms.

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// ── localStorage helpers that survive WKWebView WAL truncation ──────────────

/** All scheme IDs, indexed by their first character for truncation recovery */
const SCHEME_FIRST_CHAR: Record<string, string> = {
  b: 'blue', p: 'purple', g: 'green', o: 'orange', r: 'red',
  k: 'pink', i: 'indigo', c: 'cyan', t: 'teal', e: 'emerald',
  l: 'lime', a: 'amber',
};

function readScheme(): string {
  const raw = localStorage.getItem('compass-color-scheme') || 'blue';
  // Full value wins; single-char fallback resolves truncation
  if (raw.length === 1) return SCHEME_FIRST_CHAR[raw] || 'blue';
  return raw;
}

function readThemeMode(): 'light' | 'dark' | 'system' {
  // Prefer the newer key written by CommandZone toggle
  const newKey = localStorage.getItem('compass-theme-mode');
  const oldKey = localStorage.getItem('compass-theme');
  const raw = (newKey || oldKey || 'system').toLowerCase();
  if (raw === 'd' || raw.startsWith('dark'))   return 'dark';
  if (raw === 'l' || raw.startsWith('light'))  return 'light';
  return 'system';
}

function readVibrant(): boolean {
  const raw = localStorage.getItem('compass-vibrant-colors');
  if (!raw) return false;
  // Handle truncated "t" as well as full "true"
  return raw === 't' || raw === 'true';
}

function writeScheme(id: string) {
  localStorage.setItem('compass-color-scheme', id);
}

function writeThemeMode(mode: string) {
  localStorage.setItem('compass-theme', mode);
  localStorage.setItem('compass-theme-mode', mode); // keep both keys in sync
}

function writeVibrant(enabled: boolean) {
  localStorage.setItem('compass-vibrant-colors', String(enabled));
}

type ThemeMode = 'light' | 'dark' | 'system';

interface ColorScheme {
  id: string;
  name: string;
  accent: string;
  accentHex: string;
  gradientFrom: string;
  gradientTo: string;
  gradientHex: string;
}

interface ThemeContextType {
  isDark: boolean;
  themeMode: ThemeMode;
  setThemeMode: (theme: ThemeMode) => void;
  colorScheme: ColorScheme;
  setColorSchemeById: (schemeId: string) => void;
  isVibrantMode: boolean;
  setVibrantMode: (enabled: boolean) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};

const COLOR_SCHEMES: Record<string, ColorScheme> = {
  blue: {
    id: 'blue',
    name: 'Blue',
    accent: 'bg-blue-600',
    accentHex: '#2563eb',
    gradientFrom: 'from-blue-600',
    gradientTo: 'to-blue-800',
    gradientHex: 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)'
  },
  purple: {
    id: 'purple',
    name: 'Purple',
    accent: 'bg-purple-600',
    accentHex: '#9333ea',
    gradientFrom: 'from-purple-600',
    gradientTo: 'to-purple-800',
    gradientHex: 'linear-gradient(135deg, #9333ea 0%, #6b21a8 100%)'
  },
  green: {
    id: 'green',
    name: 'Green',
    accent: 'bg-green-600',
    accentHex: '#16a34a',
    gradientFrom: 'from-green-600',
    gradientTo: 'to-green-800',
    gradientHex: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)'
  },
  orange: {
    id: 'orange',
    name: 'Orange',
    accent: 'bg-orange-600',
    accentHex: '#ea580c',
    gradientFrom: 'from-orange-600',
    gradientTo: 'to-orange-800',
    gradientHex: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)'
  },
  red: {
    id: 'red',
    name: 'Red',
    accent: 'bg-red-600',
    accentHex: '#dc2626',
    gradientFrom: 'from-red-600',
    gradientTo: 'to-red-800',
    gradientHex: 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)'
  },
  pink: {
    id: 'pink',
    name: 'Pink',
    accent: 'bg-pink-600',
    accentHex: '#db2777',
    gradientFrom: 'from-pink-600',
    gradientTo: 'to-pink-800',
    gradientHex: 'linear-gradient(135deg, #db2777 0%, #9f1239 100%)'
  },
  indigo: {
    id: 'indigo',
    name: 'Indigo',
    accent: 'bg-indigo-600',
    accentHex: '#4f46e5',
    gradientFrom: 'from-indigo-600',
    gradientTo: 'to-indigo-800',
    gradientHex: 'linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)'
  },
  cyan: {
    id: 'cyan',
    name: 'Cyan',
    accent: 'bg-cyan-600',
    accentHex: '#0891b2',
    gradientFrom: 'from-cyan-600',
    gradientTo: 'to-cyan-800',
    gradientHex: 'linear-gradient(135deg, #0891b2 0%, #155e75 100%)'
  },
  teal: {
    id: 'teal',
    name: 'Teal',
    accent: 'bg-teal-600',
    accentHex: '#0d9488',
    gradientFrom: 'from-teal-600',
    gradientTo: 'to-teal-800',
    gradientHex: 'linear-gradient(135deg, #0d9488 0%, #115e59 100%)'
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald',
    accent: 'bg-emerald-600',
    accentHex: '#059669',
    gradientFrom: 'from-emerald-600',
    gradientTo: 'to-emerald-800',
    gradientHex: 'linear-gradient(135deg, #059669 0%, #065f46 100%)'
  },
  lime: {
    id: 'lime',
    name: 'Lime',
    accent: 'bg-lime-600',
    accentHex: '#65a30d',
    gradientFrom: 'from-lime-600',
    gradientTo: 'to-lime-800',
    gradientHex: 'linear-gradient(135deg, #65a30d 0%, #3f6212 100%)'
  },
  amber: {
    id: 'amber',
    name: 'Amber',
    accent: 'bg-amber-600',
    accentHex: '#d97706',
    gradientFrom: 'from-amber-600',
    gradientTo: 'to-amber-800',
    gradientHex: 'linear-gradient(135deg, #d97706 0%, #92400e 100%)'
  }
};

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  // ── Use truncation-safe helpers for all reads ──
  // Also immediately rewrite resolved values so they're never truncated again
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const resolved = readThemeMode();
    writeThemeMode(resolved); // rewrite full value, healing any truncation
    return resolved;
  });

  const [isDark, setIsDark] = useState(() => {
    const mode = readThemeMode();
    if (mode === 'system') return window.matchMedia('(prefers-color-scheme: dark)').matches;
    return mode === 'dark';
  });

  const [colorSchemeName, setColorSchemeName] = useState(() => {
    const resolved = readScheme();
    writeScheme(resolved); // rewrite full value
    return resolved;
  });

  const [isVibrantMode, setIsVibrantMode] = useState(() => {
    const resolved = readVibrant();
    writeVibrant(resolved); // rewrite full value
    if (resolved) document.documentElement.classList.add('vibrant-mode');
    return resolved;
  });

  // Inject CSS custom properties — accent color + semantic surface/text tokens
  // This lets all components use var(--text-primary) etc. without isDark ternaries
  useEffect(() => {
    const scheme = COLOR_SCHEMES[colorSchemeName] || COLOR_SCHEMES.blue;
    document.documentElement.style.setProperty('--accent-hex', scheme.accentHex);
    document.documentElement.style.setProperty('--accent-gradient', scheme.gradientHex);
  }, [colorSchemeName]);

  useEffect(() => {
    if (isDark) {
      document.documentElement.style.setProperty('--text-primary',   '#f1f5f9');   // slate-100
      document.documentElement.style.setProperty('--text-secondary', '#94a3b8');   // slate-400
      document.documentElement.style.setProperty('--text-muted',     '#64748b');   // slate-500
      document.documentElement.style.setProperty('--bg-surface',     '#1a1f2e');
      document.documentElement.style.setProperty('--bg-elevated',    '#242938');
      document.documentElement.style.setProperty('--bg-root',        '#0d1117');
      document.documentElement.style.setProperty('--border-color',   '#2e3548');
    } else {
      document.documentElement.style.setProperty('--text-primary',   '#0f172a');   // slate-900
      document.documentElement.style.setProperty('--text-secondary', '#475569');   // slate-600
      document.documentElement.style.setProperty('--text-muted',     '#94a3b8');   // slate-400
      document.documentElement.style.setProperty('--bg-surface',     '#ffffff');
      document.documentElement.style.setProperty('--bg-elevated',    '#f1f4f9');
      document.documentElement.style.setProperty('--bg-root',        '#f8f9fc');
      document.documentElement.style.setProperty('--border-color',   '#e2e8f0');
    }
  }, [isDark]);

  useEffect(() => {
    const updateDarkMode = () => {
      if (themeMode === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        setIsDark(prefersDark);
        document.documentElement.classList.toggle('dark', prefersDark);
      } else {
        setIsDark(themeMode === 'dark');
        document.documentElement.classList.toggle('dark', themeMode === 'dark');
      }
    };

    updateDarkMode();

    if (themeMode === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      mediaQuery.addEventListener('change', updateDarkMode);
      return () => mediaQuery.removeEventListener('change', updateDarkMode);
    }
  }, [themeMode]);

  const setThemeMode = (newTheme: ThemeMode) => {
    setThemeModeState(newTheme);
    writeThemeMode(newTheme);
  };

  const setColorSchemeById = (schemeId: string) => {
    setColorSchemeName(schemeId);
    writeScheme(schemeId);
  };

  const setVibrantMode = (enabled: boolean) => {
    setIsVibrantMode(enabled);
    writeVibrant(enabled);
    document.documentElement.classList.toggle('vibrant-mode', enabled);

    // Dispatch event so components can react
    window.dispatchEvent(new CustomEvent('vibrant-mode-changed', {
      detail: { isVibrantMode: enabled }
    }));
  };

  // Listen for vibrant mode changes from VibrantColorToggle
  useEffect(() => {
    const handleVibrantChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail?.isVibrantMode !== undefined) {
        setIsVibrantMode(customEvent.detail.isVibrantMode);
      }
    };

    window.addEventListener('vibrant-mode-changed', handleVibrantChange);
    return () => window.removeEventListener('vibrant-mode-changed', handleVibrantChange);
  }, []);

  const colorScheme = COLOR_SCHEMES[colorSchemeName] || COLOR_SCHEMES.blue;

  return (
    <ThemeContext.Provider value={{ 
      isDark, 
      themeMode, 
      setThemeMode, 
      colorScheme, 
      setColorSchemeById,
      isVibrantMode,
      setVibrantMode
    }}>
      {children}
    </ThemeContext.Provider>
  );
};
