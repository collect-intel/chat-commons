import type { Theme, ThemeId, ThemeRegistry } from './index';
import { geometricTheme } from './geometric';
import { retroTheme } from './retro';
import { minimalTheme } from './minimal';
import { getBrowserInstance } from '../net/api';

class ThemeRegistryImpl implements ThemeRegistry {
  themes: Record<ThemeId, Theme> = {
    geometric: geometricTheme,
    retro: retroTheme,
    minimal: minimalTheme,
  };
  
  default: ThemeId = 'retro';
  private currentTheme: ThemeId | null = null;

  getCurrentTheme(): ThemeId {
    return this.currentTheme || this.default;
  }

  async setTheme(themeId: ThemeId): Promise<void> {
    if (!this.themes[themeId]) {
      throw new Error(`Theme '${themeId}' not found`);
    }
    
    this.currentTheme = themeId;
    
    // Persist to extension storage
    try {
      const browser = getBrowserInstance();
      if (browser?.storage?.local) {
        await browser.storage.local.set({ selectedTheme: themeId });
      }
    } catch (error) {
      console.warn('Failed to persist theme selection:', error);
    }
    
    // Notify listeners
    this.notifyThemeChange(themeId);
  }

  getTheme(themeId: ThemeId): Theme {
    const theme = this.themes[themeId];
    if (!theme) {
      throw new Error(`Theme '${themeId}' not found`);
    }
    return theme;
  }

  getAllThemes(): Theme[] {
    return Object.values(this.themes);
  }

  async loadSavedTheme(): Promise<void> {
    try {
      const browser = getBrowserInstance();
      if (browser?.storage?.local) {
        const result = await browser.storage.local.get('selectedTheme');
        if (result.selectedTheme && this.themes[result.selectedTheme as ThemeId]) {
          this.currentTheme = result.selectedTheme as ThemeId;
        }
      }
    } catch (error) {
      console.warn('Failed to load saved theme:', error);
    }
  }

  private listeners: Array<(themeId: ThemeId) => void> = [];

  onThemeChange(listener: (themeId: ThemeId) => void): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  private notifyThemeChange(themeId: ThemeId): void {
    this.listeners.forEach(listener => {
      try {
        listener(themeId);
      } catch (error) {
        console.error('Theme change listener error:', error);
      }
    });
  }
}

export const themeRegistry = new ThemeRegistryImpl();

// Auto-load saved theme on module import
themeRegistry.loadSavedTheme();
