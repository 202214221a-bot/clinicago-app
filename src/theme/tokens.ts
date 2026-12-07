/**
 * Design Tokens oficiales e inmutables de ClínicaGo.
 * Cualquier color o escala visual de la aplicación debe consumirse desde aquí.
 */
export const colors = {
  /** Azul Clínico — acciones principales, identidad y navegación activa */
  primary: '#0284C7',
  /** Verde Salud — confirmaciones, estados saludables y disponibilidad */
  secondary: '#10B981',
  /** Ámbar — fila virtual activa, turno próximo y alertas preventivas */
  accent: '#F59E0B',
  /** Fondo ámbar suave — tarjetas destacadas de turnos en espera */
  accentSoft: '#FEF3C7',
  /** Fondo general de pantallas */
  background: '#F8FAFC',
  /** Fondo exterior responsivo en pantallas anchas / web */
  webBackdrop: '#F1F5F9',
  /** Superficies: tarjetas, modales, contenedores elevados y tickets digitales */
  surface: '#FFFFFF',
  /** Tipografía principal y alto contraste */
  text: '#0F172A',
  /** Errores de validación, estados críticos y ausencias/cancelaciones */
  error: '#EF4444',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 9999,
} as const;

export const typography = {
  titleSize: 24,
  subtitleSize: 18,
  bodySize: 15,
  captionSize: 13,
  ticketHighlightSize: 38,
} as const;

export const theme = {
  colors,
  spacing,
  radii,
  typography,
} as const;

export type Theme = typeof theme;
export type ThemeColorKey = keyof typeof colors;
