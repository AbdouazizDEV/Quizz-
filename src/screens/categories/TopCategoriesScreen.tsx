import { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryExploreGridCard } from '@components/ui/categories/CategoryExploreGridCard';
import { TimerFastIcon } from '@components/ui/icons/TimerFastIcon';
import { HomeBottomNav } from '@components/ui/home/HomeBottomNav';
import { StatisticsNavbar } from '@components/ui/statistics/StatisticsNavbar';
import { Routes } from '@constants/Routes';
import { Spacing } from '@constants/Spacing';
import { useCategoriesExplore } from '@hooks/useCategoriesExplore';
import { useAuthStore } from '@stores/authStore';
import { canVisitorAccessCategory, isVisitorSession } from '@services/auth/visitorAccessPolicy';

const BOTTOM_NAV_HEIGHT = 86;

export default function TopCategoriesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const contentWidth = Math.min(screenWidth - Spacing.screenHorizontal * 2, Spacing.onboardingMaxWidth);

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

  const { data: categories, loading, error, refetch } = useCategoriesExplore();
  const token = useAuthStore((s) => s.token);
  const hasRegisteredAccount = useAuthStore((s) => s.hasRegisteredAccount);

  const { cardW, cardH, rowGap, colGap } = useMemo(() => {
    const gap = 16;
    const h = 120;
    const w = (contentWidth - gap) / 2;
    return { cardW: w, cardH: h, rowGap: 20, colGap: gap };
  }, [contentWidth]);

  const rows = useMemo(() => {
    const chunk: (typeof categories)[] = [];
    for (let i = 0; i < categories.length; i += 2) {
      chunk.push(categories.slice(i, i + 2));
    }
    return chunk;
  }, [categories]);

  const onBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(Routes.HOME);
  }, [router]);

  const onSearch = useCallback(() => {
    Alert.alert('Recherche', 'Fonctionnalité à venir.');
  }, []);

  const goCategory = useCallback(
    (categorySlug: string, categoryName: string) => {
      if (
        isVisitorSession({ token, hasRegisteredAccount }) &&
        !canVisitorAccessCategory({ slug: categorySlug, name: categoryName })
      ) {
        router.push(Routes.LOGIN);
        return;
      }
      router.push(`${Routes.CATEGORIES}/${categorySlug}`);
    },
    [hasRegisteredAccount, router, token],
  );

  const goExpress = useCallback(() => {
    if (isVisitorSession({ token, hasRegisteredAccount })) {
      router.push(Routes.LOGIN);
      return;
    }
    router.push(Routes.EXPRESS);
  }, [hasRegisteredAccount, router, token]);

  return (
    <View style={styles.root}>
      <LinearGradient colors={['#FFFFFF', '#F8F8F8']} style={StyleSheet.absoluteFillObject} />

      {loading && !categories.length ? (
        <View style={[styles.centered, { paddingTop: insets.top }]}>
          <ActivityIndicator size="large" color="#212121" />
        </View>
      ) : error ? (
        <View style={[styles.centered, { paddingTop: insets.top, paddingHorizontal: 24 }]}>
          <Text style={styles.errorText}>Impossible de charger les catégories.</Text>
          <Text style={styles.retry} onPress={() => refetch()}>
            Réessayer
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: insets.top + 16,
              paddingHorizontal: Spacing.screenHorizontal,
              paddingBottom: BOTTOM_NAV_HEIGHT + insets.bottom + 32,
              gap: 28,
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.inner, { width: contentWidth, maxWidth: contentWidth }]}>
            <StatisticsNavbar
              title="Jouer"
              fonts={fonts}
              onBack={onBack}
              rightAction={{ type: 'search', onPress: onSearch }}
            />

            <Pressable
              onPress={goExpress}
              accessibilityRole="button"
              accessibilityLabel="Quiz Express, entraînement 5 ou 10 questions"
              style={({ pressed }) => [styles.expressBanner, pressed && styles.expressBannerPressed]}
            >
              <View style={styles.expressBannerIcon}>
                <TimerFastIcon size={20} />
              </View>
              <View style={styles.expressBannerCopy}>
                <Text style={[styles.expressKicker, fonts.semiBold && { fontFamily: fonts.semiBold }]}>
                  Quiz Express
                </Text>
                <Text style={[styles.expressTitle, fonts.bold && { fontFamily: fonts.bold }]}>
                  Entraînement 5 ou 10 questions
                </Text>
                <Text style={[styles.expressMeta, fonts.medium && { fontFamily: fonts.medium }]}>
                  Résultat de session · hors classement Arena
                </Text>
              </View>
            </Pressable>

            <Text style={[styles.sectionTitle, fonts.bold && { fontFamily: fonts.bold }]}>
              Top catégories
            </Text>

            <View style={[styles.body, { gap: rowGap }]}>
              {rows.map((row, ri) => (
                <View key={`row-${ri}`} style={[styles.row, { gap: colGap }]}>
                  {row.map((cat) => (
                    <CategoryExploreGridCard
                      key={cat.id}
                      name={cat.name}
                      slug={cat.slug}
                      coverUrl={cat.coverUrl}
                      width={cardW}
                      height={cardH}
                      onPress={() => goCategory(cat.slug, cat.name)}
                    />
                  ))}
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      )}

      <HomeBottomNav height={BOTTOM_NAV_HEIGHT} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  scrollContent: {
    alignItems: 'center',
  },
  inner: {
    alignItems: 'flex-start',
    gap: 24,
  },
  expressBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(26, 26, 46, 0.1)',
    backgroundColor: 'rgba(255, 183, 3, 0.14)',
  },
  expressBannerPressed: {
    backgroundColor: 'rgba(255, 183, 3, 0.22)',
  },
  expressBannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 122, 26, 0.16)',
  },
  expressBannerCopy: { flex: 1, gap: 2 },
  expressKicker: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E85D04',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  expressTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1A1A2E',
  },
  expressMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#212121',
    alignSelf: 'flex-start',
  },
  body: {
    width: '100%',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  errorText: {
    fontSize: 15,
    color: '#616161',
    textAlign: 'center',
  },
  retry: {
    fontSize: 15,
    fontWeight: '600',
    color: '#C9A000',
  },
});
