import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ArenaMatchView } from '@app-types/arena.types';
import { profileFonts } from '@components/ui/profile/ProfileFonts';
import { QuizAnswerGrid } from '@components/ui/quiz/play/QuizAnswerGrid';
import { QuizQuestionHeader } from '@components/ui/quiz/play/QuizQuestionHeader';
import { bodyText, titleText } from '@constants/appText';
import { QuizPlayTheme } from '@constants/quizPlayTheme';
import { Spacing } from '@constants/Spacing';
import { isStageFinal, matchParticipants, neededPlayers } from '@utils/arenaMatch';
import { formatArenaSlotTime } from '@utils/arenaDisplay';

const NAVY = '#1F2261';
const GOLD = '#FFD166';

interface ArenaPlayerRoomProps {
  match: ArenaMatchView;
  busy: boolean;
  error: string | null;
  onBack: () => void;
  act: (path: string, body?: unknown) => Promise<boolean>;
}

export function ArenaPlayerRoom({ match, busy, error, onBack, act }: ArenaPlayerRoomProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width - Spacing.screenHorizontal * 2, QuizPlayTheme.contentMaxWidth);
  const question = match.question ?? null;
  const [mode, setMode] = useState<'wait' | 'launch' | 'play'>('wait');
  const [count, setCount] = useState(3);
  const [launched, setLaunched] = useState<number | null>(null);
  const [replyFor, setReplyFor] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const here = Boolean(match.present || match.registered);
  const isStage = isStageFinal(match);
  const rivals = matchParticipants(match);
  const needed = neededPlayers(match);
  const offerReply = Boolean(
    !isStage
    && question
    && question.stage === 'reply'
    && question.can_answer
    && replyFor !== question.position
    && mode !== 'play',
  );

  useEffect(() => {
    if (mode === 'play' && (!question || !question.can_answer)) setMode('wait');
  }, [mode, question]);

  useEffect(() => {
    if (!question?.can_answer || question.stage !== 'open') return;
    if (launched === question.position || mode === 'play' || mode === 'launch') return;
    setLaunched(question.position);
    setCount(3);
    setPicked(null);
    setMode('launch');
  }, [question?.position, question?.stage, question?.can_answer, launched, mode]);

  useEffect(() => {
    if (mode !== 'launch') return;
    if (count <= 0) {
      setMode('play');
      return;
    }
    const timer = setTimeout(() => setCount((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [mode, count]);

  const answer = async (optionId: string) => {
    if (!question || picked) return;
    setPicked(optionId);
    const ok = await act('buzz', { position: question.position, option_id: optionId });
    setPicked(null);
    if (ok) setMode('wait');
  };

  const waitingCopy = () => {
    if (!match.enrolled && !isStage) return 'Inscris d’abord ton établissement dans Arena. Ce créneau ne crée pas l’inscription.';
    if ((match.phase === 'checkin' || match.phase === 'registration') && !here) {
      return isStage
        ? `Présente-toi avant ${formatArenaSlotTime(match.starts_at)}. On attend aussi les autres finalistes.`
        : `Présente-toi avant ${formatArenaSlotTime(match.starts_at)}. On attend aussi ton adversaire.`;
    }
    if (match.phase === 'before') return `La présentation ouvre à ${match.opens_at}.`;
    if (!here) return 'La tolérance de 5 minutes est passée.';
    if (match.phase === 'sudden_death' || match.sudden_death) {
      return question?.sudden_death
        ? 'Mort subite en cours. Prépare-toi.'
        : 'Égalité : l’arbitre va lancer la mort subite.';
    }
    if (question?.stage === 'awaiting_referee') return 'Réponse envoyée. L’arbitre tranche.';
    if (question?.stage === 'reply' && !question.can_answer) return 'La réplique est ouverte pour l’autre établissement.';
    if (rivals.filter((row) => row.connected !== false).length < needed) {
      return isStage
        ? 'Tu es sur scène. On attend les autres finalistes.'
        : 'Tu es en lice. On attend l’autre établissement et l’arbitre.';
    }
    return isStage
      ? 'Les finalistes sont connectés. L’arbitre lance les questions de scène.'
      : 'Les deux établissements sont connectés. L’arbitre va lancer la question.';
  };

  if (mode === 'play' && question) {
    return (
      <View style={styles.playRoot}>
        <LinearGradient colors={['#FFFFFF', '#FAFAFA']} style={StyleSheet.absoluteFillObject} />
        <ScrollView
          contentContainerStyle={{
            paddingTop: insets.top + 16,
            paddingHorizontal: Spacing.screenHorizontal,
            paddingBottom: insets.bottom + 32,
            alignItems: 'center',
            gap: 24,
          }}
        >
          <Text style={[styles.banner, { width: contentWidth }]}>
            Arena · {match.label} · question {question.position}
          </Text>
          <View style={{ width: contentWidth, gap: 24 }}>
            <QuizQuestionHeader questionText={question.text} fonts={profileFonts} />
            <QuizAnswerGrid
              questionId={`arena-${question.position}-${question.stage}`}
              options={question.options ?? []}
              columnWidth={contentWidth}
              gap={12}
              fonts={profileFonts}
              selectedId={picked}
              correctId=""
              revealed={false}
              onSelect={(optionId) => void answer(optionId)}
            />
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>
      </View>
    );
  }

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
            <Text style={styles.kicker}>Salle d’attente · {match.referee}</Text>
            <Text style={styles.title}>{match.label}</Text>
          </View>
        </View>

        <View style={styles.wait}>
          <Radar />
          <Text style={styles.waitCopy}>{waitingCopy()}</Text>
          <View style={styles.versus}>
            {rivals.length === 0 ? (
              <View style={[styles.fighter, styles.fighterWait]}>
                <Text style={styles.fighterName}>Aucun joueur</Text>
              </View>
            ) : null}
            {rivals.map((school) => (
              <View key={`${school.campus}-${school.pseudonym}`} style={styles.fighter}>
                <Text style={styles.fighterName}>{school.pseudonym}{school.mine ? ' · toi' : ''}</Text>
                <Text style={styles.fighterCampus}>{school.campus}</Text>
                <Text style={styles.score}>{school.score}</Text>
              </View>
            ))}
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {match.enrolled && (match.phase === 'checkin' || match.phase === 'registration') && !here ? (
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={() => void act('checkin')}
              style={[styles.send, busy && styles.disabled]}
            >
              <Text style={styles.sendText}>Je me présente</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <LaunchModal visible={mode === 'launch'} count={count} />

      <Modal visible={offerReply} transparent animationType="fade">
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.kicker}>Droit de réplique</Text>
            <Text style={styles.modalTitle}>L’arbitre t’ouvre la question</Text>
            <Text style={styles.waitCopy}>Une seule réplique. Après ta réponse, tu retrouves la salle d’attente.</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (!question) return;
                setReplyFor(question.position);
                setPicked(null);
                setMode('play');
              }}
              style={styles.send}
            >
              <Text style={styles.sendText}>Accepter la réplique</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Radar() {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.35] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] });
  return (
    <View style={styles.radar}>
      <Animated.View style={[styles.radarRing, { opacity, transform: [{ scale }] }]} />
      <View style={styles.radarCore} />
    </View>
  );
}

