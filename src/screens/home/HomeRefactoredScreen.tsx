import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomeActionTiles } from '@components/ui/home/HomeActionTiles';
import { FLOATING_NAV_BOTTOM_GAP, FLOATING_NAV_HEIGHT, HomeBottomNav } from '@components/ui/home/HomeBottomNav';
import { HomeChallengeFriendSection } from '@components/ui/home/HomeChallengeFriendSection';
import { HomeDailyQuizSection } from '@components/ui/home/HomeDailyQuizSection';
import { HomeExpressChip } from '@components/ui/home/HomeExpressChip';
import { HomeHeaderCard } from '@components/ui/home/HomeHeaderCard';
import { HomeNotificationsSheet } from '@components/ui/home/HomeNotificationsSheet';
import { NotificationDeleteConfirmModal } from '@components/ui/settings/NotificationDeleteConfirmModal';
import { NotificationMessageModal } from '@components/ui/settings/NotificationMessageModal';
import { HomeSettingsDrawer } from '@components/ui/home/HomeSettingsDrawer';
import { HomeTopNavbar } from '@components/ui/home/HomeTopNavbar';
import { HomeInsightCarousel, type HomeInsightItem } from '@components/ui/home/HomeInsightCarousel';
import {
  HomeLeaderboardSection,
  type HomeLeaderboardUser,
} from '@components/ui/home/HomeLeaderboardSection';
import { HomeRewardsSection } from '@components/ui/home/HomeRewardsSection';
import { HomeSectionTitle } from '@components/ui/home/HomeSectionTitle';
import type { AppNotification } from '@app-types/notification.types';
import type { DailyQuizCard } from '@app-types/dailyQuiz.types';
import type { HomeFunFactsPayload } from '@app-types/homeFunFacts.types';
import { buildQuizEntryHref, buildUserProfileHref, Routes } from '@constants/Routes';
import { DefisRoutes } from '@constants/defisRoutes';
import type { HomeActionTileId } from '@constants/homeActionTiles';
import { Spacing } from '@constants/Spacing';
import { useDailyQuizzes } from '@hooks/useDailyQuizzes';
import { useHomeFunFacts } from '@hooks/useHomeFunFacts';
import { useAuthMe } from '@hooks/useAuthMe';
import { useDefisDashboard } from '@hooks/defis/useDefisDashboard';
import { useGlobalLeaderboard } from '@hooks/useGlobalLeaderboard';
import { useAuthStore } from '@stores/authStore';
import { isVisitorSession } from '@services/auth/visitorAccessPolicy';
import { useNotifications } from '@hooks/useNotifications';
import { useNotificationInteractions } from '@hooks/useNotificationInteractions';
import { getUserAvatarUri, resolveProfileGender } from '@utils/getUserAvatarUri';
import {
  elapsedDaysSince,
  firstNameFromDisplay,
  formatJoursLabel,
  formatLevelCodeLabel,
  getLevelProgressDetail,
  initialsFromName,
  levelCodeFromScore,
  levelProgressEndpoints,
} from '@utils/levelDisplay';
import { useAppError } from '@providers/AppErrorProvider';
import {
  FALLBACK_HOME_INSIGHTS,
  mapFunFactsToInsights,
} from '@utils/homeFunFactsDisplay';
import { PremiumStatusCard, premiumCardMode } from '@components/ui/premium/PremiumStatusCard';
import { pickFeaturedBadge } from '@constants/westAfricanBadges';
import { usePlayerBadges } from '@hooks/usePlayerBadges';
import { premiumStatusPresentation } from '@utils/premiumStatusCopy';

const HOME_SCROLL_CLEARANCE = FLOATING_NAV_HEIGHT + FLOATING_NAV_BOTTOM_GAP + 16;

