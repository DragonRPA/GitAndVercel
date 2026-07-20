import { z } from 'zod';

// Configuration schema for the secret storage module
export const AuthConfigSchema = z.object({
  storage: z.enum(['keytar', 'json']).default('keytar'),
  // When using JSON storage, a master password is required to encrypt/decrypt
  masterPassword: z.string().optional(),
});

// Runtime export for modules that import `AuthConfig` as a value
export const AuthConfig = AuthConfigSchema;

// TypeScript type for static analysis
export type AuthConfig = z.infer<typeof AuthConfigSchema>;
