import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

interface TimerFastIconProps {
  size?: number;
  color?: string;
  animated?: boolean;
}

/** andrsrxn:timer-fast — icône Express (entraînement rapide). */
export function TimerFastIcon({ size = 18, color = '#E85D04', animated = true }: TimerFastIconProps) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animated) return;
    let cancelled = false;
    let loop: Animated.CompositeAnimation | null = null;

    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled || reduce) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: 1,
            duration: 840,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulse, {
            toValue: 0,
            duration: 1560,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );
      loop.start();
    });

    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [animated, pulse]);

  const scale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });
  const rotate = pulse.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['0deg', '-6deg', '4deg'],
  });

  return (
    <Animated.View
      style={{ width: size, height: size, transform: [{ scale }, { rotate }] }}
      accessibilityElementsHidden
      importantForAccessibility="no"
    >
      <View>
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M0 0h24v24H0z" fill="none" />
          <Circle cx="12" cy="13.4" r="8.82" fill={color} opacity={0.2} />
          <Path
            stroke={color}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            fill="none"
            d="M12 22.22a8.82 8.82 0 1 0-8.82-8.82M16.74 1.79H7.26m8.28 7.86l-4.13 4.13m-4.66 3.2H1.54m7.52 3.15h-5.2"
          />
        </Svg>
      </View>
    </Animated.View>
  );
}
