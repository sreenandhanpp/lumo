import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { spacing, typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

/**
 * Confirmation bottom sheet for destructive or irreversible operations
 * (Postel's Law / Forgiveness).
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  const { colors } = useTheme();

  return (
    <BottomSheet visible={visible} onClose={onCancel} title={title}>
      <Text style={[styles.message, { color: colors.textSecondary }]}>
        {message}
      </Text>
      {children ? <View style={styles.extra}>{children}</View> : null}
      <View style={styles.actions}>
        <Button
          label={cancelLabel}
          onPress={onCancel}
          variant="secondary"
          style={styles.button}
        />
        <Button
          label={confirmLabel}
          onPress={onConfirm}
          variant={destructive ? 'destructive' : 'primary'}
          style={styles.button}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  message: {
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
    fontWeight: typography.body.fontWeight,
    marginBottom: spacing.md,
  },
  extra: {
    marginBottom: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  button: {
    flex: 1,
  },
});
