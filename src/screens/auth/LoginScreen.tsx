import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppIcon } from '../../components/AppIcon';
import { ClinicaGoLogo } from '../../components/ClinicaGoLogo';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useAuth } from '../../hooks/useAuth';
import { loginWithGoogle } from '../../services/authService';
import { theme } from '../../theme/tokens';
import { AuthStackParamList } from '../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

/**
 * Pantalla de inicio de sesión clínico con identidad oficial ClinicaGo.
 */
export function LoginScreen({ navigation }: Props): React.JSX.Element {
  const { login, submitting, error, clearError } = useAuth();
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [googleSubmitting, setGoogleSubmitting] = useState<boolean>(false);

  const isBusy = submitting || googleSubmitting;

  const handleLogin = async (): Promise<void> => {
    clearError();
    setValidationError(null);

    if (!email.trim() || !password) {
      setValidationError('Ingresa tu correo electrónico y contraseña para continuar.');
      return;
    }

    await login({ email, password });
  };

  const handleGoogleLogin = async (): Promise<void> => {
    clearError();
    setValidationError(null);
    setGoogleSubmitting(true);

    try {
      await loginWithGoogle();
    } catch (err) {
      setValidationError(
        err instanceof Error
          ? err.message
          : 'No fue posible iniciar sesión con Google.'
      );
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const displayError = validationError ?? error;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenContainer maxWidth={500} centerContent>
        <View style={styles.logoWrapper}>
          <ClinicaGoLogo size="lg" showSubtitle />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Iniciar Sesión</Text>
          <Text style={styles.cardSubtitle}>
            Accede a tus citas médicas o al panel clínico de atención
          </Text>

          {displayError ? (
            <View style={styles.errorBox}>
              <AppIcon name="close-circle" size={18} color={theme.colors.error} />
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
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            editable={!isBusy}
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
            placeholderTextColor="#94A3B8"
            secureTextEntry
            autoComplete="password"
            editable={!isBusy}
          />

          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              isBusy && styles.disabledButton,
              pressed && !isBusy && styles.pressed,
            ]}
            onPress={() => {
              void handleLogin();
            }}
            disabled={isBusy}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={theme.colors.surface} />
            ) : (
              <Text style={styles.primaryButtonText}>INICIAR SESIÓN</Text>
            )}
          </Pressable>

          {/* Divisor estilo "─── o ───" */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>o</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Botón cuadrado/redondeado centrado solo con Google */}
          <View style={styles.socialRow}>
            <Pressable
              accessibilityLabel="Iniciar sesión con Google"
              style={({ pressed }) => [
                styles.googleIconBox,
                isBusy && styles.disabledButton,
                pressed && !isBusy && styles.pressed,
              ]}
              onPress={() => {
                void handleGoogleLogin();
              }}
              disabled={isBusy}
            >
              {googleSubmitting ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : (
                <AppIcon name="google" size={26} />
              )}
            </Pressable>
          </View>

          <Pressable
            style={styles.linkButton}
            onPress={() => {
              clearError();
              setValidationError(null);
              navigation.navigate('Register');
            }}
            disabled={isBusy}
          >
            <Text style={styles.linkText}>¿No tienes una cuenta? Regístrate aquí</Text>
          </Pressable>
        </View>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  logoWrapper: {
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.lg,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  cardTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize + 4,
    fontWeight: '800',
  },
  cardSubtitle: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    opacity: 0.72,
    marginTop: 2,
    marginBottom: theme.spacing.md,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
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
    flex: 1,
  },
  label: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '700',
    marginBottom: theme.spacing.xs + 2,
  },
  input: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: '#CBD5E1',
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
    letterSpacing: 0.5,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: theme.spacing.md + 2,
    gap: theme.spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  dividerText: {
    color: '#334155',
    fontSize: theme.typography.bodySize,
    fontWeight: '700',
  },
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  googleIconBox: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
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