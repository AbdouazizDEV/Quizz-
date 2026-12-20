export interface ArenaCampus {
  id: string;
  code: string;
  name: string;
  acronym?: string;
  logo_url?: string | null;
  city?: string | null;
  wave?: number | null;
  lifecycle_status?: string;
  role: 'priority' | 'backup' | string;
  prospect_order: number;
  is_active?: boolean;
}

export interface ArenaEditionSettings {
  registration_goal?: number;
  verification_mode?: string;
  require_regulation_consent?: boolean;
  allow_player_campus_change?: boolean;
  mission_requires_accepted_doc?: boolean;
}

export interface ArenaPeriodCampus {
  id: string;
  code: string;
  name: string;
}

export interface ArenaPeriod {
  id: string;
  kind: string;
  label: string;
  starts_on: string;
  ends_on: string;
  sort_order: number;
  campus: ArenaPeriodCampus | null;
  campus_confirmed_at?: string | null;
}

export interface ArenaEditionSchedule {
  daily_open_hours: string[];
  weekday_closes_at: string;
  friday_appeal_until: string;
}

export interface ArenaPageContent {
  hero_title: string;
  hero_badge: string;
  intro: string;
  calendar_note: string;
  tab_labels: {
    inscription: string;
    classement: string;
    finalistes: string;
    missions: string;
    calendrier: string;
    pedigree: string;
  };
  inscription: {
    title: string;
    lead: string;
    document_accepted: string;
    document_rejected: string;
    document_pending: string;
    document_required: string;
    partner_title: string;
    partner_lead: string;
    partner_done: string;
    partner_cta: string;
    visibility_title: string;
  };
  classement: {
    title: string;
    lead: string;
    friday_callout: string;
    empty: string;
  };
  finalistes: {
    title: string;
    empty_note: string;
    pending_note: string;
    hat_copy: string;
  };
  missions: {
    title: string;
    friday_callout: string;
    empty: string;
    quiz_section_title: string;
    live_section_title: string;
    live_empty: string;
    tie_break_mine: string;
    tie_break_other: string;
  };
  calendrier: {
    title: string;
    weekday_line: string;
    friday_line: string;
    saturday_line: string;
  };
  pedigree: { lead: string };
  phase_labels: Record<string, string>;
  mission_state_labels: Record<string, string>;
}

export interface ArenaEdition {
  edition_key: string;
  timezone: string;
  status: string;
  premium_expires_at: string;
  schedule: ArenaEditionSchedule;
  settings?: ArenaEditionSettings;
  page_content?: ArenaPageContent;
  campuses: ArenaCampus[];
  periods: ArenaPeriod[];
}

export interface ArenaRegistrationCampus {
  id: string;
  code: string;
  name: string;
  acronym?: string;
  logo_url?: string | null;
}

export interface ArenaRegistration {
  status: string;
  document_status: string;
  document_submitted?: boolean;
  student_number?: string | null;
  document_note?: string | null;
  regulation_consented?: boolean;
  campus: ArenaRegistrationCampus;
  created_at: string;
}

export interface ArenaMissionSlot {
  universe: string;
  label: string;
  opens_at: string;
  closes_at: string;
  state: string;
  accepts_answers: boolean;
  reason: string;
  refereed?: boolean;
  mine?: boolean;
}

export interface ArenaMissionBoard {
  timezone: string;
  phase: string;
  missions: ArenaMissionSlot[];
  tie_break: { window_open: boolean; reopens_missions: boolean; can_enter: boolean };
  finals?: { open: boolean; reason: string };
}

export interface ArenaFinalist {
  rank: number;
  pseudonym: string;
  campus: string;
  score: number;
  correct_time_ms?: number;
}

export interface ArenaFinalistCampus {
  id: string;
  name: string;
  acronym: string;
  logo_url: string | null;
}

export interface ArenaFinalistsPayload {
  period_id: string;
  published_at: string;
  status?: 'provisional' | 'definitive';
  appeal_until?: string | null;
  format?: 'by_campus' | 'single';
  selected_campus?: ArenaFinalistCampus | null;
  campuses?: ArenaFinalistCampus[];
  finalists: ArenaFinalist[];
}

