import type { ArenaCampus, ArenaEdition, ArenaPageContent, ArenaPeriod } from '@app-types/arena.types';

const DAKAR = 'Africa/Dakar';

export const FALLBACK_ARENA_PAGE_CONTENT: ArenaPageContent = {
  hero_title: 'Arena 2026',
  hero_badge: 'Compétition nationale',
  intro: 'Lun–jeu : défis individuels. Vendredi : Top 20. Samedi : Arena Live (affrontements + scène).',
  calendar_note:
    'Les dates de chaque semaine campus figurent ci-dessous. Le fuseau et les horaires sont ceux de l’édition.',
  tab_labels: {
    inscription: 'Inscription',
    classement: 'Classement',
    finalistes: 'Top 20',
    missions: 'Missions',
    calendrier: 'Calendrier',
    pedigree: 'Pedigree',
  },
  inscription: {
    title: 'Inscription',
    lead: 'Choisis un seul campus pour cette édition. Le secours est indiqué dans la liste. Le premium Arena s’active à la confirmation.',
    document_accepted: 'Justificatif accepté. L’affiliation peut partir en qualification.',
    document_rejected: 'Justificatif rejeté. Dépose une nouvelle référence.',
    document_pending: 'Justificatif déposé. Le contrôle est en attente. L’inscription est déjà enregistrée.',
    document_required: 'Justificatif encore requis avant la qualification. L’inscription est déjà enregistrée.',
    partner_title: 'Consentement partenaire',
    partner_lead: 'Cette action est séparée de l’inscription au campus.',
    partner_done: 'Consentement partenaire enregistré. Il est distinct de l’inscription.',
    partner_cta: 'J’accepte d’être contacté par un partenaire',
    visibility_title: 'Ce qui est visible',
  },
  classement: {
    title: 'Classement',
    lead: 'Pseudonyme, campus, score et rang. Ni téléphone, ni e-mail, ni justificatif.',
    friday_callout: 'Vendredi : le Top 20 se fige puis se publie ici (onglet Top 20) avant la finale samedi.',
    empty: 'Aucun participant pour le moment.',
  },
  finalistes: {
    title: 'Top 20 finalistes',
    empty_note: 'Le Top 20 n’est pas encore publié.',
    pending_note: 'Le Top 20 se publie vendredi après les recours.',
    hat_copy: 'Tableau samedi : chapeau 1 (1–10) contre chapeau 2 (11–20).',
  },
  missions: {
    title: 'Journée Arena',
    friday_callout: 'Vendredi : aucune mission. Suivi classement + publication Top 20. Finale live samedi.',
    empty: 'Les états de mission seront affichés dès que le serveur les publie.',
    quiz_section_title: 'Quiz individuels',
    live_section_title: 'Finale live',
    live_empty: 'Aucun match te concerne pour l’instant. Le tableau est dans Pedigree.',
    tie_break_mine: 'Tu es concerné par le départage. Les missions générales restent fermées.',
    tie_break_other: 'Le départage est réservé aux ex æquo. Les missions générales restent fermées.',
  },
  calendrier: {
    title: 'Calendrier',
    weekday_line: 'Du lundi au jeudi : quiz individuels (pas d’arbitrage), fermeture à {closes_at}.',
    friday_line: 'Vendredi sans nouvelle mission. Recours jusqu’à {appeal_until}, puis publication Top 20.',
    saturday_line:
      'Samedi : finale campus (salle / en ligne) puis scène pour le top 5 — podium top 3, mort subite si égalité.',
  },
  pedigree: { lead: 'Tableau des affrontements et pedigree de la finale campus.' },
  phase_labels: {
    idle: 'Hors semaine de compétition',
    rest: 'Pas de mission aujourd’hui',
    upcoming: 'Les missions n’ont pas encore ouvert',
    in_progress: 'Quiz individuels en cours',
    closed: 'Quiz individuels clôturés',
    friday_appeal: 'Vendredi : recours ouvert, aucune nouvelle mission',
    friday_closed: 'Vendredi : recours clos. Finale campus samedi.',
    campus_finals: 'Samedi : finale campus en live',
  },
  mission_state_labels: {
    upcoming: 'À venir',
    open: 'Ouverte',
    closed: 'Clôturée',
  },
};

