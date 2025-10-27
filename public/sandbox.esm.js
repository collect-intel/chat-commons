// extensions/common/src/themes/geometric.ts
var geometricTheme = {
  id: "geometric",
  name: "Geometric",
  description: "Modern geometric design with morphing shapes and vibrant gradients",
  colors: {
    // Core brand colors (current system)
    primary: "#e72278",
    secondary: "#9013FE",
    accent: "#4A90E2",
    success: "#7ED321",
    warning: "#F5A623",
    error: "#FF6B6B",
    // UI colors
    background: "#ffffff",
    surface: "#fafafa",
    border: "#e5e7eb",
    text: {
      primary: "#333333",
      secondary: "#666666",
      muted: "#9ca3af"
    },
    // State-specific colors
    capsule: {
      unsaved: "linear-gradient(135deg, #e72278, #9013FE)",
      pending: "linear-gradient(135deg, #F5A623, #F8E71C)",
      saved: "linear-gradient(135deg, #7ED321, #50E3C2)",
      error: "linear-gradient(135deg, #FF6B6B, #e72278)"
    },
    dark: {
      background: "#0b0b0d",
      surface: "#141416",
      border: "#2a2b2e",
      text: {
        primary: "#e5e7eb",
        secondary: "#9ca3af",
        muted: "#6b7280"
      }
    }
  },
  styles: {
    borderRadius: {
      small: "6px",
      medium: "12px",
      large: "20px",
      capsule: {
        unsaved: "20% 50% 30% 40%",
        pending: "50%",
        saved: "15%",
        error: "30% 70% 70% 30%"
      }
    },
    animations: {
      duration: "0.4s",
      easing: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      morphing: true,
      particles: true
    },
    fonts: {
      primary: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      weights: {
        normal: 400,
        medium: 500,
        bold: 600
      }
    },
    shadows: {
      small: "0 2px 8px rgba(231, 34, 120, 0.3)",
      medium: "0 4px 16px rgba(231, 34, 120, 0.4)",
      large: "0 8px 24px rgba(231, 34, 120, 0.15)"
    },
    gradients: {
      primary: "linear-gradient(135deg, #e72278, #9013FE)",
      success: "linear-gradient(135deg, #7ED321, #50E3C2)",
      warning: "linear-gradient(135deg, #F5A623, #F8E71C)",
      error: "linear-gradient(135deg, #FF6B6B, #e72278)"
    }
  }
};

// extensions/common/src/themes/retro.ts
var retroTheme = {
  id: "retro",
  name: "Retro",
  description: "Bold 80s/90s inspired design with sharp edges, solid colors, and impactful typography",
  colors: {
    // Using globals.css brand colors
    primary: "#D02970",
    // brand-pink
    secondary: "#3361AC",
    // brand-blue  
    accent: "#FABE04",
    // brand-yellow
    success: "#1EAFB9",
    // brand-teal
    warning: "#FABE04",
    // brand-yellow
    error: "#D02970",
    // brand-pink
    // UI colors - clean, high contrast
    background: "#fafafa",
    surface: "#ffffff",
    border: "#060606",
    // brand-black for sharp borders
    text: {
      primary: "#060606",
      // brand-black
      secondary: "#6b7280",
      muted: "#9ca3af"
    },
    // State-specific colors - solid, no gradients
    capsule: {
      unsaved: "#D02970",
      // solid brand-pink
      pending: "#FABE04",
      // solid brand-yellow
      saved: "#1EAFB9",
      // solid brand-teal
      error: "#D02970"
      // solid brand-pink (same as unsaved for consistency)
    },
    dark: {
      background: "#0f0f10",
      surface: "#17181a",
      border: "#2a2b2e",
      text: {
        primary: "#f5f6f8",
        secondary: "#c0c4cc",
        muted: "#9ca3af"
      }
    }
  },
  styles: {
    borderRadius: {
      small: "0px",
      // Sharp, no rounding
      medium: "2px",
      // Minimal rounding
      large: "4px",
      // Still quite sharp
      capsule: {
        unsaved: "0px",
        // Perfect square
        pending: "2px",
        // Slight rounding
        saved: "4px",
        // Small rounding when saved
        error: "0px"
        // Sharp for attention
      }
    },
    animations: {
      duration: "0.15s",
      // Snappy, not smooth
      easing: "ease-out",
      // Simple easing, no fancy curves
      morphing: false,
      // No morphing - shape changes are instant
      particles: false
      // No particles - too web3
    },
    fonts: {
      primary: '"Courier New", Consolas, "Liberation Mono", Menlo, Courier, monospace',
      // Retro monospace
      weights: {
        normal: 400,
        medium: 600,
        // Bolder for impact
        bold: 800
        // Extra bold for headers
      }
    },
    shadows: {
      small: "2px 2px 0px #060606",
      // Hard drop shadow
      medium: "4px 4px 0px #060606",
      // Bigger hard shadow
      large: "6px 6px 0px #060606"
      // Largest hard shadow
    }
    // No gradients - solid colors only for retro feel
  }
};

