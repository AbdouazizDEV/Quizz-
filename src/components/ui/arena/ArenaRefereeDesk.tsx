import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ArenaMatchSchool, ArenaMatchView, ArenaStagePlayer } from '@app-types/arena.types';
import { bodyText, titleText } from '@constants/appText';
import { QuizPlayTheme } from '@constants/quizPlayTheme';
import { Spacing } from '@constants/Spacing';
import { connectedSchools, isStageFinal, neededPlayers } from '@utils/arenaMatch';

const NAVY = '#1F2261';
const GOLD = '#FFD166';

interface ArenaRefereeDeskProps {
  match: ArenaMatchView;
  busy: boolean;
  error: string | null;
  onBack: () => void;
  act: (path: string, body?: unknown) => Promise<boolean>;
}

export function ArenaRefereeDesk({ match, busy, error, onBack, act }: ArenaRefereeDeskProps) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState<ArenaMatchSchool | null>(null);
  const isStage = isStageFinal(match);
  const fighters = connectedSchools(match);
  const stagePlayers = match.players ?? [];
  const pending = match.questions?.find((question) => question.proposal) ?? null;
  const suddenDeath = match.phase === 'sudden_death' || Boolean(match.sudden_death);
  const readyCount = isStage
    ? stagePlayers.filter((player) => player.connected !== false).length
    : fighters.length;
  const needed = neededPlayers(match);
  const canRelease = (match.phase === 'live' || match.phase === 'sudden_death')
    && readyCount >= needed
    && !pending
    && (match.judged < match.question_count || match.phase === 'sudden_death' || Boolean(match.sudden_death));
  const total = match.question_count || (isStage ? 5 : 10);
  const pipCount = Math.max(total, match.judged + 1);
  const awardTargets: Array<{ id: string; label: string }> = isStage
    ? stagePlayers
        .filter((player) => player.id)
        .map((player) => ({ id: player.id as string, label: `${player.pseudonym} · ${player.campus}` }))
    : (match.schools ?? [])
        .filter((school) => school.id)
        .map((school) => ({ id: school.id as string, label: `${school.pseudonym} · ${school.campus}` }));

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 28 },
        ]}
      >
        <View style={styles.top}>
          <Pressable accessibilityRole="button" onPress={onBack} style={styles.back}>
            <Text style={styles.backText}>Arena</Text>
          </Pressable>
          <View style={styles.topCopy}>
            <Text style={styles.kicker}>
              Table de l’arbitre{suddenDeath ? ' · mort subite' : ''}
              {match.manual_mode ? ' · mode manuel' : ''}
            </Text>
            <Text style={styles.title}>{match.label}</Text>
          </View>
          <View style={styles.count}>
            <Text style={styles.countText}>{match.judged}/{total}</Text>
          </View>
        </View>

        <View style={styles.pips}>
          {Array.from({ length: pipCount }, (_, index) => (
            <View
              key={index}
              style={[
                styles.pip,
                index < match.judged && styles.pipDone,
                index === match.judged && styles.pipNow,
              ]}
            />
          ))}
        </View>

        {isStage ? (
          <View style={styles.versus}>
            {stagePlayers.map((player: ArenaStagePlayer) => (
              <View
                key={`${player.campus}-${player.pseudonym}`}
                style={[styles.fighter, styles.fighterStage, player.connected === false && styles.fighterWait]}
              >
                <Text style={styles.fighterName}>{player.pseudonym}</Text>
                <Text style={styles.fighterCampus}>{player.campus}</Text>
                <ScoreBurst value={player.score} />
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.versus}>
            {[0, 1].map((slot) => {
              const fighter = fighters[slot];
              if (!fighter) {
                return (
                  <View key={slot} style={[styles.fighter, styles.fighterWait]}>
                    <View style={[styles.avatar, styles.avatarGhost]} />
                    <Text style={styles.fighterName}>En attente</Text>
                    <Text style={styles.fighterCampus}>Établissement pas encore connecté</Text>
                  </View>
                );
              }
              return (
                <Pressable
                  key={`${fighter.campus}-${fighter.pseudonym}`}
                  accessibilityRole="button"
                  onPress={() => setOpen(fighter)}
                  style={styles.fighter}
                >
                  <Avatar school={fighter} />
                  <Text style={styles.fighterName}>{fighter.pseudonym}</Text>
                  <Text style={styles.fighterCampus}>{fighter.campus}</Text>
                  <ScoreBurst value={fighter.score} />
                </Pressable>
              );
            })}
          </View>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {pending?.proposal ? (
          <View style={styles.call}>
            <Text style={styles.kicker}>
              {pending.proposal.reply ? 'Réplique' : 'Première réponse'} · question {pending.position}
            </Text>
            <Text style={styles.callQuestion}>{pending.text}</Text>
            <Text style={styles.callWho}>{pending.proposal.pseudonym} · {pending.proposal.campus}</Text>
            <Text style={styles.callAnswer}>{pending.proposal.option_id}. {pending.proposal.option_label}</Text>
            {pending.correct_option_id ? (
              <Text style={styles.callKey}>Réponse attendue : {pending.correct_option_id}</Text>
            ) : null}
            <View style={styles.verdict}>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => void act('ruling', { position: pending.position, decision: 'valid' })}
                style={[styles.verdictBtn, styles.verdictTrue, busy && styles.disabled]}
              >
                <Text style={styles.verdictText}>Vrai</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => void act('ruling', { position: pending.position, decision: 'invalid' })}
                style={[styles.verdictBtn, styles.verdictFalse, busy && styles.disabled]}
              >
                <Text style={styles.verdictText}>Faux</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={[styles.call, styles.callIdle]}>
            <Text style={styles.callQuestion}>
              {readyCount < needed
                ? `On attend ${needed} joueurs.`
                : suddenDeath
                  ? 'Mort subite : envoie une question de départage.'
                  : 'Prêt à lancer la suite.'}
            </Text>
            <Text style={styles.callWho}>
              {match.phase === 'live' || match.phase === 'sudden_death'
                ? 'Les joueurs ne voient la question qu’après ton envoi.'
                : 'Le match démarre 5 minutes après l’ouverture du créneau, ou dès que tout le monde est connecté.'}
            </Text>
            {isStage && match.tied && match.tied.length > 0 ? (
              <Text style={styles.callWho}>Départage : {match.tied.map((row) => row.pseudonym).join(', ')}.</Text>
            ) : null}
            {isStage && match.podium && match.podium.length > 0 ? (
              <Text style={styles.callWho}>
                Top 3 : {match.podium.map((row) => `${row.place}. ${row.pseudonym}`).join(' · ')}.
              </Text>
            ) : null}
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          disabled={!canRelease || busy}
          onPress={() => void act('release')}
          style={[styles.send, (!canRelease || busy) && styles.disabled]}
        >
          <Text style={styles.sendText}>{suddenDeath ? 'Envoyer la mort subite' : 'Envoyer la question suivante'}</Text>
        </Pressable>

        <View style={[styles.call, styles.callIdle]}>
          <Text style={styles.kicker}>Live / secours</Text>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => void act('manual-mode', { enabled: !match.manual_mode })}
            style={[styles.verdictBtn, styles.manualBtn, busy && styles.disabled]}
          >
            <Text style={styles.manualText}>
              {match.manual_mode ? 'Couper le mode manuel' : 'Mode manuel de secours'}
            </Text>
          </Pressable>
          {match.manual_mode ? (
            <View style={styles.awardList}>
              <Text style={styles.callWho}>Attribue un point sans buzz joueur :</Text>
              {awardTargets.map((target) => (
                <Pressable
                  key={target.id}
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => void act('manual-award', { user_id: target.id })}
                  style={[styles.verdictBtn, styles.awardBtn, busy && styles.disabled]}
                >
                  <Text style={styles.manualText}>Point pour {target.label}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>

      <FighterModal school={open} onClose={() => setOpen(null)} />
    </View>
  );
}

function Avatar({ school }: { school: ArenaMatchSchool }) {
  const letter = school.pseudonym.slice(0, 1).toUpperCase();
  if (school.avatar_url) {
    return <Image source={{ uri: school.avatar_url }} style={styles.avatar} />;
  }
  return (
    <View style={[styles.avatar, styles.avatarLetter]}>
      <Text style={styles.avatarLetterText}>{letter}</Text>
    </View>
  );
}

function ScoreBurst({ value }: { value: number }) {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    scale.setValue(0.72);
    Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }, [scale, value]);
  return (
    <Animated.Text style={[styles.score, { transform: [{ scale }] }]}>{value}</Animated.Text>
  );
}

function FighterModal({ school, onClose }: { school: ArenaMatchSchool | null; onClose: () => void }) {
  return (
    <Modal visible={school != null} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityRole="button" accessibilityLabel="Fermer" style={styles.backdrop} onPress={onClose}>
        {school ? (
          <Pressable style={styles.modalCard} onPress={() => undefined}>
            <Avatar school={school} />
            <Text style={styles.modalName}>{school.pseudonym}</Text>
            {school.full_name && school.full_name !== school.pseudonym ? (
              <Text style={styles.modalMeta}>{school.full_name}</Text>
            ) : null}
            <Text style={styles.kicker}>{school.campus}</Text>
            <View style={styles.stats}>
              <Stat label="Niveau" value={school.level || 'Z0'} />
              <Stat label="Points" value={String(school.points ?? 0)} />
              <Stat label="Quiz joués" value={String(school.quizzes_completed ?? 0)} />
              <Stat label="Série" value={`${school.streak_days ?? 0} j`} />
              <Stat label="Score du match" value={String(school.score)} />
            </View>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.send}>
              <Text style={styles.sendText}>Fermer</Text>
            </Pressable>
          </Pressable>
        ) : null}
      </Pressable>
    </Modal>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F7FF' },
  scroll: { paddingHorizontal: Spacing.screenHorizontal, gap: 16 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { minHeight: 40, justifyContent: 'center', paddingRight: 4 },
  backText: { ...titleText, color: NAVY, fontSize: 15 },
  topCopy: { flex: 1, gap: 2 },
  kicker: { ...titleText, color: '#8A6A12', fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  title: { ...titleText, color: NAVY, fontSize: 22, lineHeight: 28 },
  count: {
    minWidth: 54,
    minHeight: 54,
    borderRadius: 27,
    backgroundColor: '#E8431A',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  countText: { ...titleText, color: '#FFFFFF', fontSize: 14 },
  pips: { flexDirection: 'row', gap: 6 },
  pip: { flex: 1, height: 6, borderRadius: 99, backgroundColor: '#E4E7F2' },
  pipDone: { backgroundColor: NAVY },
  pipNow: { backgroundColor: GOLD },
  versus: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  fighter: {
    flex: 1,
    minHeight: 168,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 14,
    alignItems: 'center',
    gap: 6,
    shadowColor: NAVY,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  fighterWait: { backgroundColor: '#F8F8FB' },
  fighterStage: { minWidth: '45%', minHeight: 120 },
  manualBtn: { flex: 0, alignSelf: 'stretch', backgroundColor: '#EEF1FA', minHeight: 52, paddingHorizontal: 12 },
  awardBtn: { flex: 0, alignSelf: 'stretch', backgroundColor: '#FFF6D6', minHeight: 48, paddingHorizontal: 12 },
  manualText: { ...titleText, color: NAVY, fontSize: 15, textAlign: 'center' },
  awardList: { gap: 8, marginTop: 4 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#EEF1FA' },
  avatarGhost: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#C9CEDD', backgroundColor: 'transparent' },
  avatarLetter: { backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' },
  avatarLetterText: { ...titleText, color: '#FFFFFF', fontSize: 24 },
  fighterName: { ...titleText, color: NAVY, fontSize: 16, textAlign: 'center' },
  fighterCampus: { ...bodyText, color: '#6B6B7B', fontSize: 13, textAlign: 'center' },
  score: { ...titleText, color: NAVY, fontSize: 32, lineHeight: 38 },
  error: {
    ...titleText,
    color: QuizPlayTheme.error,
    backgroundColor: '#FFF1EE',
    borderRadius: 14,
    padding: 12,
    overflow: 'hidden',
  },
  call: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    gap: 8,
    shadowColor: NAVY,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  callIdle: { backgroundColor: '#FFFDF6' },
  callQuestion: { ...titleText, color: NAVY, fontSize: 20, lineHeight: 28 },
  callWho: { ...bodyText, color: '#6B6B7B', fontSize: 15, lineHeight: 22 },
  callAnswer: { ...titleText, color: NAVY, fontSize: 18, lineHeight: 26 },
  callKey: { ...bodyText, color: '#8A6A12', fontSize: 14 },
  verdict: { flexDirection: 'row', gap: 10, marginTop: 8 },
  verdictBtn: { flex: 1, minHeight: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  verdictTrue: { backgroundColor: QuizPlayTheme.success },
  verdictFalse: { backgroundColor: QuizPlayTheme.error },
  verdictText: { ...titleText, color: '#FFFFFF', fontSize: 18 },
  send: {
    minHeight: 56,
    borderRadius: 18,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 4,
    borderBottomColor: '#C9A227',
  },
  sendText: { ...titleText, color: NAVY, fontSize: 16 },
  disabled: { opacity: 0.45 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(31, 34, 97, 0.55)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 22,
    alignItems: 'center',
    gap: 8,
  },
  modalName: { ...titleText, color: NAVY, fontSize: 24 },
  modalMeta: { ...bodyText, color: '#6B6B7B', fontSize: 15 },
  stats: { alignSelf: 'stretch', gap: 8, marginTop: 8 },
  stat: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F1F6',
  },
  statLabel: { ...bodyText, color: '#6B6B7B', fontSize: 15 },
  statValue: { ...titleText, color: NAVY, fontSize: 16 },
});
