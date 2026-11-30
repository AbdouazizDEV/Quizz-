import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import type { ProfileTabId } from '@app-types/profile.types';
import { ProfileAvatarActionSheet } from '@components/ui/profile/ProfileAvatarActionSheet';
import { CoverPhotoChangeModal } from '@components/ui/profile/CoverPhotoChangeModal';
import { BadgeChip } from '@components/ui/badges/BadgeChip';
import { ProfileHeaderSection } from '@components/ui/profile/ProfileHeaderSection';
import { profileFonts } from '@components/ui/profile/ProfileFonts';
import { HomeBottomNav } from '@components/ui/home/HomeBottomNav';
import { ProfileNavbar } from '@components/ui/profile/ProfileNavbar';
import { ProfileSegmentedTabs } from '@components/ui/profile/ProfileSegmentedTabs';
import { ProfileTabContent } from '@components/ui/profile/ProfileTabContent';
import { StatisticsNavbar } from '@components/ui/statistics/StatisticsNavbar';
import { Routes } from '@constants/Routes';
import { Spacing } from '@constants/Spacing';
import { pickFeaturedBadge } from '@constants/westAfricanBadges';
import { useAuthMe } from '@hooks/useAuthMe';
import { usePlayerBadges } from '@hooks/usePlayerBadges';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { useProfileScreenData } from '@hooks/useProfileScreenData';
import { isOfflineCacheMissError } from '@services/offline';
import { getCoverPhotoPickerService } from '@services/profile/coverPhotoPickerInstance';
import { ApiConnectionFollowService } from '@services/network/ApiConnectionFollowService';
import { uploadMyAvatar } from '@services/profile/profileAvatarApi';
import { uploadMyCover } from '@services/profile/profileCoverApi';
import { useAppError } from '@providers/AppErrorProvider';
import { getLevelProgressDetail } from '@utils/levelDisplay';
import { premiumStatusPresentation } from '@utils/premiumStatusCopy';

