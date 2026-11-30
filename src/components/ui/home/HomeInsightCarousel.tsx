import { LinearGradient } from 'expo-linear-gradient';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { bodyText, titleText } from '@constants/appText';

import { HomeSnapCarousel } from './HomeSnapCarousel';

export interface HomeInsightItem {
  id: string;
  body: string;
  tag: string;
  gradient: readonly [string, string];
}

interface HomeInsightCarouselProps {
  insights: HomeInsightItem[];
  contentWidth: number;
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  carouselRef: React.RefObject<FlatList<HomeInsightItem> | null>;
  loading?: boolean;
}

export function HomeInsightCarousel({
  insights,
  contentWidth,
  activeIndex,
  onChangeIndex,
  carouselRef,
  loading = false,
}: HomeInsightCarouselProps) {
  if (loading) {
    return (
      <View style={styles.section}>
        <View style={[styles.skeleton, { marginHorizontal: 12, width: Math.max(0, contentWidth - 24) }]} />
      </View>
    );
  }

  if (insights.length === 0 || contentWidth <= 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      <HomeSnapCarousel
        data={insights}
        pageWidth={contentWidth}
        activeIndex={activeIndex}
        onChangeIndex={onChangeIndex}
        listRef={carouselRef}
        keyExtractor={(item) => item.id}
        renderCard={(item) => (
          <LinearGradient colors={item.gradient} style={styles.insightCard}>
            <Text style={styles.insightTag} numberOfLines={1}>
              {item.tag}
            </Text>
            <Text style={styles.insightBody} numberOfLines={5}>
              {item.body}
            </Text>
          </LinearGradient>
        )}
      />
      <View style={styles.dotsRow}>
        {insights.map((item, idx) => (
          <View key={item.id} style={[styles.dot, idx === activeIndex && styles.dotActive]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  skeleton: {
    height: 148,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
  },
  insightCard: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
    minHeight: 148,
    justifyContent: 'center',
    shadowColor: '#1A1A2E',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  insightTag: {
    color: '#6B7280',
    fontSize: 11,
    ...titleText,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  insightBody: {
    color: '#1A1A2E',
    fontSize: 15,
    lineHeight: 22,
    ...bodyText,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#D1D5DB',
  },
  dotActive: {
    width: 18,
    backgroundColor: 'rgba(255, 215, 0, 0.87)',
  },
});
