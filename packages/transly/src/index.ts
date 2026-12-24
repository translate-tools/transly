import { Config } from './types';

export * from './types';
export { anylangAdapter } from './anylang';
export { BergamotTranslator } from './bergamotTranslator';
export type { BergamotTranslatorOptions } from './bergamotTranslator';
export { createDefaultTranslator } from './defaultTranslator';
export type { DefaultTranslatorOptions } from './defaultTranslator';

/**
 * Helper to define config
 */
export const defineConfig = (config: Config): Config => config;
