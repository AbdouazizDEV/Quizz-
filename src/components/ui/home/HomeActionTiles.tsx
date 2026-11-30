import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HomeActionTileCard } from '@components/ui/home/HomeActionTileCard';
import {
  HOME_ACTION_TILES,
  type HomeActionTileId,
} from '@constants/homeActionTiles';
import { titleText } from '@constants/appText';
import { COLORS } from '@constants/Colors';

interface HomeActionTilesProps {
  onTilePress?: (tileId: HomeActionTileId) => void;
  activePulse?: Partial<Record<HomeActionTileId, boolean>>;
  counts?: Partial<Record<'challenge' | 'tournament', number>>;
  loading?: boolean;
  error?: Error | string | null;
  onRetry?: () => void;
}

export function HomeActionTiles({
  onTilePress,
  activePulse,
  counts,
  loading,
  error,
  onRetry,
}: HomeActionTilesProps) {
  const errorMessage =
    error == null ? null : error instanceof Error ? error.message : String(error);

  return (
    <View style={styles.block}>
      {errorMessage ? (
        <View style={styles.state} accessibilityRole="alert">
          <Text style={styles.stateMsg}>
            {errorMessage || 'Impossible de charger Challenge et Tournoi.'}
          </Text>
          {onRetry ? (
            <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
              <Text style={styles.retryText}>Réessayer</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={[styles.row, errorMessage ? styles.rowDimmed : null]}>
        {HOME_ACTION_TILES.map((tile, index) => {
          const count =
            tile.id === 'challenge' || tile.id === 'tournament' ? counts?.[tile.id] : undefined;
          const badgeLabel =
            tile.id === 'duel'
              ? undefined
              : errorMessage
                ? '—'
                : loading
                  ? '…'
                  : count != null
                    ? String(count)
                    : '0';
          return (
            <HomeActionTileCard
              key={tile.id}
              tile={tile}
              index={index}
              badgePulse={!errorMessage && (activePulse?.[tile.id] ?? false)}
              badgeLabel={badgeLabel}
              onPress={
                errorMessage
                  ? undefined
                  : onTilePress
                    ? () => onTilePress(tile.id)
                    : undefined
              }
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 10 },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  rowDimmed: { opacity: 0.55 },
  state: {
    gap: 8,
    paddingVertical: 4,
  },
  stateMsg: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary ?? '#6b6b7b',
    fontWeight: '600',
  },
  retry: {
    alignSelf: 'flex-start',
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    fontSize: 14,
    ...titleText,
    color: COLORS.primary,
  },
});
