import React from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../theme/tokens';

export interface ScreenContainerProps {
  children: React.ReactNode;
  /** Ancho máximo del contenedor en pantallas amplias (500 Auth/Paciente, 960 Staff) */
  maxWidth?: number;
  /** Activa ScrollView interno fluido; desactivar cuando la pantalla usa FlatList */
  scrollable?: boolean;
  /** Centra verticalmente el contenido en pantallas cortas (útil para Auth) */
  centerContent?: boolean;
}

/**
 * Contenedor responsivo Web + Móvil:
 * En móvil ocupa el 100% con SafeAreaView y scroll fluido;
 * en escritorio/web centra el contenido con marco limpio y sombra sutil sobre #F1F5F9.
 */
export function ScreenContainer({
  children,
  maxWidth = 500,
  scrollable = true,
  centerContent = false,
}: ScreenContainerProps): React.JSX.Element {
  const { width } = useWindowDimensions();
  const isWideViewport = width > maxWidth + 32;

  const innerContent = scrollable ? (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[
        styles.scrollContent,
        centerContent && styles.centeredScrollContent,
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={styles.nonScrollContent}>{children}</View>
  );

  return (
    <SafeAreaView
      style={[
        styles.outerBackdrop,
        isWideViewport && styles.outerBackdropWide,
      ]}
      edges={['bottom']}
    >
      <View
        style={[
          styles.frame,
          { maxWidth },
          isWideViewport && styles.frameWide,
        ]}
      >
        {innerContent}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  outerBackdrop: {
    flex: 1,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
  },
  outerBackdropWide: {
    backgroundColor: theme.colors.webBackdrop,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  frame: {
    flex: 1,
    width: '100%',
    backgroundColor: theme.colors.background,
  },
  frameWide: {
    borderRadius: theme.radii.lg,
    overflow: 'hidden',
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
    flexGrow: 1,
  },
  centeredScrollContent: {
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  nonScrollContent: {
    flex: 1,
  },
});