export default function HomeRefactoredScreen() {
  const router = useRouter();
  const { showAppError } = useAppError();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const contentWidth = Math.min(screenWidth - Spacing.screenHorizontal * 2, Spacing.onboardingMaxWidth);
  const carouselRef = useRef<FlatList<HomeInsightItem> | null>(null);
  const [activeInsight, setActiveInsight] = useState(0);
  const glowAnim = useRef(new Animated.Value(0.35)).current;
  const token = useAuthStore((s) => s.token);
  const hasRegisteredAccount = useAuthStore((s) => s.hasRegisteredAccount);
  const { data: me, loading: meLoading, error: meError, refetch: refetchAuthMe } = useAuthMe();
  const { badges } = usePlayerBadges();
  const featuredBadge = pickFeaturedBadge(badges);
  const { items: leaderboardRows, me: leaderboardMe, refetch: refetchLeaderboard } = useGlobalLeaderboard(5);
  const {
    data: defisDashboard,
    isLoading: defisDashboardLoading,
    isError: defisDashboardError,
    error: defisDashboardErrorValue,
    refetch: refetchDefisDashboard,
  } = useDefisDashboard(me?.user?.id);
  const {
    data: dailyQuizzes,
    isLoading: dailyQuizzesLoading,
    isError: dailyQuizzesError,
    refetch: refetchDailyQuizzes,
  } = useDailyQuizzes();
  const {
    data: funFacts,
    isLoading: funFactsLoading,
    refetch: refetchFunFacts,
  } = useHomeFunFacts();
  const [notificationsVisible, setNotificationsVisible] = useState(false);
  const [settingsDrawerVisible, setSettingsDrawerVisible] = useState(false);
  const {
    items: notifications,
    unreadCount,
    loading: notificationsLoading,
    actionId: notificationActionId,
    refresh: refreshNotifications,
    markRead,
    markAllRead,
    remove: removeNotification,
    acceptFriend,
    rejectFriend,
    acceptDuel,
    rejectDuel,
  } = useNotifications();
  const {
    messageItem,
    deleteTarget,
    deleteBusy,
    handlePress: handleNotificationPress,
    requestDelete,
    cancelDelete,
    confirmDelete,
    closeMessage,
  } = useNotificationInteractions({
    markRead,
    remove: removeNotification,
    onNavigate: () => setNotificationsVisible(false),
  });

  const isVisitor = useMemo(
    () => isVisitorSession({ token, hasRegisteredAccount }),
    [token, hasRegisteredAccount],
  );

  useFocusEffect(
    useCallback(() => {
      // Après un quiz : rafraîchir le score (merge Math.max protège un patch local plus élevé).
      void refetchAuthMe({ force: true });
      void refetchLeaderboard();
      void refetchDailyQuizzes();
      void refetchFunFacts();
      if (token?.trim()) {
        void refreshNotifications();
      }
    }, [refetchAuthMe, refetchDailyQuizzes, refetchFunFacts, refetchLeaderboard, refreshNotifications, token]),
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        void refetchAuthMe({ force: true });
      }
    });
    return () => sub.remove();
  }, [refetchAuthMe]);

  const openNotifications = useCallback(async () => {
    setNotificationsVisible(true);
    if (!token?.trim()) return;
    try {
      await refreshNotifications();
    } catch {
      showAppError('Impossible de charger les notifications pour le moment.', {
        title: 'Notifications',
        onRetry: () => void openNotifications(),
      });
    }
  }, [refreshNotifications, showAppError, token]);

  const onAcceptDuelNotification = useCallback(
    async (item: AppNotification) => {
      try {
        const duelId = await acceptDuel(item);
        setNotificationsVisible(false);
        router.push(DefisRoutes.duelDetail(duelId) as never);
      } catch (error) {
        showAppError(error instanceof Error ? error.message : "Impossible d'accepter le duel.", {
          title: 'Duel',
        });
      }
    },
    [acceptDuel, router, showAppError],
  );

  const onRejectDuelNotification = useCallback(
    async (item: AppNotification) => {
      try {
        await rejectDuel(item);
      } catch (error) {
        showAppError(error instanceof Error ? error.message : 'Impossible de refuser le duel.', {
          title: 'Duel',
        });
      }
    },
    [rejectDuel, showAppError],
  );

  const goToAllCategories = useCallback(() => {
    router.push(Routes.CATEGORIES);
  }, [router]);

  const goToExpress = useCallback(() => {
    if (isVisitor) {
      router.push(Routes.LOGIN);
      return;
    }
    router.push(Routes.EXPRESS);
  }, [isVisitor, router]);

  const goToDailyQuiz = useCallback(
    (quiz: DailyQuizCard) => {
      if (!quiz.isPlayable) return;
      if (isVisitor) {
        router.push(Routes.LOGIN);
        return;
      }
      router.push(
        buildQuizEntryHref(quiz.id, { categorySlug: quiz.categorySlug }) as never,
      );
    },
    [isVisitor, router],
  );
  const goToScoreboard = useCallback(() => {
    router.push(Routes.PLAYERS);
  }, [router]);

  const goToProfile = useCallback(() => {
    router.push(Routes.PROFILE);
  }, [router]);

  const goToSearch = useCallback(() => {
    router.push(Routes.CATEGORIES);
  }, [router]);

  const goToDefisTile = useCallback(
    (tileId: HomeActionTileId) => {
      switch (tileId) {
        case 'challenge':
          router.push(DefisRoutes.challengeList);
          break;
        case 'tournament':
          router.push(DefisRoutes.tournoiList);
          break;
        case 'duel':
          router.push(DefisRoutes.duelHub);
          break;
      }
    },
    [router],
  );

  const openSettingsMenu = useCallback(() => {
    setSettingsDrawerVisible(true);
  }, []);

  useEffect(() => {
    const nativeDriver = Platform.OS !== 'web';
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 0.85, duration: 1400, useNativeDriver: nativeDriver }),
        Animated.timing(glowAnim, { toValue: 0.35, duration: 1400, useNativeDriver: nativeDriver }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [glowAnim]);

  const funFactPayload = funFacts as HomeFunFactsPayload | undefined;
  const insightsLoading = funFactsLoading && (funFactPayload?.items.length ?? 0) === 0;
  const insights = useMemo<HomeInsightItem[]>(() => {
    if (insightsLoading) return [];
    const fromApi = mapFunFactsToInsights(funFactPayload?.items ?? []);
    return fromApi.length > 0 ? fromApi : FALLBACK_HOME_INSIGHTS;
  }, [funFactPayload?.items, insightsLoading]);

  const insightIdsKey = useMemo(() => insights.map((item) => item.id).join('|'), [insights]);

  useEffect(() => {
    setActiveInsight(0);
    carouselRef.current?.scrollToIndex({ index: 0, animated: false });
  }, [insightIdsKey]);

  useEffect(() => {
    if (insights.length <= 1) return;
    const timer = setInterval(() => {
      setActiveInsight((prev) => {
        const next = (prev + 1) % insights.length;
        carouselRef.current?.scrollToIndex({ index: next, animated: true });
        return next;
      });
    }, 4200);
    return () => clearInterval(timer);
  }, [insights.length]);

  const headerVm = useMemo(() => {
    const profile = me?.profile;
    const meta = me?.user?.user_metadata as Record<string, unknown> | undefined;
    const userRaw = me?.user as Record<string, unknown> | undefined;
    const display =
      profile?.full_name?.trim() ||
      (typeof meta?.full_name === 'string' ? meta.full_name.trim() : '') ||
      (typeof meta?.username === 'string' ? meta.username.trim() : '') ||
      '';
    const first = firstNameFromDisplay(display || 'Joueur');
    const initials = initialsFromName(display || first);
    const score = profile?.total_score ?? 0;
    const levelCode = levelCodeFromScore(score);
    const progressDetail = getLevelProgressDetail(score);
    const progress = progressDetail.progress;
    const { left, right } = levelProgressEndpoints(score);
    const createdRaw = (profile as { created_at?: string } | undefined)?.created_at ?? userRaw?.created_at;
    const createdAt = typeof createdRaw === 'string' ? createdRaw : undefined;
    const clockLabel = formatJoursLabel(elapsedDaysSince(createdAt));
    const loadingPlaceholders = Boolean(token?.trim()) && meLoading && !profile;
    const gender = resolveProfileGender(
      (profile as Record<string, unknown> | undefined)?.gender,
      meta?.gender,
    );

    return {
      userId: me?.user?.id,
      avatarInitial: initials,
      avatarUri: getUserAvatarUri(
        me?.user?.id ?? 'me',
        profile?.avatar_url ?? (typeof meta?.avatar_url === 'string' ? meta.avatar_url : undefined),
        gender,
      ),
      displayNameWithEmoji: loadingPlaceholders ? '··· 👋' : `${first} 👋`,
      totalScoreDisplay: loadingPlaceholders ? '—' : String(score),
      levelLabel: formatLevelCodeLabel(levelCode),
      levelCode,
      rankLabel: leaderboardMe?.rank ? `#${leaderboardMe.rank}` : '#—',
      streakOrDaysLabel: loadingPlaceholders ? '···' : clockLabel,
      progressLabelLeft: left,
      progressLabelRight: right,
      pointsRemainingLabel: loadingPlaceholders ? '···' : progressDetail.remainingLabel,
      progressPercentLabel: loadingPlaceholders ? '' : `${progressDetail.percent}%`,
      progress,
    };
  }, [leaderboardMe?.rank, me, meLoading, token]);

  const leaderboardUsers = useMemo<HomeLeaderboardUser[]>(
    () =>
      leaderboardRows.map((row, idx) => ({
        id: row.id,
        name: row.displayName,
        points: row.score,
        avatar: row.avatarUrl,
        rank: row.rank || idx + 1,
      })),
    [leaderboardRows],
  );

  return (
    <View style={styles.root}>
      <LinearGradient colors={['#FFFFFF', '#F8F8F8']} style={styles.bgGradient} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 14,
            paddingHorizontal: Spacing.screenHorizontal,
            paddingBottom: HOME_SCROLL_CLEARANCE + insets.bottom,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.column, { maxWidth: contentWidth }]}>
          <HomeTopNavbar
            notificationCount={unreadCount}
            onPressSearch={goToSearch}
            onPressNotifications={() => void openNotifications()}
            onPressMenu={openSettingsMenu}
          />

          <HomeHeaderCard
            glowOpacity={glowAnim}
            progress={headerVm.progress}
            userId={headerVm.userId}
            avatarInitial={headerVm.avatarInitial}
            avatarUri={headerVm.avatarUri}
            displayNameWithEmoji={headerVm.displayNameWithEmoji}
            totalScoreDisplay={headerVm.totalScoreDisplay}
            levelLabel={headerVm.levelLabel}
            levelCode={headerVm.levelCode}
            featuredBadge={featuredBadge}
            rankLabel={headerVm.rankLabel}
            streakOrDaysLabel={headerVm.streakOrDaysLabel}
            progressLabelLeft={headerVm.progressLabelLeft}
            progressLabelRight={headerVm.progressLabelRight}
            pointsRemainingLabel={headerVm.pointsRemainingLabel}
            progressPercentLabel={headerVm.progressPercentLabel}
            onPressAvatar={goToProfile}
          />

          <PremiumStatusCard
            mode={premiumCardMode({
              loading: meLoading,
              error: Boolean(meError),
              premium: me?.premium,
            })}
            title={
              premiumStatusPresentation({
                loading: meLoading,
                error: Boolean(meError),
                premium: me?.premium,
              }).title
            }
            body={
              premiumStatusPresentation({
                loading: meLoading,
                error: Boolean(meError),
                premium: me?.premium,
              }).body
            }
            onPressPremium={() => router.push(Routes.PREMIUM)}
            featuredBadge={featuredBadge}
          />

          {insightsLoading || insights.length > 0 ? (
            <View style={styles.section}>
              <HomeSectionTitle title="Le savoir du jour" />
              <HomeInsightCarousel
                insights={insights}
                contentWidth={contentWidth}
                activeIndex={activeInsight}
                onChangeIndex={setActiveInsight}
                carouselRef={carouselRef}
                loading={insightsLoading}
              />
            </View>
          ) : null}

          <View style={styles.section}>
            <HomeExpressChip onPress={goToExpress} />
            <HomeSectionTitle title="Quizz du jour" action="Voir tout" onActionPress={goToAllCategories} />
            <HomeDailyQuizSection
              quizzes={dailyQuizzes?.items ?? []}
              loading={dailyQuizzesLoading && !dailyQuizzes}
              error={dailyQuizzesError && !dailyQuizzes}
              onRetry={() => void refetchDailyQuizzes()}
              onPressQuiz={goToDailyQuiz}
            />
          </View>

          <HomeChallengeFriendSection userId={me?.user?.id} isVisitor={isVisitor} />

          <HomeActionTiles
            onTilePress={goToDefisTile}
            loading={defisDashboardLoading && !defisDashboard}
            error={
              defisDashboardError && !defisDashboard
                ? defisDashboardErrorValue instanceof Error
                  ? defisDashboardErrorValue
                  : 'Impossible de charger Challenge et Tournoi.'
                : null
            }
            onRetry={() => void refetchDefisDashboard()}
            counts={{
              challenge: defisDashboard?.activeChallengeCount ?? 0,
              tournament: defisDashboard?.activeTournamentCount ?? 0,
            }}
            activePulse={{
              challenge: (defisDashboard?.activeChallengeCount ?? 0) > 0,
              tournament: (defisDashboard?.activeTournamentCount ?? 0) > 0,
              duel: (defisDashboard?.pendingDuelCount ?? 0) > 0,
            }}
          />

          <Pressable style={styles.section} onPress={goToScoreboard} accessibilityRole="button">
            <HomeSectionTitle
              title="Top classement"
              action="Voir complet"
              onActionPress={goToScoreboard}
            />
            <HomeLeaderboardSection
              users={leaderboardUsers}
              onPressAvatar={(userId) => router.push(buildUserProfileHref(userId))}
            />
          </Pressable>

          <View style={styles.section}>
            <HomeSectionTitle title="Voir mes récompenses" />
            <HomeRewardsSection />
          </View>
        </View>
      </ScrollView>

      <HomeBottomNav height={HOME_SCROLL_CLEARANCE} />

      <HomeNotificationsSheet
        visible={notificationsVisible}
        loading={notificationsLoading}
        items={notifications}
        unreadCount={unreadCount}
        actionId={notificationActionId}
        onClose={() => setNotificationsVisible(false)}
        onMarkAllRead={() => void markAllRead()}
        onPressItem={(item) => void handleNotificationPress(item)}
        onSwipeDelete={requestDelete}
        onAcceptFriend={(id) => void acceptFriend(id)}
        onRejectFriend={(id) => void rejectFriend(id)}
        onAcceptDuel={(item) => void onAcceptDuelNotification(item)}
        onRejectDuel={(item) => void onRejectDuelNotification(item)}
        onSeeAll={() => {
          setNotificationsVisible(false);
          router.push(Routes.SETTINGS_NOTIFICATIONS);
        }}
      />
      <NotificationMessageModal item={messageItem} fonts={{}} onClose={closeMessage} />
      <NotificationDeleteConfirmModal
        item={deleteTarget}
        busy={deleteBusy}
        fonts={{}}
        onCancel={cancelDelete}
        onConfirm={() => void confirmDelete()}
      />
      <HomeSettingsDrawer
        visible={settingsDrawerVisible}
        onClose={() => setSettingsDrawerVisible(false)}
        isVisitor={isVisitor}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8F8F8' },
  bgGradient: { ...StyleSheet.absoluteFillObject },
  scroll: { flex: 1 },
  scrollContent: { alignItems: 'center' },
  column: { width: '100%', gap: 22 },
  section: { gap: 12 },
});
