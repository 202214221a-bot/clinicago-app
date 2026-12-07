import React from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { OfflineBanner } from './src/components/OfflineBanner';
import { AuthProvider } from './src/hooks/useAuth';
import { RootNavigator } from './src/navigation/RootNavigator';
import { theme } from './src/theme/tokens';

/**
 * Punto de entrada principal de ClínicaGo con proveedor de autenticación,
 * manejo de áreas seguras, banner persistente sin conexión y navegación por roles.
 */
export default function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          <StatusBar style="dark" />
          <OfflineBanner />
          <View style={styles.navigatorContainer}>
            <RootNavigator />
          </View>
        </SafeAreaView>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  navigatorContainer: {
    flex: 1,
  },
});
