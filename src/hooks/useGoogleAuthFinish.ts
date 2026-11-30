import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  persistPasskeyAuthResult,
  signOutAndSyncStore,
} from '@services/auth/authSessionController';
import { getAuthMeFromStore } from '@services/auth/authMeRepository';
import {
  loginWithGoogleIdToken,
  toFrenchGoogleAuthError,
} from '@services/auth/googleAuthService';
import { requestGoogleIdToken } from '@services/auth/googleSignInNative';
import { mapLoginUserToAuthMe } from '@services/auth/mapLoginToAuthMe';
import { resolvePostAuthHref } from '@utils/postAuthRedirect';

export function useGoogleAuthFinish() {
  const router = useRouter();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string | string[] }>();
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [showRegisterPrompt, setShowRegisterPrompt] = useState(false);

  const finishGoogleSignIn = useCallback(
    async (idToken: string) => {
      const { user, session, is_new_user, profile_complete } = await loginWithGoogleIdToken(idToken);
      const seed = mapLoginUserToAuthMe(user);
      const meSeed = {
        ...seed,
        profile_complete: profile_complete ?? !is_new_user,
      };
      await persistPasskeyAuthResult(session, meSeed);
      if (!getAuthMeFromStore()) {
        await signOutAndSyncStore();
        throw new Error('Profil introuvable après connexion Google.');
      }
      router.replace(resolvePostAuthHref(getAuthMeFromStore(), returnTo));
    },
    [returnTo, router],
  );

  const signInWithGoogle = useCallback(async () => {
    if (googleSubmitting) return;
    setGoogleError(null);
    setShowRegisterPrompt(false);
    setGoogleSubmitting(true);
    try {
      const idToken = await requestGoogleIdToken();
      await finishGoogleSignIn(idToken);
    } catch (error) {
      setShowRegisterPrompt(false);
      setGoogleError(toFrenchGoogleAuthError(error));
    } finally {
      setGoogleSubmitting(false);
    }
  }, [finishGoogleSignIn, googleSubmitting]);

  const clearGoogleError = useCallback(() => {
    setGoogleError(null);
    setShowRegisterPrompt(false);
  }, []);

  return {
    signInWithGoogle,
    googleSubmitting,
    googleError,
    showRegisterPrompt,
    clearGoogleError,
  };
}
