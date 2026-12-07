import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../hooks/useAuth';
import { theme } from '../../theme/tokens';
import { AuthStackParamList } from '../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

/**
 * Pantalla de inicio de sesión clínico con estética limpia y manejo de errores legible.
 */
export function LoginScreen({ navigation }: Props): React.JSX.Element {
  const { login, submitting, error, clearError } = useAuth();
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleLogin = async (): Promise<void> => {
    clearError();
    setValidationError(null);

    if (!email.trim() || !password) {
      setValidationError('Ingresa tu correo electrónico y contraseña para continuar.');
      return;
    }

    await login({ email, password });
  };

  const displayError = validationError ?? error;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandHeader}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoMark}>CG</Text>
          </View>
          <Text style={styles.brandTitle}>ClínicaGo</Text>
          <Text style={styles.brandSubtitle}>
            Citas médicas y odontológicas con fila virtual en vivo
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Iniciar Sesión</Text>

          {displayError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{displayError}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Correo electrónico</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              if (validationError) setValidationError(null);
              if (error) clearError();
            }}
            placeholder="ejemplo@correo.com"
            placeholderTextColor={theme.colors.text}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            editable={!submitting}
          />

          <Text style={styles.label}>Contraseña</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              if (validationError) setValidationError(null);
              if (error) clearError();
            }}
            placeholder="Ingresa tu contraseña"
            placeholderTextColor={theme.colors.text}
            secureTextEntry
            autoComplete="password"
            editable={!submitting}
          />

          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              submitting && styles.disabledButton,
              pressed && !submitting && styles.pressed,
            ]}
            onPress={() => {
              void handleLogin();
            }}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={theme.colors.surface} />
            ) : (
              <Text style={styles.primaryButtonText}>Ingresar</Text>
            )}
          </Pressable>

          <Pressable
            style={styles.linkButton}
            onPress={() => {
              clearError();
              setValidationError(null);
              navigation.navigate('Register');
            }}
            disabled={submitting}
          >
            <Text style={styles.linkText}>¿No tienes cuenta? Regístrate aquí</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  logoCircle: {
    width: 68,
    height: 68,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm + 4,
  },
  logoMark: {
    color: theme.colors.surface,
    fontSize: theme.typography.titleSize,
    fontWeight: '800',
    letterSpacing: 1,
  },
  brandTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.titleSize + 4,
    fontWeight: '800',
  },
  brandSubtitle: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    opacity: 0.75,
    textAlign: 'center',
    marginTop: theme.spacing.xs,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.lg,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize + 2,
    fontWeight: '700',
    marginBottom: theme.spacing.md,
  },
  errorBox: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.error,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm + 2,
    marginBottom: theme.spacing.md,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '600',
  },
  label: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '600',
    marginBottom: theme.spacing.xs + 2,
  },
  input: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 4,
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    marginBottom: theme.spacing.md,
  },
  primaryButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.md - 2,
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  primaryButtonText: {
    color: theme.colors.surface,
    fontSize: theme.typography.bodySize + 1,
    fontWeight: '700',
  },
  linkButton: {
    marginTop: theme.spacing.md,
    alignItems: 'center',
    paddingVertical: theme.spacing.xs,
  },
  linkText: {
    color: theme.colors.primary,
    fontSize: theme.typography.bodySize,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.85,
  },
});
