import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
  useFonts,
} from '@expo-google-fonts/nunito';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { QuizCongratsFlowers } from '@components/ui/quiz/play/QuizCongratsFlowers';
import { QuizCongratsLeaderboardRow } from '@components/ui/quiz/play/QuizCongratsLeaderboardRow';
import { QuizScoreShareSheet } from '@components/ui/quiz/play/QuizScoreShareSheet';
import { DefisRoutes } from '@constants/defisRoutes';
import { Routes } from '@constants/Routes';
import { Spacing } from '@constants/Spacing';
import { QuizPlayTheme } from '@constants/quizPlayTheme';
import type { QuizLeaderboardEntry } from '@app-types/quizPlay.types';
import { pointsForDifficulty } from '@domain/quiz/difficultyPoints';
import { getQuizLeaderboardPort } from '@services/quiz/leaderboard/quizLeaderboardInstance';
import { triggerQuizCongratsSound } from '@services/quiz/play/triggerQuizCongratsSound';
import { useQuizPlaySessionStore } from '@stores/quizPlaySessionStore';

export default function QuizCongratsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    quizId: idParam,
    duelId: duelParam,
    challengeId: challengeParam,
    competitionId: competitionParam,
    express: expressParam,
  } = useLocalSearchParams<{
    quizId: string | string[];
    duelId?: string | string[];
    challengeId?: string | string[];
    competitionId?: string | string[];
    express?: string | string[];
  }>();
  const quizId = typeof idParam === 'string' ? idParam : idParam?.[0];
  const duelId =
    typeof duelParam === 'string' ? duelParam : Array.isArray(duelParam) ? duelParam[0] : undefined;
  const expressFromParams =
    (typeof expressParam === 'string' ? expressParam : Array.isArray(expressParam) ? expressParam[0] : undefined) ===
    '1';
  const isExpressFromStore = useQuizPlaySessionStore((s) => s.isExpress);
  const isExpress = isExpressFromStore || expressFromParams;
  const challengeIdFromStore = useQuizPlaySessionStore((s) => s.challengeId);
  const challengeId =
    challengeIdFromStore ??
    (typeof challengeParam === 'string'
      ? challengeParam
      : Array.isArray(challengeParam)
        ? challengeParam[0]
        : undefined);
  const competitionIdFromStore = useQuizPlaySessionStore((s) => s.competitionId);
  const competitionId =
    competitionIdFromStore ??
    (typeof competitionParam === 'string'
      ? competitionParam
      : Array.isArray(competitionParam)
        ? competitionParam[0]
        : undefined);
  const { width: screenWidth } = useWindowDimensions();
  const contentWidth = Math.min(screenWidth - Spacing.screenHorizontal * 2, QuizPlayTheme.contentMaxWidth);

  const payload = useQuizPlaySessionStore((s) => s.payload);
  const answers = useQuizPlaySessionStore((s) => s.answers);
  const sessionPoints = useQuizPlaySessionStore((s) => s.sessionPoints);
  const categorySlug = useQuizPlaySessionStore((s) => s.categorySlug);
  const reset = useQuizPlaySessionStore((s) => s.reset);

  const [leaderboard, setLeaderboard] = useState<QuizLeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [shareSheetVisible, setShareSheetVisible] = useState(false);

  const [fontsLoaded] = useFonts({
    Nunito_700Bold,
    Nunito_600SemiBold,
    Nunito_500Medium,
  });

  const fonts = useMemo(
    () => ({
      bold: fontsLoaded ? 'Nunito_700Bold' : undefined,
      semiBold: fontsLoaded ? 'Nunito_600SemiBold' : undefined,
      medium: fontsLoaded ? 'Nunito_500Medium' : undefined,
    }),
    [fontsLoaded],
  );

  const total = answers.length;
  const correctCount = useMemo(() => answers.filter((a) => a.isCorrect).length, [answers]);
  const maxSessionPoints = useMemo(() => {
    if (!payload?.questions.length) return 0;
    return payload.questions.reduce((sum, q) => sum + pointsForDifficulty(q.difficulty), 0);
  }, [payload]);
  const isMaxScore = maxSessionPoints > 0 && sessionPoints >= maxSessionPoints;
  const isGreatScore = total > 0 && correctCount > total / 2;

  useEffect(() => {
    if (total <= 0) return;
    void triggerQuizCongratsSound(correctCount, total);
  }, [correctCount, total]);

  useEffect(() => {
    if (!quizId || isExpress) {
      setLeaderboard([]);
      setLeaderboardLoading(false);
      return;
    }
    let cancelled = false;
    setLeaderboardLoading(true);
    void (async () => {
      const port = getQuizLeaderboardPort();
      const rows = await port.fetchLeaderboardForQuiz(quizId, 7);
      if (!cancelled) {
        setLeaderboard(rows);
        setLeaderboardLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [quizId, isExpress]);

  const goCategory = useCallback(() => {
    reset();
    if (competitionId) {
      router.replace(DefisRoutes.tournoiBracket(competitionId));
      return;
    }
    if (duelId) {
      router.replace(DefisRoutes.duelResult(duelId));
      return;
    }
    if (challengeId) {
      router.replace(DefisRoutes.challengeDetail(challengeId));
      return;
    }
    if (isExpress) {
      router.replace(Routes.EXPRESS);
      return;
    }
    if (categorySlug) {
      router.dismissTo(`${Routes.CATEGORIES}/${encodeURIComponent(categorySlug)}`);
      return;
    }
    router.dismissTo(Routes.HOME);
  }, [categorySlug, challengeId, competitionId, duelId, isExpress, reset, router]);

  const shareInput = useMemo(
    () =>
      payload
        ? {
            quizTitle: payload.quiz.title,
            score: sessionPoints,
            correctCount,
            total,
            leaderboard,
          }
        : null,
    [payload, sessionPoints, correctCount, total, leaderboard],
  );

  const title = isMaxScore
    ? 'Score parfait !'
    : isGreatScore
      ? 'Félicitations !'
      : 'Quiz terminé';

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <LinearGradient colors={['#FFD54A', '#FFB703']} style={StyleSheet.absoluteFillObject} />
      <QuizCongratsFlowers active={isMaxScore || isGreatScore} />

      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={goCategory} style={styles.closeBtn} accessibilityRole="button">
          <Feather name="x" size={26} color="#FFF" />
        </Pressable>
        <Text style={[styles.headerTitle, fonts.bold && { fontFamily: fonts.bold }]}>{title}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: Spacing.screenHorizontal,
          paddingBottom: insets.bottom + 32,
          alignItems: 'center',
          gap: 20,
        }}
      >
        <View style={[styles.card, { width: contentWidth }]}>
          <Text style={[styles.scoreLabel, fonts.semiBold && { fontFamily: fonts.semiBold }]}>
            Ton score
          </Text>
          <Text style={[styles.scoreBig, fonts.bold && { fontFamily: fonts.bold }]}>{sessionPoints}</Text>
          <Text style={[styles.sub, fonts.medium && { fontFamily: fonts.medium }]}>
            {correctCount} / {total} bonnes réponses
          </Text>
          {!isGreatScore ? (
            <Text style={[styles.hint, fonts.medium && { fontFamily: fonts.medium }]}>
              Continue à t’entraîner pour dépasser la moitié des bonnes réponses et débloquer l’écran
              festif.
            </Text>
          ) : null}
        </View>

        {isExpress ? (
          <Text style={[styles.listEmpty, fonts.medium && { fontFamily: fonts.medium }, { width: contentWidth }]}>
            Résultat de session uniquement. Aucun point au classement, hors qualification Arena.
          </Text>
        ) : (
          <>
            <Text style={[styles.sectionTitle, fonts.bold && { fontFamily: fonts.bold }]}>
              Classement sur ce quiz
            </Text>
            <View style={[styles.list, { width: contentWidth }]}>
              {leaderboardLoading ? (
                <ActivityIndicator style={styles.listLoader} color="#1F2261" />
              ) : leaderboard.length === 0 ? (
                <Text style={[styles.listEmpty, fonts.medium && { fontFamily: fonts.medium }]}>
                  Aucun classement pour l’instant — sois le premier à terminer ce quiz !
                </Text>
              ) : (
                leaderboard.map((row) => (
                  <QuizCongratsLeaderboardRow key={row.userId} entry={row} fonts={fonts} />
                ))
              )}
            </View>
          </>
        )}

        <View style={[styles.actions, { width: contentWidth }]}>
          {duelId ? (
            <Pressable style={[styles.actionBtn, styles.duelActionBtn]} onPress={goCategory}>
              <Feather name="award" size={20} color="#1F2261" />
              <Text style={[styles.actionTxt, fonts.semiBold && { fontFamily: fonts.semiBold }]}>
                Résultat du duel
              </Text>
            </Pressable>
          ) : null}
          {!isExpress ? (
            <Pressable
              style={styles.actionBtn}
              onPress={() => shareInput && setShareSheetVisible(true)}
              disabled={!shareInput}
            >
              <Feather name="share-2" size={20} color="#1F2261" />
              <Text style={[styles.actionTxt, fonts.semiBold && { fontFamily: fonts.semiBold }]}>Partager</Text>
            </Pressable>
          ) : null}
          <Pressable style={styles.actionBtn} onPress={goCategory}>
            <Feather name={isExpress ? 'zap' : 'list'} size={20} color="#1F2261" />
            <Text style={[styles.actionTxt, fonts.semiBold && { fontFamily: fonts.semiBold }]}>
              {isExpress ? 'Nouvelle session' : 'Mes quiz'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <QuizScoreShareSheet
        visible={shareSheetVisible}
        onClose={() => setShareSheetVisible(false)}
        shareInput={shareInput}
        shareVariant={isMaxScore ? 'max' : isGreatScore ? 'great' : 'default'}
        fonts={fonts}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFB703' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 2,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  card: {
    marginTop: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    zIndex: 1,
  },
  scoreLabel: { fontSize: 14, color: '#616161', fontWeight: '600' },
  scoreBig: { fontSize: 44, fontWeight: '900', color: '#212121' },
  sub: { fontSize: 16, color: '#424242' },
  hint: { fontSize: 13, color: '#757575', textAlign: 'center', marginTop: 8 },
  sectionTitle: {
    alignSelf: 'flex-start',
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 8,
    zIndex: 1,
  },
  list: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 8,
    zIndex: 1,
    minHeight: 80,
  },
  listLoader: { paddingVertical: 28 },
  listEmpty: {
    paddingVertical: 24,
    paddingHorizontal: 20,
    fontSize: 14,
    color: '#616161',
    textAlign: 'center',
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    zIndex: 1,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 100,
    paddingVertical: 16,
  },
  duelActionBtn: {
    backgroundColor: '#FFF3D6',
    borderWidth: 1,
    borderColor: '#FFB703',
  },
  actionTxt: { fontSize: 15, fontWeight: '700', color: '#212121' },
});
