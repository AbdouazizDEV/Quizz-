/** Accès Arena depuis Accueil / Défis / Tournois (QZ-152). */

export type ArenaAccessTab = 'missions' | 'pedigree' | 'moi';

export type ArenaLiveMarker = 'live' | 'idle';

export function arenaLiveMarker(now: Date = new Date()): ArenaLiveMarker {
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Dakar',
    weekday: 'short',
  }).format(now);
  return weekday === 'Sat' ? 'live' : 'idle';
}

export function buildArenaAccessHref(tab: ArenaAccessTab = 'moi'): string {
  if (tab === 'moi') return '/arena';
  return `/arena?tab=${encodeURIComponent(tab)}`;
}
