import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from '../../components/AppIcon';
import { ClinicaGoLogo } from '../../components/ClinicaGoLogo';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useAuth } from '../../hooks/useAuth';
import { theme } from '../../theme/tokens';

/**
 * Pantalla de perfil del personal médico, recepción o administración con cierre de sesión.
 */
export function StaffProfileScreen(): React.JSX.Element {
  const { profile, logout, submitting, error } = useAuth();
  const isAdmin = profile?.role === 'admin';

  return (
    <ScreenContainer maxWidth={500}>
      <View style={styles.wrapper}>
        <View style={styles.logoTop}>
          <ClinicaGoLogo size="sm" />
        </View>

        <View style={styles.card}>
          <View style={styles.avatar}>
            <AppIcon
              name={isAdmin ? 'shield-check' : 'stethoscope'}
              size={34}
              color={theme.colors.surface}
            />
          </View>

          <Text style={styles.name}>{profile?.fullName ?? 'Personal Clínico'}</Text>
          <Text style={styles.email}>{profile?.email ?? ''}</Text>

          <View style={styles.rolePill}>
            <Text style={styles.roleText}>
              {isAdmin
                ? 'Rol: Administrador Clínico (admin)'
                : 'Rol: Personal Médico / Recepción (staff)'}
            </Text>
          </View>
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <Pressable
          style={({ pressed }) => [
            styles.logoutButton,
            submitting && styles.disabled,
            pressed && !submitting && styles.pressed,
          ]}
          disabled={submitting}
          onPress={() => {
            void logout();
          }}
        >
          {submitting ? (
            <ActivityIndicator size="small" color={theme.colors.surface} />
          ) : (
            <View style={styles.logoutRow}>
              <AppIcon name="log-out" size={20} color={theme.colors.surface} />
              <Text style={styles.logoutText}>Cerrar Sesión</Text>
            </View>
          )}
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    justifyContent: 'space-between',
    gap: theme.spacing.lg,
  },
  logoTop: {
    alignItems: 'center',
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  name: {
    color: theme.colors.text,
    fontSize: theme.typography.titleSize - 2,
    fontWeight: '800',
    textAlign: 'center',
  },
  email: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    opacity: 0.75,
    marginTop: theme.spacing.xs,
  },
  rolePill: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
  },
  roleText: {
    color: theme.colors.surface,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '700',
  },
  errorBox: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.error,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '600',
  },
  logoutButton: {
    backgroundColor: theme.colors.error,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  logoutText: {
    color: theme.colors.surface,
    fontSize: theme.typography.bodySize + 1,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.85,
  },
});