// src/services/settingsManager.ts
// v2.5.0 - Uses SQLite via dataManager (no localStorage)

import { dataManager } from './dataManager';

class SettingsManager {
  private initialized: boolean = false;

  async initialize(): Promise<void> {
    if (this.initialized) {
      console.log('⚠️ Settings manager already initialized');
      return;
    }

    // Ensure dataManager is initialized first
    await dataManager.initialize();

    this.initialized = true;
    console.log('✅ Settings manager initialized (using SQLite)');
  }

  private async ensureInitialized(): Promise<void> {
    if (!this.initialized) {
      console.log('⚠️ Settings manager not initialized, initializing now...');
      await this.initialize();
    }
  }

  async getPrivacySettings(): Promise<any> {
    await this.ensureInitialized();

    try {
      // Use dataManager to get from SQLite
      const settings = await dataManager.getPrivacySettings();
      return settings;
    } catch (error) {
      console.error('❌ Failed to load privacy settings:', error);
      return {
        enabled: false,
        visiblePeople: [],
        hideEvidenceForHidden: true
      };
    }
  }

  async savePrivacySettings(settings: any): Promise<void> {
    await this.ensureInitialized();

    try {
      // Use dataManager to save to SQLite
      await dataManager.savePrivacySettings(settings);
      console.log('✅ Privacy settings saved to SQLite');
    } catch (error) {
      console.error('❌ Failed to save privacy settings:', error);
      throw error;
    }
  }

  async getLastViewedModule(): Promise<string | null> {
    await this.ensureInitialized();

    try {
      // Use app_settings table
      const value = await dataManager.getSetting('last_viewed_module');
      return value;
    } catch (error) {
      console.error('❌ Failed to load last module:', error);
      return null;
    }
  }

  async saveLastViewedModule(moduleId: string): Promise<void> {
    await this.ensureInitialized();

    try {
      await dataManager.setSetting('last_viewed_module', moduleId);
    } catch (error) {
      console.error('❌ Failed to save last module:', error);
      // Don't throw - not critical
    }
  }

  async getTheme(): Promise<string> {
    await this.ensureInitialized();

    try {
      const value = await dataManager.getSetting('theme');
      return value || 'dark';
    } catch (error) {
      return 'dark';
    }
  }

  async saveTheme(theme: string): Promise<void> {
    await this.ensureInitialized();
    await dataManager.setSetting('theme', theme);
  }

  async getColorScheme(): Promise<string> {
    await this.ensureInitialized();

    try {
      const value = await dataManager.getSetting('color_scheme');
      return value || 'purple';
    } catch (error) {
      return 'purple';
    }
  }

  async saveColorScheme(scheme: string): Promise<void> {
    await this.ensureInitialized();
    await dataManager.setSetting('color_scheme', scheme);
  }
}

export const settingsManager = new SettingsManager();