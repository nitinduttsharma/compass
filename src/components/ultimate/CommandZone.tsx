// src/components/ultimate/CommandZone.tsx - CLEAN FINAL
import React from 'react';
import { Search, Settings, Moon, Sun, Lock } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import CanvasModeToggle from '../canvas/CanvasModeToggle'; // FIXED: default import

interface CommandZoneProps {
  onOpenCommandPalette: () => void;
  privacySettings: any;
  onSettingsClick: () => void;
}

export function CommandZone({ 
  onOpenCommandPalette, 
  privacySettings,
  onSettingsClick 
}: CommandZoneProps) {
  const { isDark, setThemeMode } = useTheme();

  // Actually toggles dark ↔ light instead of navigating to Settings
  const handleThemeToggle = () => setThemeMode(isDark ? 'light' : 'dark');

  return (
    <div 
      className={`h-14 ${
        isDark 
          ? 'bg-slate-900/70 border-slate-700/30' 
          : 'bg-white/70 border-slate-200/40'
      } border-b px-6 flex items-center gap-4 relative z-10`}
      style={{
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)'
      }}
    >
      {/* Search/Command Palette trigger */}
      <button
        onClick={onOpenCommandPalette}
        className={`flex-1 max-w-2xl flex items-center gap-3 px-4 py-2 rounded-lg transition-all ${
          isDark 
            ? 'bg-slate-800 border border-slate-700 hover:border-slate-600' 
            : 'bg-slate-100 border border-slate-300 hover:border-slate-400'
        }`}
      >
        <Search className={`w-4 h-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
        <span className={`flex-1 text-left text-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
          Search or jump to... (⌘K)
        </span>
        <kbd className={`px-2 py-0.5 text-xs rounded font-mono ${
          isDark ? 'bg-slate-700 text-slate-400' : 'bg-white text-slate-600'
        }`}>
          ⌘K
        </kbd>
      </button>

      {/* Privacy indicator */}
      {privacySettings.enabled && (
        <div className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${
          isDark 
            ? 'bg-purple-900/50 border border-purple-500/40 text-purple-300' 
            : 'bg-purple-100/80 border border-purple-400/60 text-purple-900'
        }`}>
          <Lock className="w-3.5 h-3.5" />
          <span className="text-xs font-bold">Privacy Mode</span>
        </div>
      )}

      {/* Canvas Mode Toggle */}
      <CanvasModeToggle />

      {/* Theme toggle */}
      <button
        onClick={handleThemeToggle}
        className={`p-2 rounded-lg transition-all ${
          isDark 
            ? 'hover:bg-slate-800 text-slate-400' 
            : 'hover:bg-slate-100 text-slate-600'
        }`}
        title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      >
        {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

      {/* Settings shortcut */}
      <button
        onClick={onSettingsClick}
        className={`p-2 rounded-lg transition-all ${
          isDark 
            ? 'hover:bg-slate-800 text-slate-400' 
            : 'hover:bg-slate-100 text-slate-600'
        }`}
        title="Open settings"
      >
        <Settings className="w-5 h-5" />
      </button>
    </div>
  );
}