export function resolveArenaPageContent(edition?: ArenaEdition | null): ArenaPageContent {
  return edition?.page_content ?? FALLBACK_ARENA_PAGE_CONTENT;
}

export function fillArenaTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? `{${key}}`);
}

export function formatArenaDate(isoDate: string, editionTimezone = DAKAR): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const utc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: editionTimezone,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(utc);
}

export function formatArenaDateTime(iso: string, editionTimezone = DAKAR): string {
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: editionTimezone,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function sortArenaCampuses(campuses: ArenaCampus[]): ArenaCampus[] {
  return [...campuses].sort((a, b) => a.prospect_order - b.prospect_order);
}

export function arenaCampusDisplayName(campus: Pick<ArenaCampus, 'name' | 'role'>): string {
  if (campus.role === 'backup') {
    return `${campus.name} (secours)`;
  }
  return campus.name;
}

export function arenaDocumentStatusMessage(
  registration: {
    document_status?: string;
    document_submitted?: boolean;
    document_note?: string | null;
  } | null | undefined,
  content: ArenaPageContent = FALLBACK_ARENA_PAGE_CONTENT,
): string | null {
  if (!registration?.document_status) return null;
  if (registration.document_status === 'accepted') {
    return content.inscription.document_accepted;
  }
  if (registration.document_status === 'rejected') {
    const note = registration.document_note?.trim();
    return note ? `${content.inscription.document_rejected} ${note}` : content.inscription.document_rejected;
  }
  if (registration.document_submitted) {
    return content.inscription.document_pending;
  }
  return content.inscription.document_required;
}

export function isArenaFridayPhase(phase: string | undefined | null): boolean {
  return phase === 'friday_appeal' || phase === 'friday_closed';
}

export function arenaFinalistsPublishedCopy(
  publishedAt: string,
  timezone = DAKAR,
  content: ArenaPageContent = FALLBACK_ARENA_PAGE_CONTENT,
): string {
  const date = new Date(publishedAt);
  const when = Number.isNaN(date.getTime())
    ? publishedAt
    : new Intl.DateTimeFormat('fr-FR', {
        timeZone: timezone,
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date);
  return `Publié le ${when}. ${content.finalistes.hat_copy}`;
}

export function arenaPhaseLabel(phase: string, content: ArenaPageContent = FALLBACK_ARENA_PAGE_CONTENT): string {
  return content.phase_labels[phase] ?? phase;
}

export function arenaMissionStateLabel(state: string, content: ArenaPageContent = FALLBACK_ARENA_PAGE_CONTENT): string {
  return content.mission_state_labels[state] ?? state;
}

export function arenaTieBreakCopy(canEnter: boolean, content: ArenaPageContent = FALLBACK_ARENA_PAGE_CONTENT): string {
  return canEnter ? content.missions.tie_break_mine : content.missions.tie_break_other;
}

export function formatArenaSlotTime(value: string, timezone = DAKAR): string {
  if (/^\d{2}:\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function buildArenaScheduleSummary(
  edition: ArenaEdition,
  content: ArenaPageContent = FALLBACK_ARENA_PAGE_CONTENT,
): string[] {
  const hours = edition.schedule.daily_open_hours.join(', ');
  return [
    `Ouvertures (${edition.timezone}) : ${hours}`,
    fillArenaTemplate(content.calendrier.weekday_line, { closes_at: edition.schedule.weekday_closes_at }),
    fillArenaTemplate(content.calendrier.friday_line, { appeal_until: edition.schedule.friday_appeal_until }),
    content.calendrier.saturday_line,
  ];
}

export function formatArenaPeriodLine(period: ArenaPeriod, timezone: string): string {
  const start = formatArenaDate(period.starts_on, timezone);
  const end = formatArenaDate(period.ends_on, timezone);
  const sameDay = period.starts_on === period.ends_on;
  const range = sameDay ? start : `${start} → ${end}`;
  const campusSuffix =
    period.campus != null ? ` · ${arenaCampusDisplayName({ name: period.campus.name, role: 'priority' })}` : '';
  return `${period.label} : ${range}${campusSuffix}`;
}

export function isLikelyArenaRegistered(premium?: {
  source?: string | null;
  edition_key?: string | null;
} | null): boolean {
  if (!premium) return false;
  if (premium.source === 'arena') return true;
  return premium.edition_key === 'arena-2026';
}
