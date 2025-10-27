# Captures Theming System

## Overview

A clean, extensible theming system that provides consistent styling across all Captures UI components including capsules, indicators, popups, and options pages.

## Architecture

### Core Components

1. **Theme Definition** (`index.ts`) - Type definitions and interfaces
2. **Theme Registry** (`registry.ts`) - Central theme management and persistence
3. **CSS Generator** (`css-generator.ts`) - Dynamic CSS generation from theme data
4. **Individual Themes** (`geometric.ts`, `retro.ts`) - Theme implementations

### Available Themes

#### Geometric Theme (Default)
- **Style**: Modern, web3-inspired with morphing shapes
- **Colors**: Vibrant gradients (pink to purple, green to teal, etc.)
- **Shapes**: Organic, morphing border-radius values
- **Animations**: Smooth, bouncy transitions with particles
- **Typography**: System fonts with medium weights

#### Retro Theme
- **Style**: Bold 80s/90s aesthetic with sharp edges
- **Colors**: Solid colors from globals.css (no gradients)
  - Primary: `#D02970` (brand-pink)
  - Secondary: `#3361AC` (brand-blue)
  - Accent: `#FABE04` (brand-yellow)
  - Success: `#1EAFB9` (brand-teal)
- **Shapes**: Sharp, minimal border-radius (0px-4px)
- **Animations**: Snappy, instant transitions (no morphing)
- **Typography**: Monospace fonts for retro feel
- **Shadows**: Hard drop shadows (2px 2px 0px #060606)

## Usage

### Basic Theme Switching
```typescript
import { themeRegistry } from './themes/registry';

// Switch to retro theme
await themeRegistry.setTheme('retro');

// Get current theme
const currentTheme = themeRegistry.getTheme(themeRegistry.getCurrentTheme());
```

### Component Integration
Components automatically update when themes change:

```typescript
// Listen for theme changes
const unsubscribe = themeRegistry.onThemeChange((themeId) => {
  // Component will re-render with new theme
});
```

### CSS Generation
Themes generate CSS custom properties:

```css
:host {
  --theme-primary: #D02970;
  --theme-radius-capsule-unsaved: 0px;
  --theme-shadow-small: 2px 2px 0px #060606;
  /* ... */
}
```

## File Structure

```
extensions/common/src/themes/
├── index.ts           # Type definitions
├── registry.ts        # Theme management
├── css-generator.ts   # CSS generation
├── geometric.ts       # Geometric theme
├── retro.ts          # Retro theme
└── README.md         # This file
```

## Integration Points

### 1. Capsule (`capsule-core.ts`)
- Dynamic CSS generation based on current theme
- Automatic re-rendering on theme changes
- Theme-specific animations and shapes

### 2. Indicator (`indicator.ts`)
- Theme-aware colors for different states
- Consistent styling with current theme

### 3. Options Page (`options.html`)
- Theme selector dropdown
- Persistent theme storage

### 4. Popup (`popup.html`)
- Inherits theme styling (future enhancement)

## Adding New Themes

1. Create new theme file (e.g., `neon.ts`)
2. Implement `Theme` interface
3. Add to registry in `registry.ts`
4. Add option to `options.html`
5. Optional: Add theme-specific CSS in `css-generator.ts`

## Theme Persistence

Themes are automatically saved to extension storage and restored on startup. The system gracefully falls back to the default theme if the saved theme is unavailable.

## Design Principles

- **Consistency**: Same theme applies across all components
- **Extensibility**: Easy to add new themes
- **Performance**: Minimal runtime overhead
- **Accessibility**: Themes respect user preferences (reduced motion, etc.)
- **Fallback**: Graceful degradation if theme system fails
