// Captures UI Library
// Entry point for all UI components that can be used in sandbox, extension, or other consumers

export * from './capsule-core';
export * from './capture-link';

// Export types for consumers
export type { CapsuleStatus, SaveMode, CapsuleCallbacks } from './capsule-core';
export type { CaptureLinkCallbacks } from './capture-link';
export type { Theme, ThemeId } from '../themes/index';
