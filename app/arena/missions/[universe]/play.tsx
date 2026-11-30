import { useLocalSearchParams } from 'expo-router';

import { ArenaMissionPlayScreen } from '@screens/arena/ArenaMissionPlayScreen';

function decodeParam(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw?.trim()) return '';
  try {
    return decodeURIComponent(raw.trim());
  } catch {
    return raw.trim();
  }
}

export default function ArenaMissionPlayRoute() {
  const { universe } = useLocalSearchParams<{ universe: string }>();
  return <ArenaMissionPlayScreen universe={decodeParam(universe)} />;
}