export interface ArenaCampusCupStanding {
  rank: number;
  campus_id: string;
  campus_name: string;
  acronym: string;
  logo_url: string | null;
  score: number;
  finalists: number;
}

export interface ArenaCampusCupPayload {
  formula: string;
  formula_label: string;
  standings: ArenaCampusCupStanding[];
}

export interface ArenaGrandeFinalePayload {
  selection: string;
  selection_label: string;
  published?: boolean;
  published_at?: string | null;
  roster_count: number;
  finalists: Array<{
    rank: number;
    user_id: string;
    pseudonym: string;
    campus: string;
    score: number;
    mode?: 'campus' | 'wildcard';
  }>;
  structure: Array<{ round: string; label: string; detail: string }>;
}

export interface ArenaMissionQuestion {
  position: number;
  question_text: string;
  options: Array<{ id: string; label: string }>;
  question_seconds: number;
  remaining_ms: number;
}

export interface ArenaMissionAttempt {
  attempt_id: string;
  status: string;
  progress: { answered: number; total: number };
  awaiting_result: boolean;
  question: ArenaMissionQuestion | null;
  reason?: string;
  score?: number;
}

export interface ArenaVisibilityNotice {
  digital_public: string[];
  restricted: string[];
  recipients: string;
  partner_lead: string;
}

export interface ArenaPublicParticipant {
  user_id: string;
  pseudonym: string;
  campus: { name: string };
  score: number;
  rank: number;
}

export interface ArenaMeResponse {
  edition_key: string;
  registration: ArenaRegistration | null;
  visibility?: ArenaVisibilityNotice;
  partner_consent_at?: string | null;
  settings?: ArenaEditionSettings;
}

export interface ArenaRegisterResponse {
  created: boolean;
  registration: ArenaRegistration;
  premium?: unknown;
}

export interface ArenaMatchSchool {
  id?: string;
  pseudonym: string;
  full_name?: string | null;
  campus: string;
  avatar_url?: string | null;
  level?: string;
  points?: number;
  quizzes_completed?: number;
  streak_days?: number;
  score: number;
  mine: boolean;
  connected?: boolean;
}

/** Finaliste sur scène (format `stage_final`, top 5). */
export interface ArenaStagePlayer {
  id?: string;
  pseudonym: string;
  campus: string;
  score: number;
  place: number | null;
  mine: boolean;
  connected?: boolean;
}

export interface ArenaStagePodiumRow {
  pseudonym: string;
  campus: string;
  score: number;
  place: number | null;
}

export interface ArenaMatchQuestion {
  position: number;
  text: string;
  options?: Array<{ id: string; label: string }>;
  stage: string;
  can_answer?: boolean;
  released?: boolean;
  sudden_death?: boolean;
  proposal?: {
    pseudonym: string;
    campus: string;
    option_id: string;
    option_label: string;
    reply: boolean;
  } | null;
  correct_option_id?: string | null;
}

export interface ArenaMatchView {
  phase: string;
  opens_at: string;
  starts_at: string;
  label: string;
  referee: string;
  role: 'referee' | 'player';
  schools?: ArenaMatchSchool[];
  /** Finale scène : joueurs individuels (top 5). */
  players?: ArenaStagePlayer[];
  format?: 'stage_final' | string;
  podium?: ArenaStagePodiumRow[] | null;
  tied?: Array<{ pseudonym: string; campus: string; score: number }>;
  judged: number;
  question_count: number;
  tie: boolean;
  sudden_death?: boolean;
  winner_campus: string | null;
  manual_mode?: boolean;
  enrolled?: boolean;
  present?: boolean;
  registered?: boolean;
  mine?: boolean;
  question?: ArenaMatchQuestion | null;
  questions?: ArenaMatchQuestion[];
}

export interface ArenaBracketDuty {
  code: string;
  starts_at: string;
  home_label: string;
  away_label: string;
  mine: boolean;
}

export interface ArenaNextMeeting {
  when: string;
  label: string;
}

export interface ArenaMatchResult {
  label: string;
  tie: boolean;
  winner_campus: string | null;
  schools: ArenaMatchSchool[];
  refereeView: boolean;
  mineCampus: string | null;
  headline: string;
  message: string;
  next: ArenaNextMeeting | null;
}
