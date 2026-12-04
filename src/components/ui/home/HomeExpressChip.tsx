import { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { TimerFastIcon } from '@components/ui/icons/TimerFastIcon';

interface HomeExpressChipProps {
  onPress: () => void;
}

/** Chip Express — parité web `home-express-chip` + TimerFast. */
export function HomeExpressChip({ onPress }: HomeExpressChipProps) {
  const iconIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        iconIn.setValue(1);
        return;
      }
      Animated.timing(iconIn, {
        toValue: 1,
        duration: 700,
        easing: Easing.bezier(0.22, 1.2, 0.36, 1),
        useNativeDriver: true,
      }).start();
    });
    return () => {
      cancelled = true;
    };
  }, [iconIn]);

  const iconScale = iconIn.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 1],
  });
  const iconRotate = iconIn.interpolate({
    inputRange: [0, 1],
    outputRange: ['-28deg', '0deg'],
  });

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Quiz Express, entraînement rapide"
      style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
    >
      <Animated.View
        style={[
          styles.iconWrap,
          { opacity: iconIn, transform: [{ scale: iconScale }, { rotate: iconRotate }] },
        ]}
      >
        <TimerFastIcon size={18} />
      </Animated.View>
      <View style={styles.copy}>
        <Text style={styles.title}>Express</Text>
        <Text style={styles.sub}>5 ou 10 questions</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'stretch',
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    gap: 10,
    marginBottom: 4,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 46, 0.12)',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  chipPressed: {
    borderColor: 'rgba(26, 26, 46, 0.28)',
    backgroundColor: '#FFFFFF',
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 122, 26, 0.14)',
  },
  copy: { gap: 1 },
  title: {
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 15,
    color: '#1A1A2E',
  },
  sub: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
  },
});
