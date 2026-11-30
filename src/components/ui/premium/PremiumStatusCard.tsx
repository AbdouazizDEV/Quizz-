import { StyleSheet, Text, View } from 'react-native';

import { ArenaAccessEntry } from '@components/ui/arena/ArenaAccessEntry';
import { BadgeChip } from '@components/ui/badges/BadgeChip';
import { StudioButton } from '@components/ui/studio/StudioButton';
import type { PlayerBadgeView } from '@constants/westAfricanBadges';
import { studioBody, studioCard, studioLead, studioTitle } from '@constants/studioTheme';

export type PremiumCardMode = 'quiet' | 'offer' | 'active';

interface PremiumStatusCardProps {
  title: string;
  body: string;
  mode: PremiumCardMode;
  featuredBadge?: PlayerBadgeView | null;
  /** Conservé pour compat ; l’entrée Arena duale remplace le CTA unique. */
  arenaCtaLabel?: string;
  onPressArena?: () => void;
  onPressPremium: () => void;
}

export function premiumCardMode(input: {
  loading: boolean;
  error: boolean;
  premium?: { status?: string | null; expired?: boolean | null } | null;
}): PremiumCardMode {
  if ((input.loading && !input.premium) || (input.error && !input.premium)) return 'quiet';
  const premium = input.premium;
  if (!premium || premium.status === 'inactive' || premium.status === 'expired' || premium.expired) {
    return 'offer';
  }
  if (premium.status === 'active') return 'active';
  return 'offer';
}

const OFFER_LINE =
  'Des outils d’entraînement pour revoir tes erreurs. Le classement reste inchangé, et l’Arena reste gratuite.';

export function PremiumStatusCard({
  title,
  body,
  mode,
  onPressPremium,
  featuredBadge = null,
}: PremiumStatusCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{title}</Text>
        {featuredBadge ? <BadgeChip badge={featuredBadge} /> : null}
      </View>
      <Text style={styles.body}>{body}</Text>
      {mode === 'offer' ? <Text style={styles.offer}>{OFFER_LINE}</Text> : null}

      {mode === 'offer' ? (
        <View style={styles.actions}>
          <StudioButton label="Voir le Premium" onPress={onPressPremium} />
        </View>
      ) : null}

      {mode !== 'quiet' ? <ArenaAccessEntry variant="embedded" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...studioCard, gap: 8, paddingHorizontal: 18 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  title: { ...studioTitle, flexShrink: 1 },
  body: studioBody,
  offer: studioLead,
  actions: { gap: 10, marginTop: 6 },
});