const BOTTOM_NAV_HEIGHT = 86;

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { showAppError } = useAppError();
  const params = useLocalSearchParams<{ userId?: string }>();
  const viewedUserId = typeof params.userId === 'string' ? params.userId : undefined;
  const isExternalProfile = Boolean(viewedUserId);
  const { width: screenWidth } = useWindowDimensions();
  const contentWidth = Math.min(screenWidth - Spacing.screenHorizontal * 2, Spacing.onboardingMaxWidth);

  const fonts = profileFonts;

  const { data: authMe, loading: meLoading, error: meError, refetch: refetchAuthMe } = useAuthMe();
  const { badges } = usePlayerBadges();
  const featuredBadge = pickFeaturedBadge(badges);
  const earnedBadges = useMemo(() => badges.filter((badge) => badge.earned), [badges]);
  const profileUserId = viewedUserId ?? authMe?.user?.id;
  const progressDetail = useMemo(
    () => getLevelProgressDetail(authMe?.profile?.total_score ?? 0),
    [authMe?.profile?.total_score],
  );
  const { isOnline } = useNetworkStatus();
  const { data, loading, error, refetch } = useProfileScreenData(
    profileUserId,
    !isExternalProfile && !authMe,
  );
  const [tab, setTab] = useState<ProfileTabId>('quizzo');
  const [coverModalVisible, setCoverModalVisible] = useState(false);
  const [avatarSheetVisible, setAvatarSheetVisible] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [coverBusy, setCoverBusy] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [relationshipOverride, setRelationshipOverride] = useState<
    'self' | 'none' | 'pending' | 'friends' | null
  >(null);

  const effectiveRelationship = relationshipOverride ?? data?.identity.viewerRelationship ?? 'none';

  const identityActionVm = useMemo(() => {
    if (!isExternalProfile) {
      return {
        label: 'Modifier le profil',
        variant: 'primary' as const,
        disabled: false,
      };
    }
    if (effectiveRelationship === 'friends') {
      return {
        label: data?.identity.gender === 'female' ? 'Amie' : 'Ami',
        variant: 'friend' as const,
        disabled: true,
      };
    }
    if (effectiveRelationship === 'pending') {
      return {
        label: 'En attente',
        variant: 'pending' as const,
        disabled: true,
      };
    }
    return {
      label: 'Suivre',
      variant: 'primary' as const,
      disabled: followBusy,
    };
  }, [data?.identity.gender, effectiveRelationship, followBusy, isExternalProfile]);

  const onEditProfile = useCallback(() => {
    if (isExternalProfile) {
      if (!viewedUserId) return;
      void (async () => {
        try {
          setFollowBusy(true);
          await new ApiConnectionFollowService().setFollowing(viewedUserId, true);
          setRelationshipOverride('pending');
          Alert.alert('Demande envoyée', "La demande d'ami a été envoyée.");
        } catch {
          showAppError("Impossible d'envoyer la demande d'ami.", { title: 'Demande d\'ami' });
        } finally {
          setFollowBusy(false);
        }
      })();
      return;
    }
    setAvatarSheetVisible(true);
  }, [isExternalProfile, viewedUserId, showAppError]);

  const onCarnet = useCallback(() => {
    router.push(Routes.CARNET);
  }, [router]);

  const onSettings = useCallback(() => {
    router.push(Routes.SETTINGS);
  }, [router]);

  const onActivity = useCallback(() => {
    router.push(Routes.STATISTICS);
  }, [router]);

  const onDirectMessages = useCallback(() => {
    router.push(Routes.NETWORK);
  }, [router]);


  useFocusEffect(
    useCallback(() => {
      setRelationshipOverride(null);
      void refetch();
      if (!isExternalProfile) {
        void refetchAuthMe({ force: true });
      }
    }, [isExternalProfile, refetch, refetchAuthMe]),
  );

  const onChooseCoverPhoto = useCallback(async () => {
    try {
      setCoverBusy(true);
      await refetchAuthMe({ force: true });
      const picker = getCoverPhotoPickerService();
      const result = await picker.openPicker({ aspect: [16, 9], quality: 0.45 });
      setCoverModalVisible(false);
      if (result.cancelled) return;
      if (!result.base64) {
        showAppError("Impossible de lire l'image sélectionnée.", { title: 'Image' });
        return;
      }
      await uploadMyCover(result.base64);
      void refetch();
      void refetchAuthMe({ force: true });
      Alert.alert('Profil', 'Photo de couverture mise à jour.');
    } catch (e) {
      showAppError(
        e instanceof Error ? e.message : 'Mise à jour de la couverture impossible.',
        { title: 'Profil' },
      );
    } finally {
      setCoverBusy(false);
    }
  }, [refetch, refetchAuthMe, showAppError]);

  const onChooseAvatarFromGallery = useCallback(async () => {
    try {
      setAvatarBusy(true);
      await refetchAuthMe({ force: true });
      const picker = getCoverPhotoPickerService();
      const result =
        typeof picker.openAvatarPicker === 'function'
          ? await picker.openAvatarPicker()
          : await picker.openPicker({ aspect: [1, 1], quality: 0.4 });
      if (result.cancelled) return;
      if (!result.base64) {
        showAppError("Impossible de lire l'image sélectionnée.", { title: 'Image' });
        return;
      }
      await uploadMyAvatar(result.base64);
      setAvatarSheetVisible(false);
      void refetch();
      void refetchAuthMe({ force: true });
      Alert.alert('Profil', 'Avatar mis à jour avec succès.');
    } catch (e) {
      showAppError(
        e instanceof Error ? e.message : "Mise à jour de l'avatar impossible.",
        { title: 'Profil' },
      );
    } finally {
      setAvatarBusy(false);
    }
  }, [refetch, refetchAuthMe, showAppError]);

  return (
    <View style={styles.root}>
      <LinearGradient colors={['#FFFFFF', '#F8F8F8']} style={StyleSheet.absoluteFillObject} />

      {loading && !data ? (
        <View style={[styles.centered, { paddingTop: insets.top }]}>
          <ActivityIndicator size="large" color="#212121" />
        </View>
      ) : error ? (
        <View style={[styles.centered, { paddingTop: insets.top, paddingHorizontal: 24 }]}>
          <Text style={styles.errorText}>
            {error && isOfflineCacheMissError(error)
              ? error.message
              : 'Impossible de charger le profil.'}
          </Text>
          <Text style={styles.retry} onPress={() => refetch()}>
            Réessayer
          </Text>
        </View>
      ) : data ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: insets.top + 16,
              paddingHorizontal: 24,
              paddingBottom: BOTTOM_NAV_HEIGHT + insets.bottom + 28,
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.column, { maxWidth: contentWidth, width: '100%' }]}>
            {!isOnline ? (
              <Text style={styles.offlineHint}>
                Données en cache — reconnectez-vous pour actualiser.
              </Text>
            ) : null}

            {isExternalProfile ? (
              <StatisticsNavbar
                title={data.identity.displayName}
                fonts={fonts}
                onBack={() => router.back()}
                fullWidth
                rightAction={{ type: 'more', onPress: () => Alert.alert('Menu', 'Options à venir.') }}
              />
            ) : (
              <ProfileNavbar
                title="Profil"
                fonts={fonts}
                actions={{
                  onCarnet,
                  onSettings,
                  onDirectMessages,
                  onActivity,
                }}
              />
            )}

            <View style={styles.body}>
              <ProfileHeaderSection
                coverUri={data.identity.coverUri}
                displayName={data.identity.displayName}
                handle={data.identity.handle}
                avatarUri={data.identity.avatarUri}
                stats={data.stats}
                fonts={fonts}
                onEditProfile={onEditProfile}
                onPressChangeCover={() => setCoverModalVisible(true)}
                coverEditable={!isExternalProfile}
                identityActionLabel={identityActionVm.label}
                identityActionVariant={identityActionVm.variant}
                identityActionDisabled={identityActionVm.disabled}
                showInsightsCarousel={!isExternalProfile}
                progressDetail={progressDetail}
                quizzesCompleted={data.quizTotalCount}
                streakDays={authMe?.profile?.streak_days ?? 0}
                isPremium={authMe?.premium?.status === 'active'}
                premiumTitle={
                  premiumStatusPresentation({
                    loading: meLoading,
                    error: Boolean(meError),
                    premium: authMe?.premium,
                  }).title
                }
                premiumBody={
                  premiumStatusPresentation({
                    loading: meLoading,
                    error: Boolean(meError),
                    premium: authMe?.premium,
                  }).body
                }
                premiumContract={authMe?.premium}
                earnedBadges={!isExternalProfile ? earnedBadges : undefined}
                badgeSlot={
                  !isExternalProfile && featuredBadge ? <BadgeChip badge={featuredBadge} /> : null
                }
              />

              <ProfileSegmentedTabs active={tab} onChange={setTab} fonts={fonts} />

              <ProfileTabContent
                tab={tab}
                quizzes={data.quizzes}
                fonts={fonts}
              />
            </View>
          </View>
        </ScrollView>
      ) : null}

      <HomeBottomNav height={BOTTOM_NAV_HEIGHT} />

      {!isExternalProfile ? (
        <>
          <CoverPhotoChangeModal
            visible={coverModalVisible}
            onClose={() => setCoverModalVisible(false)}
            onChoosePhoto={onChooseCoverPhoto}
            fonts={fonts}
          />
          <ProfileAvatarActionSheet
            visible={avatarSheetVisible}
            onClose={() => setAvatarSheetVisible(false)}
            onPickGallery={() => void onChooseAvatarFromGallery()}
            fonts={fonts}
          />
        </>
      ) : null}
      {avatarBusy || coverBusy ? (
        <View style={styles.avatarBusyOverlay}>
          <ActivityIndicator size="large" color="#FFFFFF" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  scrollContent: {
    alignItems: 'center',
    gap: 28,
  },
  column: {
    alignItems: 'flex-start',
    gap: 24,
  },
  body: {
    width: '100%',
    gap: 24,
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
  offlineHint: {
    fontSize: 12,
    color: '#757575',
    fontFamily: 'Nunito_600SemiBold',
    width: '100%',
  },
  avatarBusyOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
