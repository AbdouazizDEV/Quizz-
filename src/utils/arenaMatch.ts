import AsyncStorage from '@react-native-async-storage/async-storage';

import type {
  ArenaMatchResult,
  ArenaMatchSchool,
  ArenaMatchView,
  ArenaNextMeeting,
} from '@app-types/arena.types';
import { fetchArenaBracketMine, fetchArenaMissions } from '@services/arena/arenaRepository';
import { formatArenaSlotTime } from '@utils/arenaDisplay';

export const ARENA_RESULT_KEY = 'quizz-arena-match-result';

export function isStageFinal(match: ArenaMatchView): boolean {
  return match.format === 'stage_final';
}

/** Nombre de joueurs requis connectés avant de lancer : 2 établissements, 5 finalistes sur scène. */
export function neededPlayers(match: ArenaMatchView): number {
  return isStageFinal(match) ? 5 : 2;
}

export function connectedSchools(match: ArenaMatchView): ArenaMatchSchool[] {
  return (match.schools ?? []).filter((school) => school.connected !== false && school.pseudonym);
}

/** Participants affichés dans la salle : finalistes scène ou établissements du match. */
export function matchParticipants(match: ArenaMatchView): ArenaMatchSchool[] {
  if (isStageFinal(match)) {
    return (match.players ?? []).map((player) => ({
      pseudonym: player.pseudonym,
      campus: player.campus,
      score: player.score,
      mine: player.mine,
      connected: player.connected,
    }));
  }
  return connectedSchools(match);
}

export function resultCopy(match: ArenaMatchView): { headline: string; message: string } {
  if (isStageFinal(match)) {
    if (match.podium?.length) {
      return {
        headline: 'Podium prêt',
        message: match.podium.map((row) => `${row.place}. ${row.pseudonym}`).join(' · '),
      };
    }
    return { headline: 'Scène terminée', message: 'Le top 3 sera affiché dès que le départage est clos.' };
  }
  const mine = (match.schools ?? []).find((school) => school.mine);
  if (match.role === 'referee' || match.mine) {
    if (match.sudden_death && match.tie) {
      return { headline: 'Mort subite', message: 'Égalité après les questions. L’arbitre lance le départage.' };
    }
    if (match.tie) {
      return { headline: 'Match nul', message: 'Les deux établissements ont le même nombre de bonnes réponses.' };
    }
    return {
      headline: match.winner_campus ? `${match.winner_campus} l’emporte` : 'Match terminé',
      message: 'Le score du match est affiché ici.',
    };
  }
  if (match.tie) {
    return { headline: 'Match nul', message: 'Mort subite : le premier point tranche.' };
  }
  if (mine && match.winner_campus === mine.campus) {
    return { headline: 'Félicitations', message: 'Ton établissement remporte le match. Garde ce rythme.' };
  }
  return { headline: 'Belle bataille', message: 'Ton établissement revient plus fort au prochain rendez-vous.' };
}

export async function rememberArenaResult(
  match: ArenaMatchView,
  current: { universe?: string; code?: string },
): Promise<void> {
  const next = await nextMeeting(current).catch(() => null);
  const copy = resultCopy(match);
  const schools = isStageFinal(match) ? matchParticipants(match) : (match.schools ?? []);
  const payload: ArenaMatchResult = {
    label: match.label,
    tie: match.tie,
    winner_campus: match.winner_campus,
    schools,
    refereeView: match.role === 'referee',
    mineCampus: schools.find((school) => school.mine)?.campus ?? null,
    headline: copy.headline,
    message: copy.message,
    next,
  };
  await AsyncStorage.setItem(ARENA_RESULT_KEY, JSON.stringify(payload));
}

export async function readArenaResult(): Promise<ArenaMatchResult | null> {
  const raw = await AsyncStorage.getItem(ARENA_RESULT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ArenaMatchResult;
  } catch {
    await AsyncStorage.removeItem(ARENA_RESULT_KEY);
    return null;
  }
}

export async function clearArenaResult(): Promise<void> {
  await AsyncStorage.removeItem(ARENA_RESULT_KEY);
}

async function nextMeeting(current: { universe?: string; code?: string }): Promise<ArenaNextMeeting | null> {
  const [missions, duties] = await Promise.all([
    fetchArenaMissions().catch(() => null),
    fetchArenaBracketMine().catch(() => [] as Awaited<ReturnType<typeof fetchArenaBracketMine>>),
  ]);
  const upcoming: Array<ArenaNextMeeting & { sort: number }> = [];
  for (const mission of missions?.missions ?? []) {
    if (mission.universe === current.universe || mission.state !== 'upcoming') continue;
    upcoming.push({ when: mission.opens_at, label: mission.label, sort: minutesOf(mission.opens_at) });
  }
  const now = Date.now();
  for (const duty of duties) {
    if (duty.code === current.code) continue;
    const at = new Date(duty.starts_at).getTime();
    if (Number.isNaN(at) || at <= now) continue;
    upcoming.push({
      when: formatArenaSlotTime(duty.starts_at),
      label: `${duty.home_label} contre ${duty.away_label}`,
      sort: at,
    });
  }
  upcoming.sort((left, right) => left.sort - right.sort);
  const first = upcoming[0];
  return first ? { when: first.when, label: first.label } : null;
}

function minutesOf(value: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return Number.MAX_SAFE_INTEGER;
  return Number(match[1]) * 60 + Number(match[2]);
}