// extensions/common/src/themes/minimal.ts
var minimalTheme = {
  id: "minimal",
  name: "Minimal",
  description: "Clean, non-intrusive design that blends seamlessly with existing interfaces",
  colors: {
    // Subtle, muted colors
    primary: "#6b7280",
    // gray-500
    secondary: "#9ca3af",
    // gray-400
    accent: "#d1d5db",
    // gray-300
    success: "#10b981",
    // emerald-500
    warning: "#f59e0b",
    // amber-500
    error: "#ef4444",
    // red-500
    // Very subtle UI colors
    background: "#ffffff",
    surface: "#f9fafb",
    // gray-50
    border: "#e5e7eb",
    // gray-200
    text: {
      primary: "#374151",
      // gray-700
      secondary: "#6b7280",
      // gray-500
      muted: "#9ca3af"
      // gray-400
    },
    // Minimal state colors - subtle but with proper contrast
    capsule: {
      unsaved: "#6b7280",
      // gray-500 - proper contrast
      pending: "#d97706",
      // amber-600 - proper contrast
      saved: "#059669",
      // emerald-600 - proper contrast
      error: "#dc2626"
      // red-600 - proper contrast
    },
    dark: {
      background: "#0b0b0d",
      surface: "#111827",
      // gray-900
      border: "#374151",
      // gray-700
      text: {
        primary: "#e5e7eb",
        // gray-200
        secondary: "#9ca3af",
        muted: "#6b7280"
      }
    }
  },
  styles: {
    borderRadius: {
      small: "3px",
      // Very subtle rounding
      medium: "6px",
      large: "8px",
      capsule: {
        unsaved: "6px",
        // Consistent, subtle rounding
        pending: "6px",
        saved: "6px",
        error: "6px"
      }
    },
    animations: {
      duration: "0.2s",
      // Quick, subtle
      easing: "ease-out",
      // Simple easing
      morphing: false,
      // No morphing - too attention-grabbing
      particles: false
      // No particles - too intrusive
    },
    fonts: {
      primary: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      weights: {
        normal: 400,
        medium: 500,
        // Subtle weight increase
        bold: 600
        // Not too bold
      }
    },
    shadows: {
      small: "0 1px 2px rgba(0, 0, 0, 0.05)",
      // Very subtle
      medium: "0 1px 3px rgba(0, 0, 0, 0.1)",
      // Minimal shadow
      large: "0 4px 6px rgba(0, 0, 0, 0.07)"
      // Barely noticeable
    }
    // No gradients - solid colors only for minimal feel
  }
};

// extensions/common/src/net/api.ts
function getBrowserInstance() {
  try {
    if (typeof browser !== "undefined") return browser;
  } catch {
  }
  try {
    if (typeof chrome !== "undefined") return chrome;
  } catch {
  }
  const g = typeof globalThis !== "undefined" ? globalThis : window;
  return g.browser || g.chrome || window?.browser || window?.chrome;
}

// extensions/common/src/themes/registry.ts
var ThemeRegistryImpl = class {
  constructor() {
    this.themes = {
      geometric: geometricTheme,
      retro: retroTheme,
      minimal: minimalTheme
    };
    this.default = "retro";
    this.currentTheme = null;
    this.listeners = [];
  }
  getCurrentTheme() {
    return this.currentTheme || this.default;
  }
  async setTheme(themeId) {
    if (!this.themes[themeId]) {
      throw new Error(`Theme '${themeId}' not found`);
    }
    this.currentTheme = themeId;
    try {
      const browser2 = getBrowserInstance();
      if (browser2?.storage?.local) {
        await browser2.storage.local.set({ selectedTheme: themeId });
      }
    } catch (error) {
      console.warn("Failed to persist theme selection:", error);
    }
    this.notifyThemeChange(themeId);
  }
  getTheme(themeId) {
    const theme = this.themes[themeId];
    if (!theme) {
      throw new Error(`Theme '${themeId}' not found`);
    }
    return theme;
  }
  getAllThemes() {
    return Object.values(this.themes);
  }
  async loadSavedTheme() {
    try {
      const browser2 = getBrowserInstance();
      if (browser2?.storage?.local) {
        const result = await browser2.storage.local.get("selectedTheme");
        if (result.selectedTheme && this.themes[result.selectedTheme]) {
          this.currentTheme = result.selectedTheme;
        }
      }
    } catch (error) {
      console.warn("Failed to load saved theme:", error);
    }
  }
  onThemeChange(listener) {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }
  notifyThemeChange(themeId) {
    this.listeners.forEach((listener) => {
      try {
        listener(themeId);
      } catch (error) {
        console.error("Theme change listener error:", error);
      }
    });
  }
};
var themeRegistry = new ThemeRegistryImpl();
themeRegistry.loadSavedTheme();

