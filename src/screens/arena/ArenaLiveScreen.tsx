import { useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArenaPlayerRoom } from '@components/ui/arena/ArenaPlayerRoom';
import { ArenaRefereeDesk } from '@components/ui/arena/ArenaRefereeDesk';
import { titleText } from '@constants/appText';
import { buildArenaMissionPlayHref, Routes } from '@constants/Routes';
import { Spacing } from '@constants/Spacing';
import { useArenaMatch } from '@hooks/useArenaMatch';
import { rememberArenaResult } from '@utils/arenaMatch';

interface ArenaLiveScreenProps {
  universe?: string;
  code?: string;
}

export function ArenaLiveScreen({ universe, code }: ArenaLiveScreenProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // QZ-246 : /missions/:universe/live n’est plus une salle de duel — redirige vers le play solo.
  useEffect(() => {
    if (!code && universe) {
      router.replace(buildArenaMissionPlayHref(universe));
    }
  }, [code, universe, router]);

  const root = useMemo(() => (
    code
      ? `/arena/bracket/matches/${encodeURIComponent(code)}`
      : ''
  ), [code]);
  const { match, error, busy, act } = useArenaMatch(root);
  const leaving = useRef(false);

  useEffect(() => {
    if (!match || match.phase !== 'finished' || leaving.current) return;
    leaving.current = true;
    void rememberArenaResult(match, { universe, code }).finally(() => {
      router.replace(Routes.ARENA);
    });
  }, [code, match, router, universe]);

  const back = () => router.replace(Routes.ARENA);

  if (!code) {
    return (
      <View style={[styles.root, { paddingTop: insets.top + 12, paddingHorizontal: Spacing.screenHorizontal }]}>
        <Text style={styles.kicker}>Redirection vers la mission individuelle…</Text>
      </View>
    );
  }

  if (!match) {
    return (
      <View style={[styles.root, { paddingTop: insets.top + 12, paddingHorizontal: Spacing.screenHorizontal }]}>
        <Pressable accessibilityRole="button" onPress={back}>
          <Text style={styles.back}>Arena</Text>
        </Pressable>
        <Text style={styles.title}>Match</Text>
        <Text style={error ? styles.error : styles.kicker}>{error ?? 'Connexion au match…'}</Text>
      </View>
    );
  }

  if (match.phase === 'finished') {
    return (
      <View style={[styles.root, styles.center]}>
        <Text style={styles.kicker}>Retour vers Arena…</Text>
      </View>
    );
  }

  if (match.role === 'referee') {
    return <ArenaRefereeDesk match={match} busy={busy} error={error} onBack={back} act={act} />;
  }
  return <ArenaPlayerRoom match={match} busy={busy} error={error} onBack={back} act={act} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F7FF', gap: 12 },
  center: { alignItems: 'center', justifyContent: 'center' },
  back: { ...titleText, color: '#1F2261', fontSize: 15 },
  title: { ...titleText, color: '#1F2261', fontSize: 22 },
  kicker: { ...titleText, color: '#8A6A12', fontSize: 14 },
  error: { ...titleText, color: '#F75555', fontSize: 14 },
});
