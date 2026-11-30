import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { DailyQuizCard, DailyQuizSlot } from '@app-types/dailyQuiz.types';
import { bodyText, titleText } from '@constants/appText';
import { Spacing } from '@constants/Spacing';
import { formatLevelCodeLabel } from '@utils/levelDisplay';

import { HomeSnapCarousel } from './HomeSnapCarousel';

const SLOT_ICONS: Record<DailyQuizSlot, ComponentProps<typeof Feather>['name']> = {
  popular: 'trending-up',
  profile: 'user',
  recent: 'clock',
};

interface HomeDailyQuizSectionProps {
  quizzes: DailyQuizCard[];
  loading: boolean;
  error?: boolean;
  onRetry?: () => void;
  onPressQuiz: (quiz: DailyQuizCard) => void;
}

function difficultyLabel(level: string | null): string {
  if (!level) return 'Tous niveaux';
  return formatLevelCodeLabel(level).replace(/^[^\s]+\s/, '');
}

export function HomeDailyQuizSection({
  quizzes,
  loading,
  error = false,
  onRetry,
  onPressQuiz,
}: HomeDailyQuizSectionProps) {
  const { width } = useWindowDimensions();
  const pageWidth = Math.min(width - Spacing.screenHorizontal * 2, Spacing.onboardingMaxWidth);
  const [index, setIndex] = useState(0);

  if (loading) {
    return <View style={[styles.skeleton, { width: Math.max(0, pageWidth - 24) }]} />;
  }

  if (error) {
    return (
      <View style={styles.stateCard}>
        <Text style={styles.empty}>Les quiz du jour sont indisponibles pour le moment.</Text>
        {onRetry ? (
          <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
            <Text style={styles.retryText}>Réessayer</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  if (quizzes.length === 0) {
    return <Text style={styles.empty}>Aucun quiz du jour pour le moment.</Text>;
  }

  const active = Math.min(index, quizzes.length - 1);

  return (
    <View style={styles.section}>
      <HomeSnapCarousel
        data={quizzes}
        pageWidth={pageWidth}
        activeIndex={active}
        onChangeIndex={setIndex}
        keyExtractor={(quiz) => `${quiz.slot}-${quiz.id}`}
        renderCard={(quiz) => {
          const disabled = !quiz.isPlayable;
          const meta = `${quiz.questionCount} questions · ${difficultyLabel(quiz.difficultyLevel)}`;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled }}
              disabled={disabled}
              onPress={() => onPressQuiz(quiz)}
              style={({ pressed }) => [
                styles.quizCard,
                disabled && styles.quizCardDisabled,
                pressed && !disabled && styles.pressed,
              ]}
            >
              {quiz.thumbnailUrl ? (
                <Image source={{ uri: quiz.thumbnailUrl }} style={styles.thumb} />
              ) : (
                <View style={styles.quizIconWrap}>
                  <Feather name={SLOT_ICONS[quiz.slot]} size={18} color="#B88700" />
                </View>
              )}
              <View style={styles.quizTextWrap}>
                <Text style={styles.slotLabel}>{quiz.label}</Text>
                <Text style={[styles.quizTitle, disabled && styles.quizTitleDisabled]} numberOfLines={2}>
                  {quiz.title}
                </Text>
                <Text style={styles.quizMeta}>{meta}</Text>
                {disabled ? <Text style={styles.completedHint}>Terminé — nouveaux quiz à 00h00</Text> : null}
              </View>
              {disabled ? (
                <Feather name="check-circle" size={18} color="#9CA3AF" />
              ) : (
                <Feather name="chevron-right" size={18} color="#A1A1AA" />
              )}
            </Pressable>
          );
        }}
      />
      <View style={styles.dotsRow}>
        {quizzes.map((quiz, idx) => (
          <View key={`${quiz.slot}-${quiz.id}`} style={[styles.dot, idx === active && styles.dotActive]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  skeleton: {
    height: 112,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignSelf: 'center',
  },
  stateCard: { gap: 10 },
  empty: { color: '#6B7280', fontSize: 14, lineHeight: 20, ...bodyText },
  retry: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  retryText: { color: '#E8431A', fontSize: 14, ...titleText },
  quizCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    paddingHorizontal: 14,
    paddingVertical: 14,
    minHeight: 88,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#1A1A2E',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  quizCardDisabled: { opacity: 0.72, backgroundColor: '#FAFAFA' },
  thumb: { width: 48, height: 48, borderRadius: 12, backgroundColor: '#F3F4F6' },
  quizIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 215, 0, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quizTextWrap: { flex: 1, gap: 2, minWidth: 0 },
  slotLabel: {
    color: '#B88700',
    fontSize: 11,
    ...titleText,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  quizTitle: { color: '#1A1A2E', fontSize: 16, lineHeight: 21, ...titleText },
  quizTitleDisabled: { color: '#6B7280' },
  quizMeta: { color: '#6B7280', fontSize: 13, ...bodyText },
  completedHint: { color: '#9CA3AF', fontSize: 12, marginTop: 2, ...bodyText },
  pressed: { opacity: 0.9 },
  dotsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 999, backgroundColor: '#D1D5DB' },
  dotActive: { width: 18, backgroundColor: 'rgba(255, 215, 0, 0.87)' },
});
