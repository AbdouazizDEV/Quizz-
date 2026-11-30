import type { AuthMeResponse } from '@sdk';

type CompletenessSource = {
  full_name?: string | null;
  account_type_slug?: string | null;
  workplace_slug?: string | null;
  birth_date?: string | Date | null;
  country_code?: string | null;
  phone?: string | null;
  gender?: string | null;
  account_type?: string | null;
  workplace?: string | null;
};

function readMeta(me: AuthMeResponse | null | undefined): CompletenessSource {
  const profile = (me?.profile ?? null) as CompletenessSource | null;
  const meta = (me?.user?.user_metadata ?? {}) as CompletenessSource;
  return {
    full_name: profile?.full_name ?? meta.full_name ?? null,
    account_type_slug: profile?.account_type_slug ?? meta.account_type_slug ?? meta.account_type ?? null,
    workplace_slug: profile?.workplace_slug ?? meta.workplace_slug ?? meta.workplace ?? null,
    birth_date: profile?.birth_date ?? meta.birth_date ?? null,
    country_code: profile?.country_code ?? meta.country_code ?? null,
    phone: profile?.phone ?? meta.phone ?? null,
    gender: profile?.gender ?? meta.gender ?? null,
  };
}

export function isProfileCompleteFromFields(source: CompletenessSource): boolean {
  return Boolean(
    source.full_name?.toString().trim() &&
      (source.account_type_slug ?? source.account_type)?.toString().trim() &&
      (source.workplace_slug ?? source.workplace)?.toString().trim() &&
      source.birth_date &&
      source.country_code?.toString().trim() &&
      source.phone?.toString().trim() &&
      source.gender?.toString().trim(),
  );
}

export function isAuthUserProfileComplete(user: {
  user_metadata?: Record<string, unknown> | null;
} | null | undefined): boolean {
  const meta = (user?.user_metadata ?? {}) as CompletenessSource;
  return isProfileCompleteFromFields(meta);
}

export function isAuthMeProfileComplete(me: AuthMeResponse | null | undefined): boolean {
  if (!me?.user) return false;
  // Les champs primeront toujours : un `profile_complete: false` figé au login Google
  // ne doit pas bloquer après PATCH /users/me/personal-info.
  if (isProfileCompleteFromFields(readMeta(me))) return true;
  const flagged = (me as AuthMeResponse & { profile_complete?: boolean }).profile_complete;
  return flagged === true;
}
