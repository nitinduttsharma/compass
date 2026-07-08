// src/components/CustomizeLayout.tsx
// v3.0 - Clean, minimal redesign

import React, { useState, useEffect } from 'react';
import { Save, RotateCcw, ChevronUp, ChevronDown, Eye, EyeOff, AlertTriangle, Rocket, Bot, LayoutDashboard, Settings, Zap, Calendar, Target, BookOpen, FileText, Brain, BookMarked, Layout } from 'lucide-react';
import { layoutPreferences } from '../services/layoutPreferences';
import type { LayoutPreferences, ModuleKey } from '../types';
import { useTheme } from '../context/ThemeContext';
import { categoryColors, statusColors } from '../constants/colors';

const MODULE_CONFIGS: Record<ModuleKey, {
  key: ModuleKey;
  title: string;
  Icon: React.ElementType;
  description: string;
  color: string;
  subTabs: Array<{ key: string; title: string; SubIcon: React.ElementType }>;
}> = {
  'execution': {
    key: 'execution',
    title: 'Execution & Delivery',
    Icon: Rocket,
    description: 'Daily actions, week planner, quarterly roadmap',
    color: categoryColors.technical,
    subTabs: [
      { key: 'actions', title: 'Daily Actions', SubIcon: Zap },
      { key: 'week', title: 'Week Planner', SubIcon: Calendar },
      { key: 'roadmap', title: 'Roadmap', SubIcon: Target }
    ]
  },
  'ai': {
    key: 'ai',
    title: 'AI Assistant Tools',
    Icon: Bot,
    description: 'Evidence portfolio, appraisals, promotions, smart agenda, OneNote',
    color: statusColors.success,
    subTabs: [
      { key: 'evidence', title: 'Evidence Portfolio', SubIcon: BookOpen },
      { key: 'appraisal', title: 'Appraisal Generator', SubIcon: FileText },
      { key: 'promotion', title: 'Promotion Builder', SubIcon: Rocket },
      { key: 'agenda', title: 'Smart Agenda', SubIcon: Brain },
      { key: 'onenote', title: 'OneNote Generator', SubIcon: BookMarked }
    ]
  },
  'dashboard': {
    key: 'dashboard',
    title: 'My Leadership Dashboard',
    Icon: LayoutDashboard,
    description: 'Leadership profile, talent development',
    color: categoryColors.leadership,
    subTabs: [
      { key: 'profile', title: 'My Leadership Profile', SubIcon: Target },
      { key: 'talent', title: 'Talent Development', SubIcon: Brain }
    ]
  },
  'system': {
    key: 'system',
    title: 'System & Settings',
    Icon: Settings,
    description: 'People management, privacy, layout, backup, GitLab sync',
    color: categoryColors.strategic,
    subTabs: [
      { key: 'people', title: 'People Management', SubIcon: LayoutDashboard },
      { key: 'privacy', title: 'Privacy & Demo Mode', SubIcon: Eye },
      { key: 'layout', title: 'Customize Layout', SubIcon: Layout },
      { key: 'backup', title: 'Export & Backup', SubIcon: Save },
      { key: 'gitlab', title: 'GitLab Sync', SubIcon: Rocket }
    ]
  }
};

