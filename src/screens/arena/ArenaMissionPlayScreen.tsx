import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { AppStateStatus } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ArenaMissionAttempt } from '@app-types/arena.types';
import { profileFonts } from '@components/ui/profile/ProfileFonts';
import { QuizAnswerGrid } from '@components/ui/quiz/play/QuizAnswerGrid';
import { QuizQuestionHeader } from '@components/ui/quiz/play/QuizQuestionHeader';
import { StudioButton } from '@components/ui/studio/StudioButton';
import { bodyText, titleText } from '@constants/appText';
import { QuizPlayTheme } from '@constants/quizPlayTheme';
import { buildArenaMissionPlayHref, Routes } from '@constants/Routes';
import { Spacing } from '@constants/Spacing';
import {
  answerArenaMission,
  reportArenaMissionIntegritySignal,
  startArenaMissionAttempt,
} from '@services/arena/arenaRepository';
import { useAuthStore } from '@stores/authStore';

const NAVY = '#1F2261';
const TICK_MS = 250;

interface ArenaMissionPlayScreenProps {
  universe: string;
}

/**
 * Quiz individuel Arena (lun–jeu) : reprise de tentative serveur, une question à la fois,
 * minuteur local resynchronisé par `remaining_ms`.
 */
export function ArenaMissionPlayScreen({ universe }: ArenaMissionPlayScreenProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width - Spacing.screenHorizontal * 2, QuizPlayTheme.contentMaxWidth);
  const token = useAuthStore((s) => s.token);
  const hydrated = useAuthStore((s) => s.hydrated);
  const authRedirectedRef = useRef(false);

  const [attempt, setAttempt] = useState<ArenaMissionAttempt | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(0);
  const busyRef = useRef(false);

  const back = useCallback(() => router.replace(Routes.ARENA), [router]);

  const applyAttempt = useCallback((next: ArenaMissionAttempt) => {
    setAttempt(next);
    setRemaining(next.question?.remaining_ms ?? 0);
    setError(null);
  }, []);

  const resume = useCallback(async () => {
    if (!universe) return;
    try {
      applyAttempt(await startArenaMissionAttempt(universe));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mission indisponible.');
    }
  }, [applyAttempt, universe]);

  useEffect(() => {
    if (!hydrated) return;
    if (!token?.trim()) {
      if (authRedirectedRef.current) return;
      authRedirectedRef.current = true;
      router.replace({
        pathname: Routes.LOGIN,
        params: { returnTo: buildArenaMissionPlayHref(universe) },
      });
      return;
    }
    void resume();
  }, [hydrated, token, router, resume, universe]);

  const questionPosition = attempt?.question?.position;
  const questionRemaining = attempt?.question?.remaining_ms;
  const awaitingResult = attempt?.awaiting_result ?? false;

  /** QZ-221 — détection arrière-plan / retour (signal seul, timer serveur inchangé). */
  useEffect(() => {
    if (!attempt?.attempt_id || awaitingResult || attempt.status === 'submitted') return;
    const onChange = (state: AppStateStatus) => {
      const kind = state === 'active' ? 'screen_focus' : 'screen_blur';
      void reportArenaMissionIntegritySignal(universe, kind, questionPosition ?? undefined);
      if (state === 'active') void resume();
    };
    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, [attempt?.attempt_id, attempt?.status, awaitingResult, universe, questionPosition, resume]);

  useEffect(() => {
    if (questionPosition == null || awaitingResult) return;
    setRemaining(questionRemaining ?? 0);
    const timer = setInterval(() => {
      setRemaining((value) => Math.max(0, value - TICK_MS));
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [questionPosition, questionRemaining, awaitingResult]);

  useEffect(() => {
    if (questionPosition == null || awaitingResult || remaining > 0 || busyRef.current) return;
    void resume();
  }, [remaining, questionPosition, awaitingResult, resume]);

  const answer = async (optionId: string) => {
    if (!attempt?.question || picked || busyRef.current) return;
    busyRef.current = true;
    setPicked(optionId);
    setBusy(true);
    try {
      applyAttempt(await answerArenaMission(universe, attempt.question.position, optionId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Réponse refusée.');
    } finally {
      busyRef.current = false;
      setPicked(null);
      setBusy(false);
    }
  };

  const header = (title: string, kicker?: string) => (
    <View style={styles.top}>
      <Pressable accessibilityRole="button" onPress={back} style={styles.back}>
        <Text style={styles.backText}>Arena</Text>
      </Pressable>
      <View style={styles.topCopy}>
        {kicker ? <Text style={styles.kicker}>{kicker}</Text> : null}
        <Text style={styles.title}>{title}</Text>
      </View>
    </View>
  );

  if (!hydrated || (!attempt && !error)) {
    return (
      <View style={[styles.root, { paddingTop: insets.top + 12, paddingHorizontal: Spacing.screenHorizontal }]}>
        {header('Mission')}
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#E8431A" />
          <Text style={styles.kicker}>Ouverture de la mission…</Text>
        </View>
      </View>
    );
  }

  if (error && !attempt) {
    return (
      <View style={[styles.root, { paddingTop: insets.top + 12, paddingHorizontal: Spacing.screenHorizontal }]}>
        {header('Mission')}
        <Text style={styles.error}>{error}</Text>
        <StudioButton label="Réessayer" onPress={() => void resume()} />
        <StudioButton label="Retour Arena" variant="secondary" onPress={back} />
      </View>
    );
  }

  if (!attempt || attempt.awaiting_result || !attempt.question) {
    return (
      <View style={[styles.root, { paddingTop: insets.top + 12, paddingHorizontal: Spacing.screenHorizontal }]}>
        {header(universe, 'Quiz individuel')}
        <View style={styles.wait}>
          <Text style={styles.waitCopy}>
            {attempt?.reason ?? 'Mission terminée. Le score sera publié dans le classement.'}
          </Text>
          {typeof attempt?.score === 'number' ? (
            <Text style={styles.kicker}>Score : {attempt.score}</Text>
          ) : null}
          <StudioButton label="Retour Arena" onPress={back} />
        </View>
      </View>
    );
  }

  const question = attempt.question;
  const secondsLeft = Math.ceil(remaining / 1000);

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
          Arena · quiz individuel · {attempt.progress.answered + 1}/{attempt.progress.total} · {secondsLeft}s
        </Text>
        <View style={{ width: contentWidth, gap: 24 }}>
          <QuizQuestionHeader questionText={question.question_text} fonts={profileFonts} />
          <QuizAnswerGrid
            questionId={`arena-solo-${question.position}`}
            options={question.options}
            columnWidth={contentWidth}
            gap={12}
            fonts={profileFonts}
            selectedId={picked}
            correctId=""
            revealed={false}
            onSelect={(optionId) => {
              if (!busy) void answer(optionId);
            }}
          />
        </View>
        {error ? <Text style={[styles.error, { width: contentWidth }]}>{error}</Text> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F7FF', gap: 16 },
  playRoot: { flex: 1, backgroundColor: '#FFFFFF' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { minHeight: 40, justifyContent: 'center' },
  backText: { ...titleText, color: NAVY, fontSize: 15 },
  topCopy: { flex: 1, gap: 2 },
  kicker: { ...titleText, color: '#8A6A12', fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  title: { ...titleText, color: NAVY, fontSize: 22, lineHeight: 28 },
  center: { alignItems: 'center', gap: 12, paddingVertical: 32 },
  wait: { gap: 16, alignItems: 'stretch', paddingVertical: 16 },
  waitCopy: { ...bodyText, color: NAVY, fontSize: 16, lineHeight: 24, textAlign: 'center' },
  banner: { ...titleText, color: NAVY, fontSize: 14, textAlign: 'center' },
  error: {
    ...titleText,
    color: QuizPlayTheme.error,
    backgroundColor: '#FFF1EE',
    borderRadius: 14,
    padding: 12,
    overflow: 'hidden',
    fontSize: 14,
  },
});
