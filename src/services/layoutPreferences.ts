// src/services/layoutPreferences.ts
// v2.5.0 - Uses SQLite via dataManager (no localStorage)

import type { LayoutPreferences } from '../types';
import { dataManager } from './dataManager';

const DEFAULT_PREFERENCES: LayoutPreferences = {
  moduleOrder: ['dashboard', 'execution', 'ai', 'system'],
  subTabOrder: {
    dashboard: ['command', 'talent', 'profile'],
    execution: ['daily', 'week', 'operational', 'roadmap'],
    ai: ['evidence', 'appraisal', 'promotion', 'agenda', 'onenote', 'onenote-viewer', 'communication', 'prompt-library', 'platform-knowledge'],
    system: ['people', 'privacy', 'layout', 'export', 'gitlab']
  },
  visibility: {
    modules: {
      dashboard: true,
      execution: true,
      ai: true,
      system: true
    },
    tabs: {}
  }
};

/**
 * Load layout preferences from SQLite (async)
 */
export const loadLayoutPreferences = async (): Promise<LayoutPreferences> => {
  try {
    const prefs = await dataManager.getLayoutPreferences();
    console.log('📂 Loaded from SQLite:', prefs);

    // Merge with defaults to handle any missing keys
    return {
      ...DEFAULT_PREFERENCES,
      ...prefs,
      subTabOrder: {
        ...DEFAULT_PREFERENCES.subTabOrder,
        ...(prefs.subTabOrder || {})
      },
      visibility: {
        modules: {
          ...DEFAULT_PREFERENCES.visibility.modules,
          ...(prefs.visibility?.modules || {})
        },
        tabs: {
          ...(prefs.visibility?.tabs || {})
        }
      }
    };
  } catch (error) {
    console.error('Failed to load layout preferences:', error);
    console.log('📂 Using default preferences');
    return DEFAULT_PREFERENCES;
  }
};

/**
 * Save layout preferences to SQLite
 */
export const saveLayoutPreferences = async (prefs: LayoutPreferences): Promise<void> => {
  await dataManager.saveLayoutPreferences(prefs);
  window.dispatchEvent(new CustomEvent('layout-updated'));
};

/**
 * Get module order (async)
 */
export const getModuleOrder = async (): Promise<string[]> => {
  const prefs = await loadLayoutPreferences();
  return prefs.moduleOrder;
};

/**
 * Get visible modules (async)
 */
export const getVisibleModules = async (): Promise<string[]> => {
  const prefs = await loadLayoutPreferences();
  return prefs.moduleOrder.filter(id => prefs.visibility.modules[id] !== false);
};

/**
 * Get sub-tab order for a specific module (async)
 */
export const getSubTabOrder = async (moduleId: string): Promise<string[]> => {
  const prefs = await loadLayoutPreferences();
  const order = prefs.subTabOrder[moduleId] || DEFAULT_PREFERENCES.subTabOrder[moduleId] || [];
  console.log(`📂 getSubTabOrder("${moduleId}"):`, order);
  return order;
};

/**
 * Check if a module is visible (async)
 */
export const isModuleVisible = async (moduleId: string): Promise<boolean> => {
  const prefs = await loadLayoutPreferences();
  return prefs.visibility.modules[moduleId] !== false;
};

/**
 * Listen for layout changes
 */
export const onLayoutChange = (callback: () => void): (() => void) => {
  const handler = () => callback();
  window.addEventListener('layout-updated', handler);
  return () => window.removeEventListener('layout-updated', handler);
};

/**
 * Helper object for cleaner usage in components
 */
export const layoutPreferences = {
  get: loadLayoutPreferences,
  getModuleOrder,
  getVisibleModules,
  getSubTabOrder,
  isModuleVisible,
  onChange: onLayoutChange,

  save: async (prefs: LayoutPreferences) => {
    await saveLayoutPreferences(prefs);
  },

  resetToDefault: async () => {
    await saveLayoutPreferences(DEFAULT_PREFERENCES);
  }
};