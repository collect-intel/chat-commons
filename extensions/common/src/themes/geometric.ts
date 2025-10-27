import type { Theme } from './index';

export const geometricTheme: Theme = {
  id: 'geometric',
  name: 'Geometric',
  description: 'Modern geometric design with morphing shapes and vibrant gradients',
  
  colors: {
    // Core brand colors (current system)
    primary: '#e72278',
    secondary: '#9013FE',
    accent: '#4A90E2',
    success: '#7ED321',
    warning: '#F5A623',
    error: '#FF6B6B',
    
    // UI colors
    background: '#ffffff',
    surface: '#fafafa',
    border: '#e5e7eb',
    text: {
      primary: '#333333',
      secondary: '#666666',
      muted: '#9ca3af',
    },
    
    // State-specific colors
    capsule: {
      unsaved: 'linear-gradient(135deg, #e72278, #9013FE)',
      pending: 'linear-gradient(135deg, #F5A623, #F8E71C)',
      saved: 'linear-gradient(135deg, #7ED321, #50E3C2)',
      error: 'linear-gradient(135deg, #FF6B6B, #e72278)',
    },

    dark: {
      background: '#0b0b0d',
      surface: '#141416',
      border: '#2a2b2e',
      text: {
        primary: '#e5e7eb',
        secondary: '#9ca3af',
        muted: '#6b7280',
      }
    },
  },
  
  styles: {
    borderRadius: {
      small: '6px',
      medium: '12px',
      large: '20px',
      capsule: {
        unsaved: '20% 50% 30% 40%',
        pending: '50%',
        saved: '15%',
        error: '30% 70% 70% 30%',
      },
    },
    
    animations: {
      duration: '0.4s',
      easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      morphing: true,
      particles: true,
    },
    
    fonts: {
      primary: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      weights: {
        normal: 400,
        medium: 500,
        bold: 600,
      },
    },
    
    shadows: {
      small: '0 2px 8px rgba(231, 34, 120, 0.3)',
      medium: '0 4px 16px rgba(231, 34, 120, 0.4)',
      large: '0 8px 24px rgba(231, 34, 120, 0.15)',
    },
    
    gradients: {
      primary: 'linear-gradient(135deg, #e72278, #9013FE)',
      success: 'linear-gradient(135deg, #7ED321, #50E3C2)',
      warning: 'linear-gradient(135deg, #F5A623, #F8E71C)',
      error: 'linear-gradient(135deg, #FF6B6B, #e72278)',
    },
  },
};
