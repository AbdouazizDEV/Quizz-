export const Routes = {
  SPLASH: '/',
  WALKTHROUGH: '/(auth)/walkthrough',
  LOGIN: '/(auth)/login',
  FORGOT_PASSWORD: '/(auth)/forgot-password',
  FORGOT_PASSWORD_OTP: '/(auth)/forgot-password/otp',
  FORGOT_PASSWORD_NEW: '/(auth)/forgot-password/new-password',
  CREATE_ACCOUNT_TYPE: '/(auth)/create-account-type',
  CREATE_ACCOUNT_WORKPLACE: '/(auth)/create-account-workplace',
  CREATE_ACCOUNT_PROFILE: '/(auth)/create-account-profile',
  COMPLETE_ACCOUNT_TYPE: '/complete-account-type',
  COMPLETE_ACCOUNT_WORKPLACE: '/complete-account-workplace',
  COMPLETE_ACCOUNT_PROFILE: '/complete-account-profile',
  REGISTER: '/(auth)/register',
  /** Retour après clic sur le lien de confirmation (deep link quizzplus://auth/callback). */
  AUTH_EMAIL_CALLBACK: '/auth/callback',
  HOME: '/(tabs)/home',
  DEFIS: '/(tabs)/defis',
  /** Liste des catégories (grille). */
  CATEGORIES: '/categories',
  /** Quiz Express — entraînement 5 ou 10 questions. */
  EXPRESS: '/express',
  SCOREBOARD: '/scoreboard',
  PLAYERS: '/players',
  PROFILE: '/(tabs)/profile',
  STATISTICS: '/statistics',
  NETWORK: '/network',
  /** Hub Gains : classement, récompenses, cash prizes. */
  GAINS: '/gains',
  GAINS_HOW: '/gains/comment-gagner',
  GAINS_PRIZES: '/gains/prix',
  GAINS_REWARDS: '/gains/recompenses',
  GAINS_MY: '/gains/mes-gains',
  /** Scanner le QR profil d’un autre joueur (demande d’ami). */
  FRIEND_SCAN: '/friend-scan',
  /** Deep link / pont HTTPS : invitation ami (?d=…). */
  FRIEND_INVITE: '/friend',
  SETTINGS: '/settings',
  SETTINGS_PERSONAL: '/settings/personal-info',
  SETTINGS_NOTIFICATIONS: '/settings/notifications',
  SETTINGS_MUSIC: '/settings/music',
  SETTINGS_SECURITY: '/settings/security',
  SETTINGS_HELP: '/settings/help',
  SETTINGS_ABOUT: '/settings/about',
  /** Parcours Arena 2026 (inscription campus, calendrier). */
  ARENA: '/arena',
  CARNET: '/carnet',
  PREMIUM: '/premium',
  PREMIUM_COMPARE: '/premium/compare',
  PREMIUM_PLANS: '/premium/plans',
  PREMIUM_PAYMENT: '/premium/payment',
  PREMIUM_SUCCESS: '/premium/success',
} as const;

export function buildArenaMissionLiveHref(universe: string): string {
  return `/arena/missions/${encodeURIComponent(universe)}/live`;
}

export function buildArenaMissionPlayHref(universe: string): string {
  return `/arena/missions/${encodeURIComponent(universe)}/play`;
}

export function buildArenaBracketLiveHref(code: string): string {
  return `/arena/bracket/${encodeURIComponent(code)}/live`;
}

export function buildUserProfileHref(userId: string): string {
  return `/users/${encodeURIComponent(userId)}`;
}

/** Loader 5s + fetch des questions (`app/quiz/[quizId]/index`). */
export function buildQuizEntryHref(
  quizId: string,
  options?: {
    categorySlug?: string | null;
    duelId?: string | null;
    challengeId?: string | null;
    competitionId?: string | null;
    matchId?: string | null;
  },
): string {
  const id = encodeURIComponent(quizId);
  const params = new URLSearchParams();
  if (options?.categorySlug) params.set('categorySlug', options.categorySlug);
  if (options?.duelId) params.set('duelId', options.duelId);
  if (options?.challengeId) params.set('challengeId', options.challengeId);
  if (options?.competitionId) params.set('competitionId', options.competitionId);
  if (options?.matchId) params.set('matchId', options.matchId);
  const qs = params.toString();
  return qs ? `/quiz/${id}?${qs}` : `/quiz/${id}`;
}