// extensions/common/src/themes/css-generator.ts
function generateThemeCSS(theme) {
  const { colors, styles } = theme;
  return `
    :host {
      /* Theme: ${theme.name} */
      --theme-id: '${theme.id}';
      
      /* Core colors */
      --theme-primary: ${colors.primary};
      --theme-secondary: ${colors.secondary};
      --theme-accent: ${colors.accent};
      --theme-success: ${colors.success};
      --theme-warning: ${colors.warning};
      --theme-error: ${colors.error};
      
      /* UI colors */
      --theme-background: ${colors.background};
      --theme-surface: ${colors.surface};
      --theme-border: ${colors.border};
      --theme-text-primary: ${colors.text.primary};
      --theme-text-secondary: ${colors.text.secondary};
      --theme-text-muted: ${colors.text.muted};
      
      /* Capsule state colors */
      --theme-capsule-unsaved: ${colors.capsule.unsaved};
      --theme-capsule-pending: ${colors.capsule.pending};
      --theme-capsule-saved: ${colors.capsule.saved};
      --theme-capsule-error: ${colors.capsule.error};
      
      /* Border radius */
      --theme-radius-small: ${styles.borderRadius.small};
      --theme-radius-medium: ${styles.borderRadius.medium};
      --theme-radius-large: ${styles.borderRadius.large};
      --theme-radius-capsule-unsaved: ${styles.borderRadius.capsule.unsaved};
      --theme-radius-capsule-pending: ${styles.borderRadius.capsule.pending};
      --theme-radius-capsule-saved: ${styles.borderRadius.capsule.saved};
      --theme-radius-capsule-error: ${styles.borderRadius.capsule.error};
      
      /* Animation */
      --theme-duration: ${styles.animations.duration};
      --theme-easing: ${styles.animations.easing};
      
      /* Typography */
      --theme-font-primary: ${styles.fonts.primary};
      --theme-font-weight-normal: ${styles.fonts.weights.normal};
      --theme-font-weight-medium: ${styles.fonts.weights.medium};
      --theme-font-weight-bold: ${styles.fonts.weights.bold};
      
      /* Shadows */
      --theme-shadow-small: ${styles.shadows.small};
      --theme-shadow-medium: ${styles.shadows.medium};
      --theme-shadow-large: ${styles.shadows.large};
      
      /* Gradients (if available) */
      ${styles.gradients ? `
      --theme-gradient-primary: ${styles.gradients.primary || colors.primary};
      --theme-gradient-success: ${styles.gradients.success || colors.success};
      --theme-gradient-warning: ${styles.gradients.warning || colors.warning};
      --theme-gradient-error: ${styles.gradients.error || colors.error};
      ` : `
      --theme-gradient-primary: ${colors.primary};
      --theme-gradient-success: ${colors.success};
      --theme-gradient-warning: ${colors.warning};
      --theme-gradient-error: ${colors.error};
      `}
      
      /* Feature flags */
      --theme-morphing: ${styles.animations.morphing ? "1" : "0"};
      --theme-particles: ${styles.animations.particles ? "1" : "0"};
    }
    ${colors.dark ? `
    @media (prefers-color-scheme: dark) {
      :host {
        --theme-background: ${colors.dark.background ?? colors.background};
        --theme-surface: ${colors.dark.surface ?? colors.surface};
        --theme-border: ${colors.dark.border ?? colors.border};
        --theme-text-primary: ${colors.dark.text?.primary ?? colors.text.primary};
        --theme-text-secondary: ${colors.dark.text?.secondary ?? colors.text.secondary};
        --theme-text-muted: ${colors.dark.text?.muted ?? colors.text.muted};
      }
    }
    ` : ""}
  `;
}
function generatePopoverCSS(theme) {
  const { colors, styles } = theme;
  if (theme.id === "retro") {
    return `
      .publish-popover {
        background: var(--theme-surface) !important;
        border: 3px solid var(--theme-border) !important;
        border-radius: var(--theme-radius-medium) !important;
        box-shadow: var(--theme-shadow-large) !important;
        font-family: var(--theme-font-primary) !important;
      }
      
      .popover-header h3 {
        font-family: var(--theme-font-primary) !important;
        font-weight: var(--theme-font-weight-bold) !important;
      }
      
      .popover-header p {
        font-family: var(--theme-font-primary) !important;
      }
      
      .publish-popover::before {
        display: none; /* No gradient border for retro */
      }
      
      .annotation-btn {
        border-radius: var(--theme-radius-small) !important;
        background: var(--theme-surface) !important;
        border: 2px solid var(--theme-border) !important;
        font-family: var(--theme-font-primary) !important;
        font-weight: var(--theme-font-weight-medium) !important;
        transition: all var(--theme-duration) var(--theme-easing) !important;
        color: var(--theme-text-primary) !important;
      }
      
      /* Override all the geometric shapes for retro */
      .annotation-btn:nth-child(1),
      .annotation-btn:nth-child(2), 
      .annotation-btn:nth-child(3),
      .annotation-btn:nth-child(4) {
        border-radius: var(--theme-radius-small) !important;
      }
      
      .annotation-btn:hover {
        background: var(--theme-background) !important;
        color: var(--theme-text-primary) !important;
        transform: translate(-2px, -2px) !important;
        box-shadow: 4px 4px 0px var(--theme-border) !important;
      }
      
      .annotation-btn.selected {
        background: var(--theme-primary) !important;
        color: var(--theme-surface) !important;
        transform: translate(-2px, -2px) !important;
        box-shadow: 4px 4px 0px var(--theme-border) !important;
      }
      
      .annotation-btn.selected::before {
        display: none; /* No shimmer for retro */
      }
      
      .confirm-btn {
        background: var(--theme-secondary);
        border-radius: var(--theme-radius-small);
        font-family: var(--theme-font-primary);
        font-weight: var(--theme-font-weight-bold);
        box-shadow: var(--theme-shadow-small);
        transition: all var(--theme-duration) var(--theme-easing);
      }
      
      .confirm-btn:not(:disabled):hover {
        transform: translate(-2px, -2px);
        box-shadow: 4px 4px 0px var(--theme-border);
      }
      
      .confirm-btn::before {
        display: none; /* No slide effect for retro */
      }
      
      /* No special pending animation for retro - keep it simple */
      .capsule-button[data-status="pending"] {
        animation: none !important;
      }
      
      /* Override SVG styling for retro */
      .capsule-button svg {
        stroke-linecap: square !important;
        stroke-linejoin: miter !important;
      }
      
      /* Retro hover effects - no rotation, just translate */
      .capsule-button:hover {
        transform: translate(-2px, -2px) !important;
        box-shadow: 4px 4px 0px ${colors.border} !important;
      }
      
      /* Override the ::before pseudo element for retro */
      .capsule-button::before {
        display: none !important;
      }
    `;
  }
  if (theme.id === "minimal") {
    return `
      /* No special pending animation for minimal - keep it simple */
      .capsule-button[data-status="pending"] {
        animation: none !important;
      }
    `;
  }
  return "";
}

