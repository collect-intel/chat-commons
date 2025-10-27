export type ThemeId = 'geometric' | 'retro' | 'minimal';

export interface ThemeColors {
  // Core brand colors
  primary: string;
  secondary: string;
  accent: string;
  success: string;
  warning: string;
  error: string;
  
  // UI colors
  background: string;
  surface: string;
  border: string;
  text: {
    primary: string;
    secondary: string;
    muted: string;
  };
  
  // State-specific colors
  capsule: {
    unsaved: string;
    pending: string;
    saved: string;
    error: string;
  };

  /** Optional dark-mode overrides */
  dark?: {
    background?: string;
    surface?: string;
    border?: string;
    text?: {
      primary?: string;
      secondary?: string;
      muted?: string;
    };
  };
}

export interface ThemeStyles {
  // Visual characteristics
  borderRadius: {
    small: string;
    medium: string;
    large: string;
    capsule: {
      unsaved: string;
      pending: string;
      saved: string;
      error: string;
    };
  };
  
  // Animation preferences
  animations: {
    duration: string;
    easing: string;
    morphing: boolean;
    particles: boolean;
  };
  
  // Typography
  fonts: {
    primary: string;
    weights: {
      normal: number;
      medium: number;
      bold: number;
    };
  };
  
  // Effects
  shadows: {
    small: string;
    medium: string;
    large: string;
  };
  
  gradients?: {
    primary?: string;
    success?: string;
    warning?: string;
    error?: string;
  };
}

export interface Theme {
  id: ThemeId;
  name: string;
  description: string;
  colors: ThemeColors;
  styles: ThemeStyles;
}

export interface ThemeRegistry {
  themes: Record<ThemeId, Theme>;
  default: ThemeId;
  getCurrentTheme(): ThemeId;
  setTheme(themeId: ThemeId): Promise<void>;
  getTheme(themeId: ThemeId): Theme;
  getAllThemes(): Theme[];
}
