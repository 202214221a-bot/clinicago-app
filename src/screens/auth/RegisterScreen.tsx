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
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ClinicaGoLogo } from '../../components/ClinicaGoLogo';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useAuth } from '../../hooks/useAuth';
import { theme } from '../../theme/tokens';
import { AuthStackParamList, UserRole } from '../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

/**
 * Pantalla de registro con logotipo oficial y selector segmentado de rol.
 */
export function RegisterScreen({ navigation }: Props): React.JSX.Element {
  const { register, submitting, error, clearError } = useAuth();
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('patient');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleRegister = async (): Promise<void> => {
    clearError();
    setValidationError(null);

    if (!fullName.trim()) {
      setValidationError('Ingresa tu nombre completo.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setValidationError('Ingresa un correo electrónico válido.');
      return;
    }
    if (password.length < 6) {
      setValidationError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    await register({
      fullName: fullName.trim(),
      email: email.trim(),
      password,
      role: selectedRole,
    });
  };

  const displayError = validationError ?? error;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenContainer maxWidth={500} centerContent>
        <View style={styles.logoWrapper}>
          <ClinicaGoLogo size="md" showSubtitle />
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Crear Cuenta</Text>
          <Text style={styles.subtitle}>
            Elige tu perfil para acceder a la reserva o gestión clínica
          </Text>

          {displayError ? (
            <View style={styles.errorBox}>
              <Ionicons name="close-circle" size={18} color={theme.colors.error} />
              <Text style={styles.errorText}>{displayError}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Tipo de perfil</Text>
          <View style={styles.roleSelectorRow}>
            <Pressable
              style={[
                styles.roleOption,
                selectedRole === 'patient' && styles.roleOptionActive,
              ]}
              onPress={() => setSelectedRole('patient')}
              disabled={submitting}
            >
              <Ionicons
                name="person"
                size={16}
                color={selectedRole === 'patient' ? theme.colors.surface : theme.colors.primary}
              />
              <Text
                style={[
                  styles.roleOptionText,
                  selectedRole === 'patient' && styles.roleOptionTextActive,
                ]}
              >
                Soy Paciente
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.roleOption,
                selectedRole === 'staff' && styles.roleOptionActive,
              ]}
              onPress={() => setSelectedRole('staff')}
              disabled={submitting}
            >
              <Ionicons
                name="medkit"
                size={16}
                color={selectedRole === 'staff' ? theme.colors.surface : theme.colors.primary}
              />
              <Text
                style={[
                  styles.roleOptionText,
                  selectedRole === 'staff' && styles.roleOptionTextActive,
                ]}
              >
                Personal Médico / Recepción
              </Text>
            </Pressable>
          </View>

          <Text style={styles.label}>Nombre completo</Text>
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={(value) => {
              setFullName(value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Ej. María Fernanda López"
            placeholderTextColor={theme.colors.text}
            editable={!submitting}
          />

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
            placeholder="Mínimo 6 caracteres"
            placeholderTextColor={theme.colors.text}
            secureTextEntry
            editable={!submitting}
          />

          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              submitting && styles.disabledButton,
              pressed && !submitting && styles.pressed,
            ]}
            onPress={() => {
              void handleRegister();
            }}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={theme.colors.surface} />
            ) : (
              <Text style={styles.primaryButtonText}>Registrarme</Text>
            )}
          </Pressable>

          <Pressable
            style={styles.linkButton}
            onPress={() => {
              clearError();
              setValidationError(null);
              navigation.navigate('Login');
            }}
            disabled={submitting}
          >
            <Text style={styles.linkText}>¿Ya tienes cuenta? Inicia sesión</Text>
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
    marginBottom: theme.spacing.md,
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
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize + 4,
    fontWeight: '800',
  },
  subtitle: {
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
  roleSelectorRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  roleOption: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.sm + 2,
    paddingHorizontal: theme.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
  },
  roleOptionActive: {
    backgroundColor: theme.colors.primary,
  },
  roleOptionText: {
    color: theme.colors.primary,
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
    textAlign: 'center',
    flexShrink: 1,
  },
  roleOptionTextActive: {
    color: theme.colors.surface,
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