// extensions/common/src/ui/capsule-core.ts
function generateCapsuleCSS() {
  const currentTheme = themeRegistry.getTheme(themeRegistry.getCurrentTheme());
  const themeCSS = generateThemeCSS(currentTheme);
  const popoverCSS = generatePopoverCSS(currentTheme);
  return `
  ${themeCSS}
  
  :host {
    all: initial;
    display: inline-flex;
    align-items: center;
    position: relative;
    --capsule-size: 32px;
    --icon-size: 20px;
    --popover-width: 280px;
    /* Keep host box fixed so internal changes don't shift layout */
    width: var(--capsule-size);
    height: var(--capsule-size);
    /* Allow popover to overflow beyond the host */
    overflow: visible;
    
    /* Use theme variables */
    font-family: var(--theme-font-primary);
  }

  .capsule-button {
    width: var(--capsule-size);
    height: var(--capsule-size);
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    outline: none;
    padding: 0;
    position: relative;
    overflow: hidden;
    
    /* Use theme variables for base styling */
    border-radius: var(--theme-radius-capsule-unsaved);
    background: var(--theme-gradient-primary);
    box-shadow: var(--theme-shadow-small);
    
    /* Use theme transitions */
    transition: all var(--theme-duration) var(--theme-easing);
    transform-origin: center;
  }
  
  .capsule-button::before {
    content: '';
    position: absolute;
    top: -2px;
    left: -2px;
    right: -2px;
    bottom: -2px;
    background: var(--theme-gradient-primary);
    border-radius: inherit;
    z-index: -1;
    opacity: 0;
    transition: opacity calc(var(--theme-duration) * 0.75) ease;
  }
  
  .capsule-button:hover {
    /* Conditional hover effects based on theme */
    transform: scale(1.15) rotate(calc(5deg * var(--theme-morphing, 1)));
    border-radius: var(--theme-radius-medium);
    box-shadow: var(--theme-shadow-medium);
  }
  
  .capsule-button:hover::before {
    opacity: calc(1 * var(--theme-morphing, 1));
    animation: geometric-pulse 2s ease-in-out infinite;
  }

  .capsule-button svg {
    width: var(--icon-size);
    height: var(--icon-size);
    stroke-width: 2.5;
    stroke: white;
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
    filter: drop-shadow(0 1px 2px rgba(0,0,0,0.2));
    transition: all 0.3s ease;
    z-index: 2;
    position: relative;
  }
  
  .brand-icon-overlay {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: calc(var(--icon-size) * 0.7);
    height: calc(var(--icon-size) * 0.7);
    background-image: url('chrome-extension://EXTENSION_ID/icons/icon32.png');
    background-size: contain;
    background-repeat: no-repeat;
    background-position: center;
    opacity: 0.3;
    mix-blend-mode: overlay;
    transition: all 0.3s ease;
    z-index: 1;
  }
  
  .capsule-button[data-status="saved"] .brand-icon-overlay {
    opacity: 0.6;
    transform: translate(-50%, -50%) scale(1.1);
  }

  /* State-specific styling using theme variables */
  .capsule-button[data-status="unsaved"] {
    border-radius: var(--theme-radius-capsule-unsaved);
    background: var(--theme-capsule-unsaved);
    animation: gentle-morph calc(4s * var(--theme-morphing, 1)) ease-in-out infinite;
  }

  .capsule-button[data-status="pending"] {
    cursor: default;
    border-radius: var(--theme-radius-capsule-pending);
    background: var(--theme-capsule-pending);
    animation: pending-spin 2s linear infinite;
  }

  .capsule-button[data-status="saved"] {
    border-radius: var(--theme-radius-capsule-saved);
    background: var(--theme-capsule-saved);
    animation: success-pulse calc(3s * var(--theme-morphing, 1)) ease-in-out infinite;
  }
  
  .capsule-button[data-status="error"] {
    border-radius: var(--theme-radius-capsule-error);
    background: var(--theme-capsule-error);
    animation: error-shake calc(0.5s * var(--theme-morphing, 1)) ease-in-out 3;
  }

  .capsule-button[data-status="saved"] .plus-icon { display: none; }
  .capsule-button[data-status="saved"] .check-icon { display: block; }


  .plus-icon, .check-icon, .spinner-icon {
    transition: opacity 0.3s ease;
  }

  .check-icon { display: none; }
  .spinner-icon { display: none; stroke-dasharray: 56; stroke-dashoffset: 42; transform-origin: 12px 12px; }
  .error-icon { display: none; }

  /* Icon visibility rules per state */
  .capsule-button[data-status="unsaved"] .plus-icon { display: block; }
  .capsule-button[data-status="pending"] .plus-icon { display: none; }
  .capsule-button[data-status="pending"] .spinner-icon { display: block; animation: spin 1s linear infinite; }
  .capsule-button[data-status="saved"] .spinner-icon { display: none; }
  .capsule-button[data-status="saved"] .error-icon { display: none; }
  .capsule-button[data-status="error"] .plus-icon { display: none; }
  .capsule-button[data-status="error"] .spinner-icon { display: none; }
  .capsule-button[data-status="error"] .check-icon { display: none; }
  .capsule-button[data-status="error"] .error-icon { display: block; stroke: #d14343; }

  .publish-popover {
    display: none;
    position: absolute;
    bottom: calc(var(--capsule-size) + 12px);
    left: 50%;
    transform: translateX(-50%);
    width: var(--popover-width);
    
    /* Default popover styling - can be overridden by theme */
    background: linear-gradient(135deg, var(--theme-surface) 0%, var(--theme-background) 100%);
    border-radius: var(--theme-radius-large);
    box-shadow: var(--theme-shadow-large);
    border: 2px solid transparent;
    background-clip: padding-box;
    
    position: relative;
    padding: 20px;
    z-index: 9999;
    font-family: var(--theme-font-primary);
    text-align: left;
    color: var(--theme-text-primary);
    opacity: 0;
    transform: translate(-50%, 15px) scale(0.95);
    transition: all var(--theme-duration) var(--theme-easing);
  }
  
  .publish-popover::before {
    content: '';
    position: absolute;
    top: -2px;
    left: -2px;
    right: -2px;
    bottom: -2px;
    background: var(--theme-gradient-primary);
    border-radius: calc(var(--theme-radius-large) + 2px);
    z-index: -1;
  }

  .publish-popover.visible {
    display: block;
    opacity: 1;
    transform: translate(-50%, 0) scale(1);
  }

  .popover-header h3 {
    margin: 0 0 4px;
    font-size: 16px;
    font-weight: 600;
  }
  .popover-header p {
    margin: 0 0 16px;
    font-size: 14px;
    color: var(--theme-text-secondary);
  }

  .annotation-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-bottom: 16px;
  }

  .annotation-btn {
    width: 100%;
    padding: 12px 10px;
    font-size: 13px;
    font-weight: 500;
    color: var(--theme-text-primary);
    background: linear-gradient(135deg, #f9f9f9 0%, #f0f0f0 100%);
    border: 2px solid transparent;
    cursor: pointer;
    text-align: left;
    position: relative;
    overflow: hidden;
    
    /* Geometric button shapes */
    transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  
  /* Individual geometric shapes for each annotation */
  .annotation-btn:nth-child(1) { border-radius: 12px 4px 12px 4px; } /* Insightful */
  .annotation-btn:nth-child(2) { border-radius: 4px 12px 4px 12px; } /* Surprising */
  .annotation-btn:nth-child(3) { border-radius: 8px 8px 16px 2px; }  /* Flawed */
  .annotation-btn:nth-child(4) { border-radius: 2px 16px 8px 8px; }  /* Biased */

  .annotation-btn:hover {
    transform: translateY(-2px) scale(1.02);
    background: linear-gradient(135deg, #ffffff 0%, #f5f5f5 100%);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }

  .annotation-btn.selected {
    background: var(--gradient-primary);
    color: white;
    font-weight: 600;
    transform: scale(1.05);
    box-shadow: 0 6px 16px rgba(231, 34, 120, 0.3);
  }
  
  .annotation-btn.selected::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(45deg, transparent 30%, rgba(255,255,255,0.2) 50%, transparent 70%);
    animation: shimmer 2s ease-in-out infinite;
  }
  
  @keyframes shimmer {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }

  .popover-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 12px;
    border-top: 1px solid #eee;
  }

  .disclaimer {
    font-size: 12px;
    color: var(--theme-text-secondary);
  }

  .confirm-btn {
    padding: 10px 16px;
    font-size: 13px;
    font-weight: 600;
    border-radius: 8px 16px 8px 16px;
    background: var(--gradient-primary);
    color: white;
    border: none;
    cursor: pointer;
    position: relative;
    overflow: hidden;
    transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  
  .confirm-btn::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
    transition: left 0.5s ease;
  }
  
  .confirm-btn:disabled {
    background: linear-gradient(135deg, #ccc, #bbb);
    cursor: not-allowed;
    transform: none;
  }
  
  .confirm-btn:not(:disabled):hover {
    transform: translateY(-2px) scale(1.05);
    box-shadow: 0 6px 20px rgba(231, 34, 120, 0.4);
  }
  
  .confirm-btn:not(:disabled):hover::before {
    left: 100%;
  }

  /* Funky geometric animations */
  @keyframes gentle-morph {
    0%, 100% { border-radius: 20% 50% 30% 40%; }
    25% { border-radius: 40% 30% 50% 20%; }
    50% { border-radius: 30% 40% 20% 50%; }
    75% { border-radius: 50% 20% 40% 30%; }
  }
  
  @keyframes pending-spin {
    0% { transform: rotate(0deg) scale(1); }
    50% { transform: rotate(180deg) scale(1.05); }
    100% { transform: rotate(360deg) scale(1); }
  }
  
  @keyframes success-pulse {
    0%, 100% { transform: scale(1); box-shadow: 0 2px 8px rgba(126, 211, 33, 0.3); }
    50% { transform: scale(1.05); box-shadow: 0 4px 16px rgba(126, 211, 33, 0.5); }
  }
  
  @keyframes error-shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-2px); }
    75% { transform: translateX(2px); }
  }
  
  @keyframes geometric-pulse {
    0%, 100% { opacity: 0.3; transform: scale(1); }
    50% { opacity: 0.6; transform: scale(1.1); }
  }
  
  @keyframes particle-burst {
    0% { opacity: 1; transform: scale(0) rotate(0deg); }
    50% { opacity: 0.8; transform: scale(1.2) rotate(180deg); }
    100% { opacity: 0; transform: scale(0.5) rotate(360deg); }
  }
  
  /* Legacy spin for compatibility */
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  
  ${popoverCSS}
  `;
}
var ANNOTATIONS = [
  { label: "\u{1F4A1} Insightful", value: "like" },
  { label: "\u{1F389} Surprising", value: "surprising" },
  { label: "\u{1F41E} Flawed", value: "flawed" },
  { label: "\u2696\uFE0F Biased", value: "biased" }
];
var activePopover = null;
function createShadowRoot(container) {
  if (container.shadowRoot) return container.shadowRoot;
  const shadowRoot = container.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  shadowRoot.appendChild(style);
  return shadowRoot;
}
function renderCapsule(container, turnIndex, status, urlToRender, callbacks) {
  const shadowRoot = createShadowRoot(container);
  const updateTheme = () => {
    shadowRoot.querySelector("style").textContent = generateCapsuleCSS();
  };
  updateTheme();
  const unsubscribe = themeRegistry.onThemeChange(() => {
    updateTheme();
  });
  container._themeUnsubscribe = unsubscribe;
  let capsuleButton = shadowRoot.querySelector(".capsule-button");
  let popover = shadowRoot.querySelector(".publish-popover");
  let portal = null;
  if (!capsuleButton) {
    const wrapper = document.createElement("div");
    wrapper.style.position = "relative";
    wrapper.style.display = "inline-block";
    wrapper.style.width = "var(--capsule-size)";
    wrapper.style.height = "var(--capsule-size)";
    wrapper.style.overflow = "visible";
    capsuleButton = document.createElement("button");
    capsuleButton.className = "capsule-button";
    capsuleButton.title = "Add to Library";
    capsuleButton.innerHTML = `
      <svg viewBox="0 0 24 24" class="capsule-icon">
        <path class="plus-icon" d="M12 5v14m-7-7h14" />
        <path class="check-icon" d="M20 6L9 17l-5-5" />
        <path class="spinner-icon" d="M12 3a9 9 0 1 0 9 9" />
        <path class="error-icon" d="M12 8v5m0 3h.01" />
      </svg>
      <div class="brand-icon-overlay"></div>
    `;
    wrapper.appendChild(capsuleButton);
    shadowRoot.appendChild(wrapper);
  }
  capsuleButton.setAttribute("data-status", status);
  capsuleButton.onclick = (e) => {
    e.stopPropagation();
    const currentStatus = capsuleButton.getAttribute("data-status");
    if (currentStatus === "saved" && urlToRender) {
      window.open(urlToRender, "_blank");
    } else if (currentStatus !== "pending") {
      if (portal) closePopover();
      else openPopover();
    }
  };
  switch (status) {
    case "pending":
      capsuleButton.title = "Adding...";
      break;
    case "saved":
      capsuleButton.title = "View in Library";
      break;
    case "error":
      capsuleButton.title = "Contribution failed. Click to retry.";
      break;
    default:
      capsuleButton.title = "Add to Library";
  }
  capsuleButton.disabled = status === "pending";
  const closePopover = () => {
    try {
      if (portal) portal.destroy();
    } catch {
    }
    portal = null;
    document.removeEventListener("click", closePopover, true);
    window.removeEventListener("scroll", handleReposition, true);
    window.removeEventListener("resize", handleReposition, true);
    activePopover = null;
  };
  const handleReposition = () => {
    try {
      portal?.updatePosition();
    } catch {
    }
  };
  function openPortalPopover() {
    const currentTheme = themeRegistry.getTheme(themeRegistry.getCurrentTheme());
    const root = document.createElement("div");
    Object.assign(root.style, {
      position: "fixed",
      left: "0px",
      top: "0px",
      zIndex: "2147483647",
      pointerEvents: "none"
    });
    root.id = "captures-popover-portal";
    document.body.appendChild(root);
    const sh = root.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    const themeCSS = generateThemeCSS(currentTheme);
    const themedPopoverCSS = generatePopoverCSS(currentTheme);
    style.textContent = `
      ${themeCSS}
      :host{ color-scheme: light dark; }
      .publish-popover {
        background: linear-gradient(135deg, var(--theme-surface) 0%, var(--theme-background) 100%);
        border-radius: var(--theme-radius-large);
        box-shadow: var(--theme-shadow-large);
        border: 2px solid transparent;
        background-clip: padding-box;
        position: relative;
        padding: 20px;
        font-family: var(--theme-font-primary);
        text-align: left;
        color: var(--theme-text-primary);
        opacity: 0;
        transform: translateY(15px) scale(0.95);
        transition: all var(--theme-duration) var(--theme-easing);
        width: var(--popover-width);
        pointer-events: auto;
      }
      @media (prefers-color-scheme: dark) {
        :host {
          /* Fallback dark palette if current theme is light */
          --theme-background: #0b0b0d;
          --theme-surface: #141416;
          --theme-text-primary: #e5e7eb;
          --theme-text-secondary: #9ca3af;
          --theme-shadow-large: 0 16px 40px rgba(0,0,0,0.5);
        }
        .publish-popover { border-color: rgba(255,255,255,0.06); }
      }
      .publish-popover.visible { opacity: 1; transform: translateY(0) scale(1); }
      .popover-header h3 { margin: 0 0 4px; font-size: 16px; font-weight: 600; }
      .popover-header p { margin: 0 0 16px; font-size: 14px; color: var(--theme-text-secondary); }
      .annotation-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 16px; }
      .annotation-btn { width: 100%; padding: 12px 10px; font-size: 13px; font-weight: 500; background: var(--theme-surface); border: 1px solid var(--theme-border); color: var(--theme-text-primary); cursor: pointer; text-align: left; position: relative; overflow: hidden; transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); -webkit-appearance: none; appearance: none; }
      .annotation-btn:not(.selected) { color: var(--theme-text-primary) !important; }
      .annotation-btn:nth-child(1) { border-radius: 12px 4px 12px 4px; }
      .annotation-btn:nth-child(2) { border-radius: 4px 12px 4px 12px; }
      .annotation-btn:nth-child(3) { border-radius: 8px 8px 16px 2px; }
      .annotation-btn:nth-child(4) { border-radius: 2px 16px 8px 8px; }
      .annotation-btn:hover { transform: translateY(-2px) scale(1.02); background: var(--theme-background); box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1); }
      .annotation-btn.selected { background: var(--gradient-primary); color: #ffffff !important; font-weight: 600; transform: scale(1.05); box-shadow: 0 6px 16px rgba(231, 34, 120, 0.3); }
      .annotation-btn.selected::before { content: ''; position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: linear-gradient(45deg, transparent 30%, rgba(255,255,255,0.2) 50%, transparent 70%); animation: shimmer 2s ease-in-out infinite; }
      @keyframes shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
      .popover-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 12px; border-top: 1px solid #eee; }
      .disclaimer { font-size: 12px; color: var(--theme-text-secondary); }
      .confirm-btn { padding: 10px 16px; font-size: 13px; font-weight: 600; border-radius: 8px 16px 8px 16px; background: var(--gradient-primary); color: white; border: none; cursor: pointer; position: relative; overflow: hidden; transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
      .confirm-btn::before { content: ''; position: absolute; top: 0; left: -100%; width: 100%; height: 100%; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent); transition: left 0.5s ease; }
      .confirm-btn:disabled { background: linear-gradient(135deg, #ccc, #bbb); cursor: not-allowed; transform: none; }
      .confirm-btn:not(:disabled):hover { transform: translateY(-2px) scale(1.05); box-shadow: 0 6px 20px rgba(231, 34, 120, 0.4); }
      .confirm-btn:not(:disabled):hover::before { left: 100%; }
      ${themedPopoverCSS}
    `;
    sh.appendChild(style);
    const pop = document.createElement("div");
    pop.className = "publish-popover";
    sh.appendChild(pop);
    const updatePosition = () => {
      try {
        const rect = capsuleButton.getBoundingClientRect();
        const w = pop.offsetWidth || 280;
        const h = pop.offsetHeight || 180;
        let left = Math.round(rect.left + rect.width / 2 - w / 2);
        left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
        let top = Math.round(rect.top - 12 - h);
        if (top < 8) top = Math.round(rect.bottom + 12);
        root.style.left = `${left}px`;
        root.style.top = `${top}px`;
      } catch {
      }
    };
    const destroy = () => {
      try {
        root.remove();
      } catch {
      }
    };
    portal = { root, shadow: sh, popover: pop, updatePosition, destroy };
    requestAnimationFrame(() => {
      updatePosition();
      pop.classList.add("visible");
    });
  }
  const openPopover = () => {
    if (activePopover && activePopover.turnIndex !== turnIndex) {
      activePopover.close();
    }
    if (!portal) openPortalPopover();
    popover = portal.popover;
    renderPopoverContent();
    setTimeout(() => {
      document.addEventListener("click", closePopover, true);
      window.addEventListener("scroll", handleReposition, true);
      window.addEventListener("resize", handleReposition, true);
    }, 0);
    activePopover = { turnIndex, close: closePopover };
  };
  const renderPopoverContent = () => {
    let selectedAnnotation = null;
    popover.innerHTML = `
      <div class="popover-header">
        <h3>Add to the Public Library</h3>
        <p>Select a reason to share this turn.</p>
      </div>
      <div class="annotation-grid">
        ${ANNOTATIONS.map((a) => `<button class="annotation-btn" data-value="${a.value}">${a.label}</button>`).join("")}
      </div>
      <div class="popover-footer">
        <span class="disclaimer">\u{1F513} Publicly shared</span>
        <button class="confirm-btn" disabled>Add to Library</button>
      </div>
    `;
    popover.addEventListener("click", (e) => e.stopPropagation());
    const confirmBtn = popover.querySelector(".confirm-btn");
    const annotationBtns = popover.querySelectorAll(".annotation-btn");
    annotationBtns.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        annotationBtns.forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
        selectedAnnotation = btn.dataset.value;
        confirmBtn.disabled = false;
      });
    });
    confirmBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (selectedAnnotation) {
        callbacks.onPublish(turnIndex, selectedAnnotation);
        closePopover();
      }
    });
  };
}

