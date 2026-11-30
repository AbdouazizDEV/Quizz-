import { Redirect, usePathname } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { Routes } from '@constants/Routes';
import { useAuthMe } from '@hooks/useAuthMe';
import { useAuthStore } from '@stores/authStore';
import { isAuthMeProfileComplete } from '@utils/profileCompleteness';

/** Écrans où un profil incomplet est autorisé (sinon redirection formulaire). */
const ALLOW_INCOMPLETE_SEGMENTS = [
  'complete-account',
  'login',
  'register',
  'forgot-password',
  'walkthrough',
  'splash',
  'auth/callback',
  'create-account',
] as const;

function isCompleteAccountPath(pathname: string): boolean {
  return pathname.includes('complete-account');
}

function allowsIncompleteProfile(pathname: string): boolean {
  const normalized = pathname.toLowerCase();
  if (!normalized || normalized === '/') return true;
  return ALLOW_INCOMPLETE_SEGMENTS.some((segment) => normalized.includes(segment));
}

/**
 * Bloque l’app tant que le profil complémentaire n’est pas rempli
 * (ex. 1ère connexion Google). Redirige hors du parcours si déjà complet.
 */
export function ProfileCompletionGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const token = useAuthStore((s) => s.token);
  const hydrated = useAuthStore((s) => s.hydrated);
  const { data: me, loading } = useAuthMe();
  const onCompleteFlow = isCompleteAccountPath(pathname);
  const allowIncomplete = allowsIncompleteProfile(pathname);

  if (!hydrated) {
    return <>{children}</>;
  }

  if (!token?.trim()) {
    return <>{children}</>;
  }

  // Ne pas bloquer splash / auth pendant le chargement de /auth/me.
  if (loading && !me && !allowIncomplete) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator color="#FFB703" />
      </View>
    );
  }

  if (onCompleteFlow && me && isAuthMeProfileComplete(me)) {
    return <Redirect href={Routes.HOME} />;
  }

  if (!allowIncomplete && me && !isAuthMeProfileComplete(me)) {
    return <Redirect href={Routes.COMPLETE_ACCOUNT_TYPE} />;
  }

  return <>{children}</>;
}
