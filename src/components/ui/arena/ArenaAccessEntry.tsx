import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { titleText } from '@constants/appText';
import { Studio, studioCard, studioLead, studioTitle } from '@constants/studioTheme';
import {
  arenaLiveMarker,
  buildArenaAccessHref,
  type ArenaLiveMarker,
} from '@utils/arenaAccess';

type ArenaAccessEntryProps = {
  variant?: 'card' | 'banner' | 'embedded';
  title?: string;
  lead?: string;
};

export function ArenaAccessEntry({
  variant = 'card',
  title = 'Arena',
  lead = 'Missions digitales en semaine · Arena Live le samedi.',
}: ArenaAccessEntryProps) {
  const router = useRouter();
  const marker: ArenaLiveMarker = useMemo(() => arenaLiveMarker(), []);
  const liveActive = marker === 'live';
  const isBanner = variant === 'banner';
  const isEmbedded = variant === 'embedded';

  return (
    <View
      style={[
        styles.root,
        isBanner ? styles.banner : null,
        isEmbedded ? styles.embedded : null,
      ]}
      accessibilityLabel="Accès Arena"
    >
      <View style={styles.head}>
        <Text style={[styles.title, isBanner ? styles.titleOnBanner : null]}>{title}</Text>
        <View
          style={[styles.live, liveActive ? styles.liveOn : null]}
          accessibilityLabel={liveActive ? 'Arena Live en cours' : 'Repère Arena Live'}
        >
          <View style={[styles.dot, liveActive ? styles.dotOn : null]} />
          <Text style={[styles.liveText, liveActive ? styles.liveTextOn : null]}>Live</Text>
        </View>
      </View>
      <Text style={[styles.lead, isBanner ? styles.leadOnBanner : null]}>{lead}</Text>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Participer aux missions digitales Arena"
          onPress={() => router.push(buildArenaAccessHref('missions'))}
          style={styles.primary}
        >
          <Text style={styles.primaryText}>Participer</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Suivre Arena Live"
          onPress={() => router.push(buildArenaAccessHref('pedigree'))}
          style={styles.secondary}
        >
          <Text style={styles.secondaryText}>Suivre le Live</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...studioCard, gap: 8, paddingHorizontal: 18 },
  embedded: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
    marginTop: 4,
  },
  banner: {
    backgroundColor: '#1f2261',
    borderColor: '#1f2261',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  title: { ...studioTitle, flexShrink: 1 },
  titleOnBanner: { color: '#fff' },
  lead: studioLead,
  leadOnBanner: { color: 'rgba(255,255,255,0.85)' },
  live: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: Studio.border,
    backgroundColor: Studio.surface,
  },
  liveOn: {
    borderColor: '#e8431a',
    backgroundColor: '#fff1eb',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#9a9aab',
  },
  dotOn: { backgroundColor: '#e8431a' },
  liveText: { fontSize: 12, ...titleText, color: Studio.muted },
  liveTextOn: { color: '#e8431a' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  primary: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: Studio.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontSize: 15, ...titleText, color: Studio.text },
  secondary: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: Studio.gold,
    backgroundColor: Studio.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { fontSize: 15, ...titleText, color: Studio.text },
});
