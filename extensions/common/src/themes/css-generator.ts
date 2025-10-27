import type { Theme } from './index';

export function generateThemeCSS(theme: Theme): string {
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
      --theme-morphing: ${styles.animations.morphing ? '1' : '0'};
      --theme-particles: ${styles.animations.particles ? '1' : '0'};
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
    ` : ''}
  `;
}

export function generatePopoverCSS(theme: Theme): string {
  const { colors, styles } = theme;
  
  // Different popover styles based on theme
  if (theme.id === 'retro') {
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
  
  if (theme.id === 'minimal') {
    return `
      /* No special pending animation for minimal - keep it simple */
      .capsule-button[data-status="pending"] {
        animation: none !important;
      }
    `;
  }
  
  // Default (geometric) popover styles
  return '';
}
