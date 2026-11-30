import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { DuelFriendRow } from '@components/ui/defis/DuelFriendRow';
import { DuelSentModal } from '@components/ui/defis/DuelSentModal';
import { HomeSectionTitle } from '@components/ui/home/HomeSectionTitle';
import { COLORS } from '@constants/Colors';
import { DefisRoutes } from '@constants/defisRoutes';
import { Routes } from '@constants/Routes';
import { useAppError } from '@providers/AppErrorProvider';
import type { DuelSummary } from '@app-types/challenge.types';
import { createFriendDuel } from '@services/defis/duelRepository';
import { fetchFriendsForDuelPaginated } from '@services/defis/duelFriendsSearch';

interface HomeChallengeFriendSectionProps {
  userId?: string;
  isVisitor?: boolean;
}

/** Accueil — aperçu 1 ami + accès liste / duel existant (QZ-143). */
export function HomeChallengeFriendSection({
  userId,
  isVisitor = false,
}: HomeChallengeFriendSectionProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showAppError } = useAppError();
  const [sentModal, setSentModal] = useState<{
    duel: DuelSummary;
    friendName: string;
  } | null>(null);
  const [challengingId, setChallengingId] = useState<string | null>(null);

  const enabled = Boolean(userId) && !isVisitor;

  const {
    data: friendsPage,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['home-challenge-friend-preview', userId],
    queryFn: () => fetchFriendsForDuelPaginated('', 1, 1),
    enabled,
  });

  const friend = friendsPage?.items?.[0] ?? null;
  const friendsTotal = friendsPage?.total ?? 0;

  const requireAuth = useCallback(() => {
    router.push(Routes.LOGIN);
  }, [router]);

  const goToFriendsList = useCallback(() => {
    if (isVisitor || !userId) {
      requireAuth();
      return;
    }
    router.push(DefisRoutes.duelFriendsList);
  }, [isVisitor, requireAuth, router, userId]);

  const goToNetwork = useCallback(() => {
    if (isVisitor || !userId) {
      requireAuth();
      return;
    }
    router.push(Routes.NETWORK);
  }, [isVisitor, requireAuth, router, userId]);

  const onChallengeFriend = useCallback(
    async (friendName: string, friendId: string) => {
      if (isVisitor || !userId) {
        requireAuth();
        return;
      }
      if (challengingId) return;
      setChallengingId(friendId);
      try {
        const result = await createFriendDuel(userId, friendId);
        await queryClient.invalidateQueries({ queryKey: ['duels-pending'] });
        if (result.queued) {
          Alert.alert('Duel', 'Défi enregistré — synchronisation à la reconnexion.');
          return;
        }
        if (result.data) {
          setSentModal({ duel: result.data, friendName });
        }
      } catch (error) {
        showAppError(error instanceof Error ? error.message : 'Impossible de créer le duel.', {
          title: 'Duel',
        });
      } finally {
        setChallengingId(null);
      }
    },
    [challengingId, isVisitor, queryClient, requireAuth, showAppError, userId],
  );

  const actionLabel =
    friendsTotal > 1 ? 'Voir tout' : friendsTotal === 0 ? 'Ajouter' : 'Liste';

  return (
    <View style={styles.section} accessibilityLabel="Défier un ami">
      <HomeSectionTitle
        title="Défier un ami"
        action={actionLabel}
        onActionPress={friendsTotal === 0 ? goToNetwork : goToFriendsList}
      />

      <DuelSentModal
        visible={sentModal !== null}
        friendName={sentModal?.friendName ?? ''}
        questionsCount={sentModal?.duel.questionsCount ?? 15}
        expiresAt={sentModal?.duel.expiresAt ?? new Date().toISOString()}
        onLater={() => setSentModal(null)}
        onPlayNow={() => {
          const duelId = sentModal?.duel.id;
          setSentModal(null);
          if (duelId) router.push(DefisRoutes.duelDetail(duelId));
        }}
      />

      {isVisitor || !userId ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Connecte-toi pour défier un ami en duel.</Text>
          <Pressable style={styles.cta} onPress={requireAuth}>
            <Text style={styles.ctaText}>Se connecter</Text>
          </Pressable>
        </View>
      ) : isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : isError ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Impossible de charger tes amis.</Text>
          <Pressable style={styles.cta} onPress={() => void refetch()}>
            <Text style={styles.ctaText}>Réessayer</Text>
          </Pressable>
        </View>
      ) : !friend ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            Aucun ami pour le moment. Ajoute des joueurs pour lancer un duel.
          </Text>
          <Pressable style={styles.cta} onPress={goToNetwork}>
            <Text style={styles.ctaText}>Voir mon réseau</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.card}>
          <DuelFriendRow
            friend={friend}
            onChallenge={() => void onChallengeFriend(friend.displayName, friend.id)}
          />
          <Pressable
            style={styles.more}
            onPress={goToFriendsList}
            accessibilityRole="button"
            accessibilityLabel={
              friendsTotal > 1 ? `Voir tout (${friendsTotal})` : 'Voir la liste'
            }
          >
            <Text style={styles.moreText}>
              {friendsTotal > 1 ? `Voir tout (${friendsTotal}) →` : 'Voir la liste →'}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 8,
    marginBottom: 4,
  },
  card: {
    gap: 4,
  },
  empty: {
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  cta: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryDark,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  ctaText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    color: '#fff',
  },
  more: {
    alignSelf: 'flex-end',
    paddingVertical: 4,
  },
  moreText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  loading: {
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
