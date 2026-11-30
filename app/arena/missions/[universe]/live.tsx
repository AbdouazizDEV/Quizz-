import { useLocalSearchParams } from 'expo-router';

import { ArenaLiveScreen } from '@screens/arena/ArenaLiveScreen';

function decodeParam(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw?.trim()) return undefined;
  try {
    return decodeURIComponent(raw.trim());
  } catch {
    return raw.trim();
  }
}

export default function ArenaMissionLiveRoute() {
  const { universe } = useLocalSearchParams<{ universe: string }>();
  return <ArenaLiveScreen universe={decodeParam(universe)} />;
}
