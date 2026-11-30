import type { Href } from 'expo-router';

import { Routes } from '@constants/Routes';
import type { AuthMeResponse } from '@sdk';
import { isAuthMeProfileComplete } from '@utils/profileCompleteness';
import { resolvePostLoginHref } from '@utils/postLoginRedirect';

/** Destination après auth : formulaire complémentaire si profil incomplet, sinon returnTo/HOME. */
export function resolvePostAuthHref(
  me?: AuthMeResponse | null,
  returnTo?: unknown,
): Href {
  if (me && !isAuthMeProfileComplete(me)) {
    return Routes.COMPLETE_ACCOUNT_TYPE;
  }
  return resolvePostLoginHref(returnTo);
}
