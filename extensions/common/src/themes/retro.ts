import type { Theme } from './index';

export const retroTheme: Theme = {
  id: 'retro',
  name: 'Retro',
  description: 'Bold 80s/90s inspired design with sharp edges, solid colors, and impactful typography',
  
  colors: {
    // Using globals.css brand colors
    primary: '#D02970',     // brand-pink
    secondary: '#3361AC',   // brand-blue  
    accent: '#FABE04',      // brand-yellow
    success: '#1EAFB9',     // brand-teal
    warning: '#FABE04',     // brand-yellow
    error: '#D02970',       // brand-pink
    
    // UI colors - clean, high contrast
    background: '#fafafa',
    surface: '#ffffff',
    border: '#060606',      // brand-black for sharp borders
    text: {
      primary: '#060606',   // brand-black
      secondary: '#6b7280',
      muted: '#9ca3af',
    },
    
    // State-specific colors - solid, no gradients
    capsule: {
      unsaved: '#D02970',   // solid brand-pink
      pending: '#FABE04',   // solid brand-yellow
      saved: '#1EAFB9',     // solid brand-teal
      error: '#D02970',     // solid brand-pink (same as unsaved for consistency)
    },

    dark: {
      background: '#0f0f10',
      surface: '#17181a',
      border: '#2a2b2e',
      text: {
        primary: '#f5f6f8',
        secondary: '#c0c4cc',
        muted: '#9ca3af',
      },
    },
  },
  
  styles: {
    borderRadius: {
      small: '0px',         // Sharp, no rounding
      medium: '2px',        // Minimal rounding
      large: '4px',         // Still quite sharp
      capsule: {
        unsaved: '0px',     // Perfect square
        pending: '2px',     // Slight rounding
        saved: '4px',       // Small rounding when saved
        error: '0px',       // Sharp for attention
      },
    },
    
    animations: {
      duration: '0.15s',    // Snappy, not smooth
      easing: 'ease-out',   // Simple easing, no fancy curves
      morphing: false,      // No morphing - shape changes are instant
      particles: false,     // No particles - too web3
    },
    
    fonts: {
      primary: '"Courier New", Consolas, "Liberation Mono", Menlo, Courier, monospace', // Retro monospace
      weights: {
        normal: 400,
        medium: 600,        // Bolder for impact
        bold: 800,          // Extra bold for headers
      },
    },
    
    shadows: {
      small: '2px 2px 0px #060606',           // Hard drop shadow
      medium: '4px 4px 0px #060606',          // Bigger hard shadow
      large: '6px 6px 0px #060606',           // Largest hard shadow
    },
    
    // No gradients - solid colors only for retro feel
  },
};
