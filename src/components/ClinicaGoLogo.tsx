import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { theme } from '../theme/tokens';

export type ClinicaGoLogoSize = 'sm' | 'md' | 'lg';

export interface ClinicaGoLogoProps {
  size?: ClinicaGoLogoSize;
  showSubtitle?: boolean;
}

const SIZE_CONFIG: Record<
  ClinicaGoLogoSize,
  { box: number; title: number; subtitle: number; gap: number }
> = {
  sm: { box: 34, title: 20, subtitle: 11, gap: 10 },
  md: { box: 46, title: 26, subtitle: 12, gap: 12 },
  lg: { box: 60, title: 32, subtitle: 13, gap: 14 },
};

/**
 * Logotipo vectorial oficial de ClínicaGo (clínica multiespecialidad).
 * Isotipo SVG: contenedor Azul Clínico (#0284C7), cruz médica blanca de 4 brazos
 * e impulso/pulso de agilidad en Verde Salud (#10B981).
 */
export function ClinicaGoLogo({
  size = 'md',
  showSubtitle = false,
}: ClinicaGoLogoProps): React.JSX.Element {
  const metrics = SIZE_CONFIG[size];

  return (
    <View style={[styles.container, { gap: metrics.gap }]}>
      <Svg width={metrics.box} height={metrics.box} viewBox="0 0 64 64">
        <Rect x="2" y="2" width="60" height="60" rx="16" fill={theme.colors.primary} />
        {/* Cruz médica de cuatro brazos (multiespecialidad) */}
        <Rect x="26" y="13" width="12" height="38" rx="4" fill={theme.colors.surface} />
        <Rect x="13" y="26" width="38" height="12" rx="4" fill={theme.colors.surface} />
        {/* Acento de pulso / flecha de agilidad en Verde Salud */}
        <Path
          d="M15 35 H25 L29 27 L34 39 L39 31 H48"
          stroke={theme.colors.secondary}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Path
          d="M44 27 L50 31 L44 35"
          stroke={theme.colors.secondary}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>

      <View style={styles.textBlock}>
        <Text style={[styles.brandLine, { fontSize: metrics.title }]}>
          <Text style={styles.brandPrimaryText}>Clínica</Text>
          <Text style={styles.brandAccentText}>Go</Text>
        </Text>
        {showSubtitle ? (
          <Text style={[styles.subtitle, { fontSize: metrics.subtitle }]}>
            Centro Médico Multiespecialidad • Turnos en Vivo
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textBlock: {
    flexShrink: 1,
  },
  brandLine: {
    letterSpacing: -0.4,
  },
  brandPrimaryText: {
    color: theme.colors.text,
    fontWeight: '700',
  },
  brandAccentText: {
    color: theme.colors.primary,
    fontWeight: '800',
  },
  subtitle: {
    color: theme.colors.text,
    opacity: 0.72,
    fontWeight: '600',
    marginTop: 2,
  },
});