// extensions/common/src/ui/indicator.ts
function getIndicatorBaseStyle() {
  const currentTheme = themeRegistry.getTheme(themeRegistry.getCurrentTheme());
  return `
    all: initial;
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-family: ${currentTheme.styles.fonts.primary};
    font-size: 14px;
    font-weight: ${currentTheme.styles.fonts.weights.medium};
    padding: 8px 12px;
    border-radius: ${currentTheme.styles.borderRadius.medium};
    transition: all ${currentTheme.styles.animations.duration} ${currentTheme.styles.animations.easing};
    opacity: 0;
    transform: translateY(-10px);
  `;
}
var indicatorSpinnerStyle = `
  content: '';
  display: block;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-top-color: white;
  border-radius: 50%;
  animation: captures-spin 1s linear infinite;
`;
async function updateStatusIndicator(state, message) {
  try {
    console.log("Chat Commons: updateStatusIndicator called with state:", state, "message:", message);
  } catch {
  }
  const target = document.querySelector("#conversation-header-actions");
  if (!target) return;
  let indicator = document.getElementById("captures-status-indicator");
  if (state === "hidden") {
    if (indicator) {
      indicator.style.opacity = "0";
      indicator.style.transform = "translateY(-10px)";
    }
    return;
  }
  if (!indicator) {
    indicator = document.createElement("div");
    indicator.id = "captures-status-indicator";
    indicator.setAttribute("aria-live", "polite");
    target.insertBefore(indicator, target.firstChild);
  }
  indicator.style.cssText = getIndicatorBaseStyle();
  let iconHtml = "";
  const currentTheme = themeRegistry.getTheme(themeRegistry.getCurrentTheme());
  if (state === "initializing") {
    indicator.style.backgroundColor = currentTheme.colors.background;
    indicator.style.color = currentTheme.colors.primary;
    indicator.style.border = `1px solid ${currentTheme.colors.primary}`;
    message = message || "Initializing\u2026";
  } else if (state === "syncing") {
    indicator.style.backgroundColor = currentTheme.colors.warning;
    indicator.style.color = "white";
    indicator.style.border = "none";
    iconHtml = `<div style="${indicatorSpinnerStyle}"></div>`;
    message = message || "Syncing...";
  } else if (state === "success") {
    indicator.style.backgroundColor = currentTheme.colors.success;
    indicator.style.color = "white";
    indicator.style.border = "none";
    iconHtml = '<span style="font-weight:700;">\u2713</span>';
    message = message || "Saved";
  } else if (state === "error") {
    indicator.style.backgroundColor = currentTheme.colors.error;
    indicator.style.color = "white";
    indicator.style.border = "none";
    message = message || "Error";
  } else if (state === "enabled") {
    indicator.style.backgroundColor = currentTheme.colors.primary;
    indicator.style.color = "white";
    indicator.style.border = "none";
    message = message || "Auto-save Currently Enabled";
  } else if (state === "disabled") {
    indicator.style.backgroundColor = "transparent";
    indicator.style.color = currentTheme.colors.primary;
    indicator.style.border = `2px solid ${currentTheme.colors.primary}`;
    message = message || "Auto-save Currently Disabled";
  }
  if (currentTheme.id === "retro") {
    indicator.style.boxShadow = currentTheme.styles.shadows.small;
  }
  const convUrl = indicator.getAttribute("data-conversation-url");
  const linkHtml = convUrl ? ` <a href="${convUrl}" target="_blank" rel="noopener noreferrer" style="font-family:inherit;color:inherit;text-decoration:underline;cursor:pointer;margin-left:6px;">View</a>` : "";
  indicator.innerHTML = `${iconHtml}<span>${message || ""}</span>${linkHtml}`;
  indicator.style.opacity = "1";
  indicator.style.transform = "translateY(0)";
}

