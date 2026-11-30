import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  Nunito_600SemiBold,
  Nunito_700Bold,
  useFonts,
} from '@expo-google-fonts/nunito';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isAxiosError } from 'axios';

import { TimerFastIcon } from '@components/ui/icons/TimerFastIcon';
import { StatisticsNavbar } from '@components/ui/statistics/StatisticsNavbar';
import { Routes } from '@constants/Routes';
import { Spacing } from '@constants/Spacing';
import {
  fetchExpressStatus,
  startExpressSession,
  type ExpressCount,
  type ExpressStatus,
} from '@services/quiz/express/expressSession';
import { useQuizPlaySessionStore } from '@stores/quizPlaySessionStore';

export default function ExpressLaunchScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const contentWidth = Math.min(screenWidth - Spacing.screenHorizontal * 2, Spacing.onboardingMaxWidth);

  const bootstrap = useQuizPlaySessionStore((s) => s.bootstrap);
  const reset = useQuizPlaySessionStore((s) => s.reset);

  const [status, setStatus] = useState<ExpressStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fontsLoaded] = useFonts({ Nunito_700Bold, Nunito_600SemiBold });
  const fonts = useMemo(
    () => ({
      bold: fontsLoaded ? 'Nunito_700Bold' : undefined,
      semiBold: fontsLoaded ? 'Nunito_600SemiBold' : undefined,
    }),
    [fontsLoaded],
  );

  useEffect(() => {
    let cancelled = false;
    void fetchExpressStatus()
      .then((data) => {
        if (!cancelled) setStatus(data);
      })
      .catch(() => {
        if (!cancelled) setError('Impossible de charger le quota Express.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const onBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace(Routes.HOME);
  }, [router]);

  const launch = useCallback(
    async (count: ExpressCount) => {
      if (busy) return;
      if (status && status.remaining <= 0) {
        setError(
          status.premium
            ? 'Les deux sessions Quiz Express du jour sont utilisées.'
            : 'La session Quiz Express du jour est utilisée. Le Premium en ajoute une.',
        );
        return;
      }
      setBusy(true);
      setError(null);
      try {
        reset();
        const payload = await startExpressSession(count);
        bootstrap(payload, null, null, null, null, null, { isExpress: true });
        router.replace(`/quiz/${encodeURIComponent(payload.quiz.id)}/play?express=1`);
      } catch (err) {
        let message = 'Lancement Express impossible.';
        if (isAxiosError(err)) {
          const body = err.response?.data;
          if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') {
            message = body.error;
          }
        } else if (err instanceof Error && err.message) {
          message = err.message;
        }
        setError(message);
        setBusy(false);
        void fetchExpressStatus().then(setStatus).catch(() => undefined);
      }
    },
    [bootstrap, busy, reset, router, status],
  );

  const disabled = busy || (status?.remaining ?? 1) <= 0;

  return (
    <View style={styles.root}>
      <LinearGradient colors={['#FFFFFF', '#F8F8F8']} style={StyleSheet.absoluteFillObject} />
      <View
        style={[
          styles.inner,
          {
            paddingTop: insets.top + 16,
            paddingBottom: insets.bottom + 24,
            width: contentWidth,
            maxWidth: contentWidth,
          },
        ]}
      >
        <StatisticsNavbar title="Quiz Express" fonts={fonts} onBack={onBack} />

        <View style={styles.heroIcon}>
          <TimerFastIcon size={36} />
        </View>

        <Text style={[styles.lead, fonts.semiBold && { fontFamily: fonts.semiBold }]}>
          Entraînement à la demande. Choisis 5 ou 10 questions. Le score reste propre à la session —
          il ne classe pas et ne qualifie pas à Arena.
        </Text>

        {status ? (
          <Text style={[styles.quota, fonts.bold && { fontFamily: fonts.bold }]}>
            Quota du jour : {status.remaining}/{status.limit}
            {status.premium ? ' (Premium)' : ''}
          </Text>
        ) : (
          <View style={styles.quotaLoading}>
            <ActivityIndicator color="#1A1A2E" />
            <Text style={styles.muted}>Chargement du quota…</Text>
          </View>
        )}

        <View style={styles.actions}>
          <Pressable
            style={[styles.btn, disabled && styles.btnDisabled]}
            disabled={disabled}
            onPress={() => void launch(5)}
          >
            <Text style={[styles.btnTxt, fonts.bold && { fontFamily: fonts.bold }]}>
              Lancer 5 questions
            </Text>
          </Pressable>
          <Pressable
            style={[styles.btn, disabled && styles.btnDisabled]}
            disabled={disabled}
            onPress={() => void launch(10)}
          >
            <Text style={[styles.btnTxt, fonts.bold && { fontFamily: fonts.bold }]}>
              Lancer 10 questions
            </Text>
          </Pressable>
        </View>

        {error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}

        {!status?.premium && status && status.remaining <= 0 ? (
          <Pressable style={styles.premiumLink} onPress={() => router.push(Routes.PREMIUM)}>
            <Text style={[styles.premiumTxt, fonts.semiBold && { fontFamily: fonts.semiBold }]}>
              Voir Premium
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center' },
  inner: {
    flex: 1,
    paddingHorizontal: Spacing.screenHorizontal,
    gap: 16,
    alignSelf: 'center',
  },
  heroIcon: {
    alignSelf: 'flex-start',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 122, 26, 0.14)',
  },
  lead: {
    fontSize: 15,
    lineHeight: 22,
    color: '#4B5563',
  },
  quota: {
    fontSize: 15,
    color: '#1A1A2E',
  },
  quotaLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  muted: { fontSize: 14, color: '#6B7280' },
  actions: { gap: 12, marginTop: 8 },
  btn: {
    backgroundColor: '#1A1A2E',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  btnDisabled: { opacity: 0.45 },
  btnTxt: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  error: { marginTop: 4, color: '#B91C1C', fontSize: 14, fontWeight: '600' },
  premiumLink: { marginTop: 8, alignSelf: 'flex-start', paddingVertical: 8 },
  premiumTxt: { color: '#C9A000', fontSize: 15, fontWeight: '700' },
});
