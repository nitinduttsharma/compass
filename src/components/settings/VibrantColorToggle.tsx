// src/components/settings/VibrantColorToggle.tsx
// ✅ FIXED: Use setVibrantMode from ThemeContext instead of reload

import { useTheme } from '../../context/ThemeContext';
import { categoryColors, statusColors } from '../../constants/colors';
import { Palette, Zap, Briefcase } from 'lucide-react';

// Vibrant color palette (ultra-saturated versions)
const VIBRANT_COLORS = {
  technical: '#60a5fa',   // Bright blue
  coaching: '#4ade80',    // Bright green
  strategic: '#fb923c',   // Bright orange
  delivery: '#f87171',    // Bright red
  leadership: '#c084fc'   // Bright purple
};

export function VibrantColorToggle() {
  const { isDark, isVibrantMode, setVibrantMode } = useTheme();

  const handleToggle = () => {
    const newValue = !isVibrantMode;
    // ✅ FIX: Use setVibrantMode from context instead of reload
    setVibrantMode(newValue);
  };

  return (
    <div 
      className={`${
        isDark ? 'bg-slate-800/60' : 'bg-white/80'
      } rounded-xl p-6 shadow-lg border ${
        isDark ? 'border-slate-700/50' : 'border-slate-200/50'
      }`}
      style={{
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)'
      }}
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className={`text-lg font-bold flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
            <Palette className="w-4 h-4 opacity-70" />Vibrant Color Mode
          </h3>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Ultra-saturated colors with glow effects
          </p>
        </div>
        
        {/* Toggle Switch */}
        <button
          onClick={handleToggle}
          className={`relative inline-flex h-8 w-16 items-center rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
            isVibrantMode
              ? 'bg-gradient-to-r from-blue-500 to-purple-600 shadow-lg'
              : isDark ? 'bg-slate-700' : 'bg-slate-300'
          }`}
          style={{
            boxShadow: isVibrantMode ? '0 0 20px rgba(99, 102, 241, 0.5)' : undefined
          }}
        >
          <span
            className={`inline-block h-6 w-6 transform rounded-full bg-white transition-all duration-300 shadow-md ${
              isVibrantMode ? 'translate-x-9' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {/* Color Previews */}
      <div className="space-y-3">
        <div className="grid grid-cols-5 gap-3">
          {/* Technical */}
          <div className="text-center">
            <div
              className="w-full h-16 rounded-lg mb-2 transition-all duration-300"
              style={{
                backgroundColor: isVibrantMode ? VIBRANT_COLORS.technical : categoryColors.technical,
                boxShadow: isVibrantMode ? `0 0 20px ${VIBRANT_COLORS.technical}40` : 'none'
              }}
            />
            <p className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Technical
            </p>
          </div>

          {/* Coaching */}
          <div className="text-center">
            <div
              className="w-full h-16 rounded-lg mb-2 transition-all duration-300"
              style={{
                backgroundColor: isVibrantMode ? VIBRANT_COLORS.coaching : statusColors.success,
                boxShadow: isVibrantMode ? `0 0 20px ${VIBRANT_COLORS.coaching}40` : 'none'
              }}
            />
            <p className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Coaching
            </p>
          </div>

          {/* Strategic */}
          <div className="text-center">
            <div
              className="w-full h-16 rounded-lg mb-2 transition-all duration-300"
              style={{
                backgroundColor: isVibrantMode ? VIBRANT_COLORS.strategic : categoryColors.strategic,
                boxShadow: isVibrantMode ? `0 0 20px ${VIBRANT_COLORS.strategic}40` : 'none'
              }}
            />
            <p className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Strategic
            </p>
          </div>

          {/* Delivery */}
          <div className="text-center">
            <div
              className="w-full h-16 rounded-lg mb-2 transition-all duration-300"
              style={{
                backgroundColor: isVibrantMode ? VIBRANT_COLORS.delivery : statusColors.error,
                boxShadow: isVibrantMode ? `0 0 20px ${VIBRANT_COLORS.delivery}40` : 'none'
              }}
            />
            <p className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Delivery
            </p>
          </div>

          {/* Leadership */}
          <div className="text-center">
            <div
              className="w-full h-16 rounded-lg mb-2 transition-all duration-300"
              style={{
                backgroundColor: isVibrantMode ? VIBRANT_COLORS.leadership : categoryColors.leadership,
                boxShadow: isVibrantMode ? `0 0 20px ${VIBRANT_COLORS.leadership}40` : 'none'
              }}
            />
            <p className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Leadership
            </p>
          </div>
        </div>

        <div className={`p-4 rounded-lg ${
          isDark ? 'bg-blue-900/20 border border-blue-500/30' : 'bg-blue-50 border border-blue-200'
        }`}>
          <p className={`text-sm flex items-center gap-2 ${isDark ? 'text-blue-300' : 'text-blue-800'}`}>
            {isVibrantMode
              ? <><Zap className="w-4 h-4 flex-shrink-0" />Vibrant Mode — ultra-saturated colors with glow effects</>
              : <><Briefcase className="w-4 h-4 flex-shrink-0" />Normal Mode — professional colors for everyday use</>
            }
          </p>
        </div>
      </div>
    </div>
  );
}
