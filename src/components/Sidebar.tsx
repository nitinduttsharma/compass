// src/components/Sidebar.tsx
// Corporate redesign — Linear-style nav, coloured dots, swatch picker, dense stats

import { LayoutDashboard, Zap, Brain, Settings, Moon, Sun, Monitor, Plus, FileText } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useState, useEffect } from 'react';
import { getModuleOrder, onLayoutChange } from '../services/layoutPreferences';
import { statusColors, categoryColors } from '../constants/colors';
import { getVibrantColor } from '../utils/d3-helpers';
import { getFullVersionString } from '../version';
import { dataManager } from '../services/dataManager';

interface SidebarProps {
  activeModule: string;
  onModuleChange: (module: string) => void;
  quickStats: {
    critical: number;
    evidence: number;
    score: number;
  };
}

const ALL_MODULES = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'execution', label: 'Execution', icon: Zap },
  { id: 'ai', label: 'AI Tools', icon: Brain },
  { id: 'system', label: 'Settings', icon: Settings },
];

const COLOR_SCHEMES = [
  { id: 'blue',    color: '#2563eb' },
  { id: 'purple',  color: '#9333ea' },
  { id: 'green',   color: '#16a34a' },
  { id: 'orange',  color: '#ea580c' },
  { id: 'red',     color: '#dc2626' },
  { id: 'pink',    color: '#db2777' },
  { id: 'indigo',  color: '#4f46e5' },
  { id: 'cyan',    color: '#0891b2' },
  { id: 'teal',    color: '#0d9488' },
  { id: 'emerald', color: '#059669' },
  { id: 'lime',    color: '#65a30d' },
  { id: 'amber',   color: '#d97706' },
];

const HEALTH_ITEMS = [
  { key: 'overall', label: 'Overall' },
  { key: 'technical', label: 'Technical' },
  { key: 'teamDev', label: 'Team Dev' },
] as const;

const trafficToColor = (traffic: { score?: number; color?: string } | null | undefined): string => {
  if (!traffic) return '#64748b';
  if (traffic.color) return traffic.color;
  const score = traffic.score ?? 50;
  if (score >= 75) return '#22c55e';
  if (score >= 50) return '#eab308';
  return '#ef4444';
};

const trafficToLabel = (traffic: { score?: number } | null | undefined): string => {
  if (!traffic) return '—';
  const score = traffic.score ?? 0;
  return `${score}%`;
};