// extensions/common/src/ui/capture-link.ts
function generateCaptureLinkCSS() {
  const currentTheme = themeRegistry.getTheme(themeRegistry.getCurrentTheme());
  const themeCSS = generateThemeCSS(currentTheme);
  return `
    ${themeCSS}
    :host {
      all: initial;
      display: inline-flex;
      align-items: center;
      position: relative;
      font-family: var(--theme-font-primary);
    }
    .capture-button {
      background: var(--theme-capsule-unsaved);
      border: none;
      color: white;
      font-weight: 600;
      font-size: 14px;
      border-radius: var(--theme-radius-large);
      padding: 6px 12px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      transition: all var(--theme-duration) var(--theme-easing);
      box-shadow: var(--theme-shadow-small);
    }
    .capture-button:hover {
      transform: scale(1.05);
      box-shadow: var(--theme-shadow-medium);
      background: var(--theme-gradient-primary);
    }
    .capture-button svg {
      width: 16px;
      height: 16px;
      stroke: white;
      stroke-width: 2;
    }
  `;
}
function createShadowRoot2(container) {
  if (container.shadowRoot) return container.shadowRoot;
  const shadowRoot = container.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  shadowRoot.appendChild(style);
  return shadowRoot;
}
function renderCaptureLink(container, callbacks) {
  const shadowRoot = createShadowRoot2(container);
  const updateTheme = () => {
    shadowRoot.querySelector("style").textContent = generateCaptureLinkCSS();
  };
  updateTheme();
  const unsubscribe = themeRegistry.onThemeChange(() => {
    updateTheme();
  });
  container._themeUnsubscribe = unsubscribe;
  let captureButton = shadowRoot.querySelector(".capture-button");
  if (!captureButton) {
    captureButton = document.createElement("button");
    captureButton.className = "capture-button";
    captureButton.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-link"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.72"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.72-1.72"/></svg>
      <span>Capture</span>
    `;
    shadowRoot.appendChild(captureButton);
  }
  captureButton.onclick = (e) => {
    e.stopPropagation();
    callbacks.onCapture();
  };
}
export {
  renderCapsule,
  renderCaptureLink,
  themeRegistry,
  updateStatusIndicator
};
//# sourceMappingURL=sandbox.esm.js.map