function LaunchModal({ visible, count }: { visible: boolean; count: number }) {
  const spinOuter = useRef(new Animated.Value(0)).current;
  const spinInner = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    const outer = Animated.loop(Animated.timing(spinOuter, {
      toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: true,
    }));
    const inner = Animated.loop(Animated.timing(spinInner, {
      toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true,
    }));
    outer.start();
    inner.start();
    return () => {
      outer.stop();
      inner.stop();
      spinOuter.setValue(0);
      spinInner.setValue(0);
    };
  }, [spinInner, spinOuter, visible]);

  const outerRotate = spinOuter.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const innerRotate = spinInner.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] });

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.launchBackdrop}>
        <LinearGradient colors={['rgba(255,255,255,0.98)', 'rgba(248,250,252,0.98)']} style={styles.launchCard}>
          <View style={styles.loaderWrap}>
            <Animated.View style={[styles.ringOuter, { transform: [{ rotate: outerRotate }] }]}>
              <View style={styles.ringOuterArc} />
            </Animated.View>
            <Animated.View style={[styles.ringInner, { transform: [{ rotate: innerRotate }] }]}>
              <View style={styles.ringInnerArc} />
            </Animated.View>
            <View style={styles.loaderCore}>
              <Text style={styles.loaderCount}>{Math.max(count, 1)}</Text>
            </View>
          </View>
          <Text style={styles.launchTitle}>L’arbitre lance la question</Text>
          <Text style={styles.launchSubtitle}>Prépare ta réponse</Text>
        </LinearGradient>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F7FF' },
  playRoot: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { paddingHorizontal: Spacing.screenHorizontal, gap: 16 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { minHeight: 40, justifyContent: 'center' },
  backText: { ...titleText, color: NAVY, fontSize: 15 },
  topCopy: { flex: 1, gap: 2 },
  kicker: { ...titleText, color: '#8A6A12', fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  title: { ...titleText, color: NAVY, fontSize: 22, lineHeight: 28 },
  wait: { gap: 16, alignItems: 'center' },
  waitCopy: { ...bodyText, color: NAVY, fontSize: 16, lineHeight: 24, textAlign: 'center' },
  radar: { width: 92, height: 92, alignItems: 'center', justifyContent: 'center' },
  radarRing: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: GOLD,
  },
  radarCore: { width: 18, height: 18, borderRadius: 9, backgroundColor: NAVY },
  versus: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  fighter: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 14,
    alignItems: 'center',
    gap: 4,
  },
  fighterWait: { backgroundColor: '#F8F8FB' },
  fighterName: { ...titleText, color: NAVY, fontSize: 16, textAlign: 'center' },
  fighterCampus: { ...bodyText, color: '#6B6B7B', fontSize: 13, textAlign: 'center' },
  score: { ...titleText, color: NAVY, fontSize: 28 },
  error: {
    ...titleText,
    color: QuizPlayTheme.error,
    backgroundColor: '#FFF1EE',
    borderRadius: 14,
    padding: 12,
    overflow: 'hidden',
    alignSelf: 'stretch',
  },
  send: {
    alignSelf: 'stretch',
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
  banner: { ...titleText, color: NAVY, fontSize: 14, textAlign: 'center' },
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
    gap: 12,
    alignItems: 'center',
  },
  modalTitle: { ...titleText, color: NAVY, fontSize: 22, textAlign: 'center' },
  launchBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  launchCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 28,
    paddingHorizontal: 28,
    paddingVertical: 32,
    alignItems: 'center',
    gap: 14,
  },
  loaderWrap: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center' },
  ringOuter: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  ringOuterArc: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 4,
    borderColor: 'transparent',
    borderTopColor: QuizPlayTheme.primaryButton,
    borderRightColor: 'rgba(255, 215, 0, 0.35)',
  },
  ringInner: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  ringInnerArc: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
    borderColor: 'transparent',
    borderBottomColor: '#B88700',
    borderLeftColor: 'rgba(184, 135, 0, 0.35)',
  },
  loaderCore: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderCount: { ...titleText, color: NAVY, fontSize: 18 },
  launchTitle: { ...titleText, color: QuizPlayTheme.grey900, fontSize: 20, textAlign: 'center' },
  launchSubtitle: { ...bodyText, color: '#6B7280', fontSize: 15, textAlign: 'center' },
});
