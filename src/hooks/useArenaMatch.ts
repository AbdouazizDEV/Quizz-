import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import type { ArenaMatchView } from '@app-types/arena.types';
import { fetchArenaMatchAt, postArenaMatchAt } from '@services/arena/arenaRepository';

/** Poll adaptatif : plus serré en live / question ouverte, plus large en attente / background. */
function pollIntervalMs(match: ArenaMatchView | null, appActive: boolean): number {
  if (!appActive) return 8_000;
  if (!match) return 2_500;
  if (match.phase === 'finished') return 10_000;
  if (match.phase === 'live' || match.phase === 'sudden_death') {
    return match.question ? 1_000 : 2_000;
  }
  if (match.phase === 'checkin' || match.phase === 'registration') return 3_000;
  return 4_000;
}

export function useArenaMatch(root: string) {
  const [match, setMatch] = useState<ArenaMatchView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const matchRef = useRef<ArenaMatchView | null>(null);
  const appActiveRef = useRef(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    if (!root) return;
    try {
      const next = await fetchArenaMatchAt(root);
      matchRef.current = next;
      setMatch(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Match indisponible.');
    }
  }, [root]);

  useEffect(() => {
    if (!root) return;
    let cancelled = false;

    const clear = () => {
      if (timerRef.current != null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const schedule = () => {
      clear();
      if (cancelled) return;
      const delay = pollIntervalMs(matchRef.current, appActiveRef.current);
      timerRef.current = setTimeout(() => {
        void (async () => {
          await load();
          schedule();
        })();
      }, delay);
    };

    void load().then(schedule);

    const onAppState = (state: AppStateStatus) => {
      appActiveRef.current = state === 'active';
      if (state === 'active') {
        void load().then(schedule);
      } else {
        schedule();
      }
    };
    const sub = AppState.addEventListener('change', onAppState);

    return () => {
      cancelled = true;
      clear();
      sub.remove();
    };
  }, [load]);

  const act = useCallback(async (path: string, body?: unknown) => {
    setBusy(true);
    setError(null);
    try {
      const next = await postArenaMatchAt(root, path, body);
      matchRef.current = next;
      setMatch(next);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action refusée.');
      return false;
    } finally {
      setBusy(false);
    }
  }, [root]);

  return { match, error, busy, act };
}
