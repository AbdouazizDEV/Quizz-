import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { titleText } from '@constants/appText';
import { Studio } from '@constants/studioTheme';

type StudioButtonVariant = 'primary' | 'secondary';

interface StudioButtonProps {
  label?: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: StudioButtonVariant;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function StudioButton({
  label,
  onPress,
  disabled = false,
  variant = 'primary',
  children,
  style,
}: StudioButtonProps) {
  const content = children ?? (
    <Text style={[styles.label, variant === 'secondary' && styles.labelDark]}>{label}</Text>
  );

  if (variant === 'primary') {
    return (
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        style={[styles.hit, disabled && styles.disabled, style]}
      >
        <LinearGradient
          colors={[Studio.orange, '#F5A623']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.btn}
        >
          {content}
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.btn, styles.secondary, disabled && styles.disabled, style]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: { borderRadius: 999, overflow: 'hidden' },
  btn: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: {
    backgroundColor: Studio.card,
    borderWidth: 1.5,
    borderColor: Studio.text,
  },
  disabled: { opacity: 0.45 },
  label: { color: '#FFFFFF', fontSize: 15, ...titleText, textAlign: 'center' },
  labelDark: { color: Studio.text },
});