const Sidebar = ({ activeModule, onModuleChange, quickStats }: SidebarProps) => {
  const { isDark, themeMode, setThemeMode, colorScheme, setColorSchemeById, isVibrantMode } = useTheme();
  const [moduleOrder, setModuleOrder] = useState<string[]>([]);
  const [healthTraffic, setHealthTraffic] = useState<Record<string, any> | null>(null);
  const [weekStats, setWeekStats] = useState({ evidence: 0, coaching: 0, oneOnes: 0 });
  const [colorsExpanded, setColorsExpanded] = useState(false);
  const [tooltipId, setTooltipId] = useState<string | null>(null);

  useEffect(() => {
    const loadOrder = async () => {
      const order = await getModuleOrder();
      setModuleOrder(order);
    };
    loadOrder();
    const unsubscribe = onLayoutChange(loadOrder);
    return unsubscribe;
  }, []);

  useEffect(() => {
    // ✅ FIX: Load from SQLite (async) instead of loadAll() which reads empty localStorage
    const loadSidebarData = async () => {
      try {
        // ✅ Use DB scores (decay model) not raw evidence count which always hits 100
        const scores = await dataManager.getScores();
        setHealthTraffic({
          overall:   { score: scores.overall,    label: scores.overall < 50 ? 'Needs Work' : scores.overall < 75 ? 'Building' : 'Strong' },
          technical: { score: scores.technical,  label: scores.technical < 50 ? 'Needs Work' : scores.technical < 75 ? 'Building' : 'Strong' },
          teamDev:   { score: scores.leadership, label: scores.leadership < 50 ? 'Needs Work' : scores.leadership < 75 ? 'Building' : 'Strong' },
        });

        // Week stats — fetch evidence separately for recency counts
        const allEvidence = await dataManager.getAllEvidence();
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        const recentEvidence = allEvidence.filter(e => new Date(e.date) >= oneWeekAgo);
        const recentCoaching = recentEvidence.filter(
          e => e.category === 'coaching' || e.category === 'leadership'
        );
        const oneOnesThisWeek = recentEvidence.filter(
          e => e.source === 'onenote' || e.source === 'ai-extracted'
        );
        const oneOnes = oneOnesThisWeek.length > 0
          ? new Set(oneOnesThisWeek.map(e => e.person)).size
          : 0;

        setWeekStats({ evidence: recentEvidence.length, coaching: recentCoaching.length, oneOnes });
      } catch (err) {
        console.error('Sidebar data load failed:', err);
      }
    };

    loadSidebarData();

    // Refresh whenever evidence is saved or scores updated
    const refresh = () => loadSidebarData();
    window.addEventListener('evidence-saved', refresh);
    window.addEventListener('scores-updated', refresh);
    window.addEventListener('data-updated', refresh);
    return () => {
      window.removeEventListener('evidence-saved', refresh);
      window.removeEventListener('scores-updated', refresh);
      window.removeEventListener('data-updated', refresh);
    };
  }, []);

  const handleThemeChange = (newTheme: 'light' | 'dark' | 'system') => setThemeMode(newTheme);

  const handleColorSchemeChange = (schemeId: string) => setColorSchemeById(schemeId);

  const handleQuickAction = (action: string) =>
    window.dispatchEvent(new CustomEvent('navigate', { detail: action }));

  const orderedModules =
    moduleOrder.length > 0
      ? moduleOrder
          .map((id) => ALL_MODULES.find((m) => m.id === id))
          .filter((m): m is (typeof ALL_MODULES)[0] => m !== undefined)
      : ALL_MODULES;

  const border = isDark ? 'border-[#2e3548]' : 'border-[#e2e8f0]';
  const mutedText = isDark ? 'text-slate-500' : 'text-slate-400';
  const bodyText = isDark ? 'text-slate-300' : 'text-slate-600';

  return (
    <div
      className={`w-44 h-screen flex flex-col ${isDark ? 'bg-[#0d1117]' : 'bg-white'} border-r ${border}`}
    >
      {/* ── Header ── */}
      <div className={`px-4 py-3.5 border-b ${border}`}>
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: colorScheme.gradientHex }}
          >
            <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5" aria-hidden>
              <circle cx="10" cy="10" r="7" stroke="white" strokeWidth="1.5" />
              <line x1="10" y1="10" x2="10" y2="3" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="10" y1="10" x2="15" y2="13" stroke="white" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
              <circle cx="10" cy="10" r="1.5" fill="white" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className={`text-sm font-bold leading-none ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
              Compass
            </p>
            <span
              className={`inline-block mt-1 text-[10px] font-medium px-1.5 py-0.5 rounded ${isDark ? 'bg-slate-800 text-slate-500' : 'bg-slate-200 text-slate-500'}`}
            >
              {getFullVersionString()}
            </span>
          </div>
        </div>
      </div>

      {/* ── Navigation ── */}
      <nav className={`py-2 border-b ${border}`}>
        {orderedModules.map((module) => {
          const Icon = module.icon;
          const isActive = activeModule === module.id;
          return (
            <button
              key={module.id}
              onClick={() => onModuleChange(module.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-[13px] font-medium transition-colors duration-150 relative rounded-xl mx-0 ${
                isActive
                  ? isDark
                    ? 'text-white bg-[#1a1f2e]'
                    : 'text-slate-900 bg-[#f1f4f9]'
                  : `${bodyText} hover:${isDark ? 'bg-[#1a1f2e]/60' : 'bg-[#f1f4f9]/70'}`
              }`}
              style={isActive
                ? { borderLeft: `3px solid ${colorScheme.accentHex}`, color: colorScheme.accentHex }
                : { borderLeft: '3px solid transparent' }}
            >
              <Icon className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{module.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ── Health ── */}
      {healthTraffic && (
        <div className={`px-3 py-3 border-b ${border}`}>
          <p className={`label-xs ${mutedText} mb-2.5`}>Health</p>
          <div className="space-y-2">
            {HEALTH_ITEMS.map(({ key, label }) => {
              const traffic = healthTraffic[key];
              const dotColor = trafficToColor(traffic);
              const pct = traffic?.score ?? 0;
              return (
                <div key={key}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: dotColor }}
                      />
                      <span className={`text-xs ${bodyText}`}>{label}</span>
                    </div>
                    <span className="text-xs font-semibold" style={{ color: dotColor }}>
                      {trafficToLabel(traffic)}
                    </span>
                  </div>
                  <div className="progress-bar-track" style={{ height: '4px', backgroundColor: isDark ? '#2e3548' : '#e2e8f0' }}>
                    <div
                      className="progress-bar-fill"
                      style={{ width: `${pct}%`, backgroundColor: dotColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── This Week Stats ── */}
      <div className={`px-3 py-3 border-b ${border}`}>
        <p className={`label-xs ${mutedText} mb-2.5`}>This Week</p>
        <div className="grid grid-cols-3 gap-1">
          {[
            { label: 'Evidence', value: weekStats.evidence, color: getVibrantColor(categoryColors.technical, isVibrantMode) },
            { label: 'Coaching', value: weekStats.coaching, color: getVibrantColor(categoryColors.leadership, isVibrantMode) },
            { label: '1:1s',     value: weekStats.oneOnes,  color: getVibrantColor(statusColors.warning, isVibrantMode) },
          ].map(({ label, value, color }) => (
            <div
              key={label}
              className={`rounded-lg py-2 px-1 text-center ${isDark ? 'bg-[#1a1f2e]' : 'bg-[#f1f4f9]'}`}
            >
              <div className="font-bold text-base leading-none" style={{ color }}>
                {value}
              </div>
              <div className={`text-[9px] mt-1 ${mutedText}`}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Quick Actions ── */}
      <div className={`px-3 py-3 border-b ${border}`}>
        <p className={`label-xs ${mutedText} mb-2.5`}>Quick Actions</p>
        <div className="flex gap-1.5 justify-between">
          {[
            { id: 'evidence', icon: Plus,     path: '/ai-tools/evidence-portfolio', tip: 'Add Evidence' },
            { id: 'agenda',   icon: Brain,    path: '/ai-tools/smart-agenda',       tip: 'Smart Agenda' },
            { id: 'onenote',  icon: FileText, path: '/ai-tools/onenote-generator',  tip: 'OneNote' },
          ].map(({ id, icon: Icon, path, tip }) => (
            <div key={id} className="relative flex-1">
              <button
                onMouseEnter={() => setTooltipId(id)}
                onMouseLeave={() => setTooltipId(null)}
                onClick={() => handleQuickAction(path)}
                className={`w-full flex items-center justify-center p-2 rounded-lg transition-colors duration-150 ${
                  isDark
                    ? 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                    : 'bg-white border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                }`}
                aria-label={tip}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
              {tooltipId === id && (
                <div
                  className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 rounded text-[10px] font-medium whitespace-nowrap z-50 pointer-events-none ${
                    isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-800 text-white'
                  }`}
                >
                  {tip}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── Theme + Colours ── */}
      <div className="px-3 py-3 flex-1 overflow-y-auto space-y-4">
        {/* Theme */}
        <div>
          <p className={`label-xs ${mutedText} mb-2`}>Theme</p>
          <div
            className={`flex rounded-lg overflow-hidden border ${isDark ? 'border-slate-700' : 'border-slate-200'}`}
          >
            {([
              { id: 'dark' as const, icon: Moon, title: 'Dark' },
              { id: 'light' as const, icon: Sun, title: 'Light' },
              { id: 'system' as const, icon: Monitor, title: 'Auto' },
            ] as const).map(({ id, icon: Icon, title }) => {
              const isActive = themeMode === id;
              return (
                <button
                  key={id}
                  onClick={() => handleThemeChange(id)}
                  title={title}
                  className={`flex-1 flex items-center justify-center py-1.5 transition-colors duration-150 ${
                    isActive
                      ? isDark
                        ? 'bg-slate-700 text-slate-100'
                        : 'bg-slate-200 text-slate-900'
                      : isDark
                        ? 'text-slate-500 hover:text-slate-300'
                        : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Colour Swatches */}
        <div>
          <button
            onClick={() => setColorsExpanded(!colorsExpanded)}
            className={`w-full flex items-center justify-between label-xs ${mutedText} hover:opacity-80 transition-opacity py-1`}
          >
            <span>Accent Colour</span>
            <span>{colorsExpanded ? '▲' : '▼'}</span>
          </button>

          {colorsExpanded && (
            <div className="grid grid-cols-6 gap-1.5 mt-2">
              {COLOR_SCHEMES.map((scheme) => {
                const isActive = colorScheme.id === scheme.id;
                return (
                  <button
                    key={scheme.id}
                    onClick={() => handleColorSchemeChange(scheme.id)}
                    title={scheme.id}
                    className="w-5 h-5 rounded-full transition-all duration-150 hover:scale-110 focus:outline-none"
                    style={{
                      backgroundColor: scheme.color,
                      boxShadow: isActive ? `0 0 0 2px white, 0 0 0 4px ${scheme.color}` : 'none',
                      transform: isActive ? 'scale(1.15)' : undefined,
                    }}
                    aria-label={scheme.id}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── User Footer ── */}
      <div className={`px-3 py-3 border-t ${border} flex items-center gap-2`}>
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0"
          style={{ backgroundColor: colorScheme.accentHex }}
        >
          N
        </div>
        <div className="min-w-0">
          <p className={`text-[11px] font-semibold truncate ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            Nitin Dutt Sharma
          </p>
          <p className={`text-[9px] truncate ${mutedText}`}>SRE Manager</p>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
