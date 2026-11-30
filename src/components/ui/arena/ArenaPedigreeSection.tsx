import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { StudioButton } from '@components/ui/studio/StudioButton';
import { titleText } from '@constants/appText';
import { buildArenaBracketLiveHref } from '@constants/Routes';
import { Studio, studioBody, studioCard, studioLead, studioTitle } from '@constants/studioTheme';
import {
  fetchArenaBracket,
  type ArenaBracketMatch,
  type ArenaBracketSide,
  type ArenaBracketView,
} from '@services/arena/arenaRepository';
import { formatArenaDateTime } from '@utils/arenaDisplay';

function sideName(label: string, player: ArenaBracketSide | null): string {
  if (!player) return label;
  return player.campus ? `${player.pseudonym}, ${player.campus}` : player.pseudonym;
}

function placements(matches: ArenaBracketMatch[]): Array<{ poule: string; players: string[] }> {
  const letters = [...new Set(matches.map((match) => match.poule).filter((poule): poule is string => Boolean(poule)))];
  return letters.map((poule) => {
    const first = matches.find((match) => match.code === `poule-${poule}-1-1`);
    const second = matches.find((match) => match.code === `poule-${poule}-1-2`);
    const named = (match: ArenaBracketMatch | undefined, side: 'home' | 'away') => {
      if (!match) return '';
      return side === 'home' ? sideName(match.home_label, match.home) : sideName(match.away_label, match.away);
    };
    return {
      poule,
      players: [named(first, 'home'), named(second, 'home'), named(second, 'away'), named(first, 'away')].filter(Boolean),
    };
  });
}

export function ArenaPedigreeSection() {
  const router = useRouter();
  const [bracket, setBracket] = useState<ArenaBracketView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchArenaBracket()
      .then((view) => {
        if (!cancelled) setBracket(view);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Le tableau est indisponible.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <View style={styles.card}>
        <Text style={styles.body}>{error}</Text>
      </View>
    );
  }
  if (!bracket) {
    return (
      <View style={styles.card}>
        <Text style={styles.body}>Chargement du tableau.</Text>
      </View>
    );
  }

  const poules = bracket.rounds.find((round) => round.round === 'poule');
  const groups = placements(poules?.matches ?? []);

  return (
    <>
      <View style={styles.card}>
        <Text style={styles.title}>Places après le tirage</Text>
        <Text style={styles.lead}>{bracket.rule} Heure de Dakar. Début le {bracket.starts_on}.</Text>
        {groups.map((group) => (
          <View key={group.poule} style={styles.group}>
            <Text style={styles.groupTitle}>Poule {group.poule}</Text>
            {group.players.map((player, index) => (
              <Text key={player} style={styles.body}>
                {index + 1}. {player}{index === 0 ? ' · joue en premier' : ''}
              </Text>
            ))}
          </View>
        ))}
      </View>
      {bracket.rounds.map((round) => (
        <View key={round.round} style={styles.card}>
          <Text style={styles.title}>{round.label}</Text>
          {round.matches.map((match) => {
            const isStage = match.code === 'stage-final' || round.round === 'stage_final';
            return (
              <View key={match.code} style={styles.match}>
                <View style={styles.matchTop}>
                  <Text style={styles.time}>{formatArenaDateTime(match.starts_at)}</Text>
                  {match.poule ? (
                    <Text style={styles.poule}>Poule {match.poule}</Text>
                  ) : (
                    <Text style={styles.poule}>{match.code}</Text>
                  )}
                </View>
                <Text style={styles.matchTitle}>
                  {isStage
                    ? match.away_label || match.home_label
                    : `${sideName(match.home_label, match.home)} contre ${sideName(match.away_label, match.away)}`}
                </Text>
                {!isStage && !match.home && !match.away ? (
                  <Text style={styles.body}>En attente du mélange des vainqueurs du tour précédent.</Text>
                ) : null}
                {!isStage && (match.home || match.away) ? (
                  <Text style={styles.body}>Joue en premier : {sideName(match.home_label, match.home)}.</Text>
                ) : null}
                <StudioButton
                  label="Ouvrir le live"
                  onPress={() => router.push(buildArenaBracketLiveHref(match.code))}
                />
              </View>
            );
          })}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  card: studioCard,
  title: studioTitle,
  lead: studioLead,
  body: studioBody,
  group: { gap: 4, padding: 12, borderRadius: 14, backgroundColor: Studio.bg },
  groupTitle: { ...titleText, color: Studio.text, fontSize: 16 },
  match: { gap: 4, padding: 12, borderRadius: 14, backgroundColor: Studio.bg },
  matchTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  time: { ...titleText, color: Studio.text, fontSize: 13, flexShrink: 1 },
  poule: { ...titleText, color: Studio.text, fontSize: 13 },
  matchTitle: { ...titleText, color: Studio.text, fontSize: 16, lineHeight: 22 },
});