export default function CustomizeLayout() {
  const { isDark } = useTheme();
  const [preferences, setPreferences] = useState<LayoutPreferences>({
    moduleOrder: ['dashboard', 'execution', 'ai', 'system'],
    subTabOrder: {},
    visibility: { modules: {}, tabs: {} }
  });
  const [hasChanges, setHasChanges] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [initialPreferences, setInitialPreferences] = useState<LayoutPreferences | null>(null);

  useEffect(() => {
    const loadPrefs = async () => {
      const prefs = await layoutPreferences.get();
      setPreferences(prefs);
      setInitialPreferences(prefs);
    };
    loadPrefs();
  }, []);

  useEffect(() => {
    if (!initialPreferences) return;
    setHasChanges(JSON.stringify(initialPreferences) !== JSON.stringify(preferences));
  }, [preferences, initialPreferences]);

  const handleSave = async () => {
    await layoutPreferences.save(preferences);
    setHasChanges(false);
    setInitialPreferences(preferences);
    window.dispatchEvent(new CustomEvent('layout-updated', { detail: preferences }));
  };

  const confirmReset = async () => {
    await layoutPreferences.resetToDefault();
    const defaultPrefs = await layoutPreferences.get();
    setPreferences(defaultPrefs);
    setInitialPreferences(defaultPrefs);
    setHasChanges(false);
    setShowResetConfirm(false);
    window.dispatchEvent(new CustomEvent('layout-updated', { detail: defaultPrefs }));
  };

  const moveModule = (moduleKey: ModuleKey, direction: 'up' | 'down') => {
    const currentOrder = [...preferences.moduleOrder];
    const index = currentOrder.indexOf(moduleKey);
    if (direction === 'up' && index > 0) {
      [currentOrder[index], currentOrder[index - 1]] = [currentOrder[index - 1], currentOrder[index]];
    } else if (direction === 'down' && index < currentOrder.length - 1) {
      [currentOrder[index], currentOrder[index + 1]] = [currentOrder[index + 1], currentOrder[index]];
    }
    setPreferences({ ...preferences, moduleOrder: currentOrder });
  };

  const moveSubTab = (moduleKey: ModuleKey, tabKey: string, direction: 'up' | 'down') => {
    const currentOrder = [...(preferences.subTabOrder[moduleKey] || [])];
    const index = currentOrder.indexOf(tabKey);
    if (direction === 'up' && index > 0) {
      [currentOrder[index], currentOrder[index - 1]] = [currentOrder[index - 1], currentOrder[index]];
    } else if (direction === 'down' && index < currentOrder.length - 1) {
      [currentOrder[index], currentOrder[index + 1]] = [currentOrder[index + 1], currentOrder[index]];
    }
    setPreferences({ ...preferences, subTabOrder: { ...preferences.subTabOrder, [moduleKey]: currentOrder } });
  };

  const toggleModuleVisibility = (moduleKey: ModuleKey) => {
    setPreferences({
      ...preferences,
      visibility: {
        ...preferences.visibility,
        modules: { ...preferences.visibility.modules, [moduleKey]: !preferences.visibility.modules[moduleKey] }
      }
    });
  };

  const toggleSubTabVisibility = (moduleKey: ModuleKey, tabKey: string) => {
    setPreferences({
      ...preferences,
      visibility: {
        ...preferences.visibility,
        tabs: { ...preferences.visibility.tabs, [`${moduleKey}-${tabKey}`]: !preferences.visibility.tabs[`${moduleKey}-${tabKey}`] }
      }
    });
  };

  const surfaceCls = isDark ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white/80 border-slate-200/70';
  const dividerCls = isDark ? 'border-slate-700/50' : 'border-slate-100';

  return (
    <div className="space-y-4 max-w-2xl">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className={`text-base font-semibold flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
            <Layout className="w-4 h-4 opacity-60" /> Customize Layout
          </h2>
          <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Reorder modules and tabs, toggle visibility
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasChanges && (
            <button
              onClick={handleSave}
              className="px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition-all flex items-center gap-1.5 shadow-sm"
            >
              <Save className="w-3.5 h-3.5" /> Save
            </button>
          )}
          <button
            onClick={() => setShowResetConfirm(true)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
              isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Module list */}
      <div className={`rounded-xl border overflow-hidden ${surfaceCls}`}>
        {preferences.moduleOrder.map((moduleKey: ModuleKey, index: number) => {
          const config = MODULE_CONFIGS[moduleKey];
          const { Icon } = config;
          const isVisible = preferences.visibility.modules[moduleKey] !== true; // false = visible (default), true = hidden
          const isHidden = preferences.visibility.modules[moduleKey] === true;
          const subTabOrder = preferences.subTabOrder[moduleKey] || config.subTabs.map(t => t.key);

          return (
            <div
              key={moduleKey}
              className={`${index > 0 ? `border-t ${dividerCls}` : ''} ${isHidden ? 'opacity-50' : ''}`}
            >
              {/* Module row */}
              <div className="flex items-center gap-3 px-4 py-3">
                {/* Color accent */}
                <div className="w-0.5 h-8 rounded-full flex-shrink-0" style={{ backgroundColor: config.color }} />

                {/* Reorder */}
                <div className="flex flex-col gap-0.5 flex-shrink-0">
                  <button
                    onClick={() => moveModule(moduleKey, 'up')}
                    disabled={index === 0}
                    className={`transition-colors disabled:opacity-20 disabled:cursor-not-allowed ${isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-400 hover:text-slate-600'}`}
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => moveModule(moduleKey, 'down')}
                    disabled={index === preferences.moduleOrder.length - 1}
                    className={`transition-colors disabled:opacity-20 disabled:cursor-not-allowed ${isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-400 hover:text-slate-600'}`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>

                {/* Icon + info */}
                <Icon className="w-4 h-4 flex-shrink-0" style={{ color: config.color }} />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{config.title}</p>
                  <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{config.description}</p>
                </div>

                {/* Visibility toggle */}
                <button
                  onClick={() => toggleModuleVisibility(moduleKey)}
                  className={`p-1.5 rounded-lg transition-all flex-shrink-0 ${isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-100 text-slate-400'}`}
                  title={isHidden ? 'Show module' : 'Hide module'}
                >
                  {isHidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" style={{ color: config.color }} />}
                </button>
              </div>

              {/* Sub-tabs (only when module visible) */}
              {!isHidden && (
                <div className={`pb-2 px-4 border-t ${dividerCls} ${isDark ? 'bg-slate-900/20' : 'bg-slate-50/60'}`}>
                  {subTabOrder.map((tabKey: string, tabIndex: number) => {
                    const tabConfig = config.subTabs.find(t => t.key === tabKey);
                    if (!tabConfig) return null;
                    const { SubIcon } = tabConfig;
                    const isTabHidden = preferences.visibility.tabs[`${moduleKey}-${tabKey}`] === true;

                    return (
                      <div
                        key={tabKey}
                        className={`flex items-center gap-2 py-1.5 pl-7 ${isTabHidden ? 'opacity-40' : ''}`}
                      >
                        {/* Sub-tab reorder */}
                        <div className="flex gap-0.5 flex-shrink-0">
                          <button
                            onClick={() => moveSubTab(moduleKey, tabKey, 'up')}
                            disabled={tabIndex === 0}
                            className={`transition-colors disabled:opacity-20 disabled:cursor-not-allowed ${isDark ? 'text-slate-500 hover:text-slate-300' : 'text-slate-300 hover:text-slate-500'}`}
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => moveSubTab(moduleKey, tabKey, 'down')}
                            disabled={tabIndex === subTabOrder.length - 1}
                            className={`transition-colors disabled:opacity-20 disabled:cursor-not-allowed ${isDark ? 'text-slate-500 hover:text-slate-300' : 'text-slate-300 hover:text-slate-500'}`}
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <SubIcon className={`w-3.5 h-3.5 flex-shrink-0 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                        <span className={`text-xs flex-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{tabConfig.title}</span>

                        <button
                          onClick={() => toggleSubTabVisibility(moduleKey, tabKey)}
                          className={`p-1 rounded transition-all ${isDark ? 'hover:bg-slate-700 text-slate-500' : 'hover:bg-slate-200 text-slate-400'}`}
                        >
                          {isTabHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Reset confirm modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className={`rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4 border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
            <div className="flex items-start gap-3 mb-4">
              <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-red-500/20 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-red-400" />
              </div>
              <div>
                <h3 className={`text-sm font-semibold mb-1 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>Reset Layout Preferences?</h3>
                <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  All custom ordering and visibility settings will be lost. This cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowResetConfirm(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}
              >
                Cancel
              </button>
              <button
                onClick={confirmReset}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-all flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
