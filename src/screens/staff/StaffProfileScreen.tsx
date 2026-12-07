import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../hooks/useAuth';
import { theme } from '../../theme/tokens';

/**
 * Pantalla de perfil del personal médico o de recepción con cierre de sesión.
 */
export function StaffProfileScreen(): React.JSX.Element {
  const { profile, logout, submitting, error } = useAuth();

  return (
    <View style={styles.root}>
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(profile?.fullName?.[0] ?? 'S').toUpperCase()}
          </Text>
        </View>

        <Text style={styles.name}>{profile?.fullName ?? 'Personal Clínico'}</Text>
        <Text style={styles.email}>{profile?.email ?? ''}</Text>

        <View style={styles.rolePill}>
          <Text style={styles.roleText}>Rol: Personal Médico / Recepción (staff)</Text>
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
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: theme.spacing.lg,
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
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
  avatarText: {
    color: theme.colors.surface,
    fontSize: theme.typography.titleSize + 4,
    fontWeight: '800',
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
