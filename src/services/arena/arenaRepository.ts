import { isAxiosError } from 'axios';

import { AppConfig } from '@config';
import type {
  ArenaBracketDuty,
  ArenaCampusCupPayload,
  ArenaEdition,
  ArenaFinalistsPayload,
  ArenaGrandeFinalePayload,
  ArenaMatchView,
  ArenaMissionAttempt,
  ArenaMeResponse,
  ArenaMissionBoard,
  ArenaPublicParticipant,
  ArenaRegisterResponse,
  ArenaRegistration,
} from '@app-types/arena.types';
import { apiClient } from '@services/api/apiClient';

const ARENA_PUBLIC_TIMEOUT_MS = 12_000;

function readApiErrorField(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    const body = error.response?.data;
    if (body && typeof body === 'object') {
      const message = (body as { error?: unknown }).error;
      if (typeof message === 'string' && message.trim()) {
        return message.trim();
      }
    }
  }
  return fallback;
}

/**
 * Édition publique : fetch natif pour ne pas attendre le refresh JWT (axios interceptors).
 */
export async function fetchArenaEdition(): Promise<ArenaEdition> {
  const base = AppConfig.API_BASE_URL.replace(/\/$/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ARENA_PUBLIC_TIMEOUT_MS);
  try {
    const response = await fetch(`${base}/arena/edition`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as ArenaEdition;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchArenaMe(): Promise<ArenaMeResponse> {
  const { data } = await apiClient.get<ArenaMeResponse>('/arena/me');
  return data;
}

export async function registerArenaCampus(
  campusId: string,
  options: { regulationConsent?: boolean } = {},
): Promise<ArenaRegisterResponse> {
  try {
    const { data } = await apiClient.post<ArenaRegisterResponse>('/arena/register', {
      campus_id: campusId,
      regulation_consent: options.regulationConsent === true ? true : undefined,
    });
    return data;
  } catch (error) {
    throw new Error(readApiErrorField(error, 'Inscription Arena impossible pour le moment.'));
  }
}

export async function fetchArenaParticipants(): Promise<ArenaPublicParticipant[]> {
  const { data } = await apiClient.get<{ participants: ArenaPublicParticipant[] }>('/arena/participants');
  return data.participants ?? [];
}

export async function submitArenaDocument(reference: string): Promise<ArenaRegistration> {
  try {
    const { data } = await apiClient.post<{ registration: ArenaRegistration }>('/arena/me/document', {
      reference,
    });
    return data.registration;
  } catch (error) {
    throw new Error(readApiErrorField(error, 'Le numéro étudiant n’a pas été enregistré.'));
  }
}

export async function fetchArenaMissions(): Promise<ArenaMissionBoard | null> {
  const { data } = await apiClient.get<ArenaMissionBoard>('/arena/missions');
  return data;
}

export async function acceptArenaPartnerConsent(): Promise<string> {
  try {
    const { data } = await apiClient.post<{ partner_consent_at: string }>('/arena/me/partner-consent', {
      accepted: true,
    });
    return data.partner_consent_at;
  } catch (error) {
    throw new Error(readApiErrorField(error, 'Le consentement partenaire n’a pas été enregistré.'));
  }
}

export async function patchArenaCampus(campusId: string): Promise<ArenaRegistration> {
  try {
    const { data } = await apiClient.patch<{ registration?: ArenaRegistration } & ArenaRegistration>(
      '/arena/campus',
      { campus_id: campusId },
    );
    if (data && typeof data === 'object' && data.registration) {
      return data.registration;
    }
    return data as ArenaRegistration;
  } catch (error) {
    throw new Error(readApiErrorField(error, 'Changement de campus impossible pour le moment.'));
  }
}

export async function fetchArenaMatchAt(root: string): Promise<ArenaMatchView> {
  try {
    const { data } = await apiClient.get<ArenaMatchView>(root);
    return data;
  } catch (error) {
    throw new Error(readApiErrorField(error, 'Match indisponible.'));
  }
}

export async function postArenaMatchAt(root: string, path: string, body?: unknown): Promise<ArenaMatchView> {
  try {
    const { data } = await apiClient.post<ArenaMatchView>(`${root}/${path}`, body ?? {});
    return data;
  } catch (error) {
    throw new Error(readApiErrorField(error, 'Action refusée.'));
  }
}

export interface ArenaFinalistsResult {
  payload: ArenaFinalistsPayload | null;
  note: string | null;
}

/** Top 20 publié. Sans campus_id, l’API renvoie le premier campus de la vague. */
export async function fetchArenaFinalists(campusId?: string): Promise<ArenaFinalistsResult> {
  try {
    const { data } = await apiClient.get<ArenaFinalistsPayload>('/arena/finalists', {
      params: campusId ? { campus_id: campusId } : undefined,
    });
    return { payload: data, note: null };
  } catch (error) {
    return { payload: null, note: readApiErrorField(error, '') || null };
  }
}

export async function fetchArenaCampusCup(): Promise<ArenaCampusCupPayload | null> {
  try {
    const { data } = await apiClient.get<ArenaCampusCupPayload>('/arena/campus-cup');
    return data;
  } catch {
    return null;
  }
}

export async function fetchArenaGrandeFinale(): Promise<ArenaGrandeFinalePayload | null> {
  try {
    const { data } = await apiClient.get<ArenaGrandeFinalePayload>('/arena/grande-finale');
    return data;
  } catch {
    return null;
  }
}

/** Ouvre ou reprend la tentative solo d’une mission (idempotent côté serveur). */
export async function startArenaMissionAttempt(universe: string): Promise<ArenaMissionAttempt> {
  try {
    const { data } = await apiClient.post<ArenaMissionAttempt>(
      `/arena/missions/${encodeURIComponent(universe)}/attempt`,
    );
    return data;
  } catch (error) {
    throw new Error(readApiErrorField(error, 'Mission indisponible.'));
  }
}

export async function answerArenaMission(
  universe: string,
  position: number,
  optionId: string,
): Promise<ArenaMissionAttempt> {
  try {
    const { data } = await apiClient.post<ArenaMissionAttempt>(
      `/arena/missions/${encodeURIComponent(universe)}/answers`,
      { position, option_id: optionId },
    );
    return data;
  } catch (error) {
    throw new Error(readApiErrorField(error, 'Réponse refusée.'));
  }
}

/** QZ-221 — signal blur/focus (détection seule, aucune sanction). */
export async function reportArenaMissionIntegritySignal(
  universe: string,
  kind: 'screen_blur' | 'screen_focus',
  position?: number,
): Promise<void> {
  try {
    await apiClient.post(`/arena/missions/${encodeURIComponent(universe)}/integrity-signal`, {
      kind,
      platform: 'android',
      position,
    });
  } catch {
    /* best-effort : ne jamais bloquer le jeu */
  }
}

export async function fetchArenaBracketMine(): Promise<ArenaBracketDuty[]> {
  const { data } = await apiClient.get<{ matches: ArenaBracketDuty[] }>('/arena/bracket/mine');
  return data.matches ?? [];
}

export interface ArenaBracketSide {
  pseudonym: string;
  campus: string | null;
}

export interface ArenaBracketMatch {
  code: string;
  poule: string | null;
  starts_at: string;
  home_label: string;
  away_label: string;
  home: ArenaBracketSide | null;
  away: ArenaBracketSide | null;
}

export interface ArenaBracketRound {
  round: string;
  label: string;
  matches: ArenaBracketMatch[];
}

export interface ArenaBracketView {
  starts_on: string;
  rule: string;
  rounds: ArenaBracketRound[];
}

export async function fetchArenaBracket(): Promise<ArenaBracketView> {
  try {
    const { data } = await apiClient.get<ArenaBracketView>('/arena/bracket');
    return data;
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) {
      throw new Error('Le tableau s’affiche après la publication du Top 20 définitif.');
    }
    throw new Error(readApiErrorField(error, 'Le tableau est indisponible.'));
  }
}
