import type { Theme } from './index';

export const minimalTheme: Theme = {
  id: 'minimal',
  name: 'Minimal',
  description: 'Clean, non-intrusive design that blends seamlessly with existing interfaces',
  
  colors: {
    // Subtle, muted colors
    primary: '#6b7280',     // gray-500
    secondary: '#9ca3af',   // gray-400
    accent: '#d1d5db',      // gray-300
    success: '#10b981',     // emerald-500
    warning: '#f59e0b',     // amber-500
    error: '#ef4444',       // red-500
    
    // Very subtle UI colors
    background: '#ffffff',
    surface: '#f9fafb',     // gray-50
    border: '#e5e7eb',      // gray-200
    text: {
      primary: '#374151',   // gray-700
      secondary: '#6b7280', // gray-500
      muted: '#9ca3af',     // gray-400
    },
    
    // Minimal state colors - subtle but with proper contrast
    capsule: {
      unsaved: '#6b7280',   // gray-500 - proper contrast
      pending: '#d97706',   // amber-600 - proper contrast
      saved: '#059669',     // emerald-600 - proper contrast
      error: '#dc2626',     // red-600 - proper contrast
    },

    dark: {
      background: '#0b0b0d',
      surface: '#111827',    // gray-900
      border: '#374151',     // gray-700
      text: {
        primary: '#e5e7eb',  // gray-200
        secondary: '#9ca3af',
        muted: '#6b7280',
      },
    },
  },
  
  styles: {
    borderRadius: {
      small: '3px',         // Very subtle rounding
      medium: '6px',        
      large: '8px',         
      capsule: {
        unsaved: '6px',     // Consistent, subtle rounding
        pending: '6px',     
        saved: '6px',       
        error: '6px',       
      },
    },
    
    animations: {
      duration: '0.2s',     // Quick, subtle
      easing: 'ease-out',   // Simple easing
      morphing: false,      // No morphing - too attention-grabbing
      particles: false,     // No particles - too intrusive
    },
    
    fonts: {
      primary: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      weights: {
        normal: 400,
        medium: 500,        // Subtle weight increase
        bold: 600,          // Not too bold
      },
    },
    
    shadows: {
      small: '0 1px 2px rgba(0, 0, 0, 0.05)',     // Very subtle
      medium: '0 1px 3px rgba(0, 0, 0, 0.1)',     // Minimal shadow
      large: '0 4px 6px rgba(0, 0, 0, 0.07)',     // Barely noticeable
    },
    
    // No gradients - solid colors only for minimal feel
  },
};
