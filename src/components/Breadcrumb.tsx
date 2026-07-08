// src/components/Breadcrumb.tsx
// v1.9.2 - COMPLETE with universal vibrant mode support

import { Home, ChevronRight } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { categoryColors, borderColors } from '../constants/colors';
import { getVibrantColor, getVibrantOpacity } from '../utils/d3-helpers';

interface BreadcrumbItem {
  label: string;
  icon?: string;
  onClick?: () => void;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

const Breadcrumb = ({ items }: BreadcrumbProps) => {
  const { isDark, colorScheme, isVibrantMode } = useTheme();

  // Vibrant colors
  const vibrantBlue = getVibrantColor(categoryColors.technical, isVibrantMode);
  const vibrantOpacity = getVibrantOpacity(isVibrantMode, 0.5);

  return (
    <div className="flex items-center gap-2 mb-4">
      <button
        onClick={() => window.location.reload()}
        className={`p-2 rounded-lg transition-all duration-300 hover-lift`}
        style={{
          backgroundColor: isDark 
            ? `${vibrantBlue}${Math.round(vibrantOpacity * 0.3 * 255).toString(16).padStart(2, '0')}`
            : `${vibrantBlue}${Math.round(vibrantOpacity * 0.2 * 255).toString(16).padStart(2, '0')}`,
          color: vibrantBlue,
          boxShadow: isVibrantMode ? `0 0 10px ${vibrantBlue}40` : undefined
        }}
        title="Home"
      >
        <Home className="w-4 h-4" />
      </button>

      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        const textColor = isLast ? vibrantBlue : isDark ? '#94a3b8' : '#64748b';
        
        return (
          <div key={index} className="flex items-center gap-2">
            <ChevronRight 
              className={`w-4 h-4`}
              style={{ color: isDark ? '#475569' : '#cbd5e1' }}
            />
            
            {item.onClick ? (
              <button
                onClick={item.onClick}
                className={`text-base font-medium transition-all duration-300 hover:underline`}
                style={{
                  color: textColor,
                  textShadow: isLast && isVibrantMode ? `0 0 8px ${vibrantBlue}40` : undefined
                }}
              >
                {item.icon && <span className="mr-1">{item.icon}</span>}
                {item.label}
              </button>
            ) : (
              <span
                className={`text-base font-medium transition-all duration-300`}
                style={{
                  color: textColor,
                  textShadow: isLast && isVibrantMode ? `0 0 8px ${vibrantBlue}40` : undefined
                }}
              >
                {item.icon && <span className="mr-1">{item.icon}</span>}
                {item.label}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default Breadcrumb;
