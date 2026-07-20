import { AuthConfigSchema } from './configSchema';
import type { AuthConfig as AuthConfigType } from './configSchema';

// Export a runtime constant for compatibility with ES module imports.
export const AuthConfig = AuthConfigSchema;

// Re‑export the type for TypeScript consuming code.
export type AuthConfig = AuthConfigType;
