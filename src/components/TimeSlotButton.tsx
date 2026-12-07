import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { theme } from '../theme/tokens';
import { TimeSlot } from '../types';

export interface TimeSlotButtonProps {
  slot: TimeSlot;
  selected: boolean;
  disabled?: boolean;
  onPress: (slot: TimeSlot) => void;
}

/**
 * Botón interactivo de bloque horario con estados visualmente diferenciados:
 * disponible, seleccionado y ocupado.
 */
export function TimeSlotButton({
  slot,
  selected,
  disabled = false,
  onPress,
}: TimeSlotButtonProps): React.JSX.Element {
  const isBlocked = !slot.isAvailable || disabled;

  return (
    <Pressable
      onPress={() => onPress(slot)}
      disabled={isBlocked}
      style={({ pressed }) => [
        styles.button,
        slot.isAvailable && !selected && styles.available,
        selected && styles.selected,
        !slot.isAvailable && styles.occupied,
        disabled && slot.isAvailable && styles.disabledOverlay,
        pressed && !isBlocked && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.timeText,
          selected && styles.selectedText,
          !slot.isAvailable && styles.occupiedText,
        ]}
      >
        {slot.startTime}
      </Text>
      <Text
        style={[
          styles.statusText,
          selected ? styles.selectedText : slot.isAvailable ? styles.availableStatus : styles.occupiedText,
        ]}
      >
        {selected ? 'Elegido' : slot.isAvailable ? 'Disponible' : 'Ocupado'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: '30%',
    flexGrow: 1,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.sm + 2,
    paddingHorizontal: theme.spacing.sm,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  available: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.secondary,
  },
  selected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  occupied: {
    backgroundColor: theme.colors.background,
    borderColor: theme.colors.text,
    opacity: 0.4,
  },
  disabledOverlay: {
    opacity: 0.5,
  },
  timeText: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    fontWeight: '700',
  },
  statusText: {
    fontSize: theme.typography.captionSize - 1,
    fontWeight: '600',
    marginTop: 2,
  },
  availableStatus: {
    color: theme.colors.secondary,
  },
  selectedText: {
    color: theme.colors.surface,
  },
  occupiedText: {
    color: theme.colors.text,
    textDecorationLine: 'line-through',
  },
  pressed: {
    opacity: 0.85,
  },
});
