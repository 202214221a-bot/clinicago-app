/**
 * Reexportación centralizada de Design Tokens bajo /src/config
 * para mantener compatibilidad con la arquitectura de capas definida en plan.md.
 */
export { colors, radii, spacing, theme, typography } from '../theme/tokens';
export type { Theme, ThemeColorKey } from '../theme/tokens';
