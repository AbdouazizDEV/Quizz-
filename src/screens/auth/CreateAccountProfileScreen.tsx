import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  useFonts,
} from '@expo-google-fonts/nunito';
import { Feather } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AUTH_FORM_PLACEHOLDERS } from '@constants/authFormPlaceholders';
import { onboardingColumn } from '@constants/layout';
import { Spacing } from '@constants/Spacing';
import { getCountryByCca2 } from 'rn-international-phone-number';
import type { ICountry } from 'rn-country-select';

import { OnboardingContinueBar } from '@components/ui/onboarding/OnboardingContinueBar';
import { OnboardingCountryPickerField } from '@components/ui/onboarding/OnboardingCountryPickerField';
import { OnboardingDateField } from '@components/ui/onboarding/OnboardingDateField';
import { OnboardingFilledField } from '@components/ui/onboarding/OnboardingFilledField';
import {
  OnboardingGenderField,
  type OnboardingGender,
} from '@components/ui/onboarding/OnboardingGenderField';
import { OnboardingInternationalPhoneField } from '@components/ui/onboarding/OnboardingInternationalPhoneField';
import { OnboardingProgressBar } from '@components/ui/onboarding/OnboardingProgressBar';
import { Routes } from '@constants/Routes';
import { getAuthMeFromStore, invalidateAuthMeCache } from '@services/auth/authMeRepository';
import { ApiPersonalInfoProvider } from '@services/personalInfo/ApiPersonalInfoProvider';
import { useOnboardingRegisterStore } from '@stores/onboardingRegisterStore';

function computeAge(birth: Date): number {
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return Math.max(0, age);
}

function countryDialDigits(country: ICountry): string {
  const root = (country.idd?.root ?? '').replace(/\D/g, '');
  const suffix = country.idd?.suffixes?.[0] ?? '';
  return `${root}${suffix}`;
}

/** Construit un E.164 à partir de l’indicatif pays + numéro national (ou retourne un + déjà présent). */
function toE164(dialDigits: string, national: string): string {
  const trimmed = national.trim();
  if (trimmed.startsWith('+')) {
    return `+${trimmed.replace(/\D/g, '')}`;
  }
  const digits = national.replace(/\D/g, '').replace(/^0+/, '');
  if (!digits) return '';
  return `+${dialDigits}${digits}`;
}

const BOTTOM_BAR_MIN = 118;

export default function CreateAccountProfileScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const isCompleteFlow = pathname.includes('complete-account');
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const titleFontSize = windowWidth < 360 ? 26 : 32;
  const [fontsLoaded] = useFonts({
    Nunito_700Bold,
    Nunito_400Regular,
    Nunito_600SemiBold,
  });

  const me = getAuthMeFromStore();
  const seedName =
    me?.profile?.full_name?.trim() ||
    (typeof me?.user?.user_metadata?.full_name === 'string'
      ? me.user.user_metadata.full_name.trim()
      : '');

  const [fullName, setFullName] = useState(seedName);
  const [birthDate, setBirthDate] = useState<Date | null>(null);
  const [gender, setGender] = useState<OnboardingGender | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const initialCountry = useMemo(() => {
    const c = getCountryByCca2('SN') ?? getCountryByCca2('FR') ?? getCountryByCca2('US');
    if (!c) {
      throw new Error('Country data unavailable');
    }
    return c;
  }, []);

  const [selectedCountry, setSelectedCountry] = useState<ICountry>(initialCountry);
  const [phoneValue, setPhoneValue] = useState('');
  const setProfile = useOnboardingRegisterStore((s) => s.setProfile);
  const accountTypeId = useOnboardingRegisterStore((s) => s.accountTypeId);
  const workplaceId = useOnboardingRegisterStore((s) => s.workplaceId);
  const clearOnboarding = useOnboardingRegisterStore((s) => s.clear);

  const ageLabel = useMemo(() => (birthDate ? String(computeAge(birthDate)) : ''), [birthDate]);

  const handleBack = () => {
    router.replace(isCompleteFlow ? Routes.COMPLETE_ACCOUNT_WORKPLACE : Routes.CREATE_ACCOUNT_WORKPLACE);
  };

  const handleContinue = async () => {
    if (submitting) return;
    if (!birthDate) {
      Alert.alert('Profil incomplet', 'Indiquez votre date de naissance.');
      return;
    }
    const y = birthDate.getFullYear();
    const m = String(birthDate.getMonth() + 1).padStart(2, '0');
    const d = String(birthDate.getDate()).padStart(2, '0');
    const birthDateIso = `${y}-${m}-${d}`;
    const phoneE164 =
      toE164(countryDialDigits(selectedCountry), phoneValue) || phoneValue.replace(/\s/g, '');
    if (!fullName.trim() || !phoneE164) {
      Alert.alert('Profil incomplet', 'Indiquez au minimum votre nom et votre numéro de téléphone.');
      return;
    }
    if (!gender) {
      Alert.alert('Profil incomplet', 'Indiquez votre genre pour personnaliser votre avatar.');
      return;
    }

    if (isCompleteFlow) {
      if (!accountTypeId || !workplaceId) {
        router.replace(Routes.COMPLETE_ACCOUNT_TYPE);
        return;
      }
      setSubmitting(true);
      try {
        await new ApiPersonalInfoProvider().save({
          full_name: fullName.trim(),
          account_type_slug: accountTypeId,
          workplace_slug: workplaceId,
          birth_date: birthDateIso,
          country_code: selectedCountry.cca2,
          phone: phoneE164,
          gender,
        });
        await invalidateAuthMeCache();
        router.replace(Routes.HOME);
        clearOnboarding();
      } catch (error) {
        Alert.alert(
          'Enregistrement impossible',
          error instanceof Error ? error.message : 'Réessayez dans un instant.',
        );
        setSubmitting(false);
      }
      return;
    }

    setProfile({
      fullName: fullName.trim(),
      birthDateIso,
      countryCca2: selectedCountry.cca2,
      phoneE164,
      gender,
    });
    router.push(Routes.REGISTER);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <View
        style={[
          styles.globalContainer,
          {
            paddingTop: Spacing.lg + insets.top,
            paddingHorizontal: Spacing.screenHorizontal,
            bottom: BOTTOM_BAR_MIN + insets.bottom,
          },
        ]}
      >
        <View style={[styles.mainContent, onboardingColumn]}>
          <View style={styles.navbar}>
            <Pressable onPress={handleBack} style={styles.backButton} hitSlop={8}>
              <Feather name="arrow-left" size={22} color="#212121" />
            </Pressable>
            <OnboardingProgressBar progress={1} />
            <View style={styles.navRightSpacer} />
          </View>

          <View style={styles.body}>
            <View style={styles.textBlock}>
              <Text
                style={[
                  styles.title,
                  { fontSize: titleFontSize, lineHeight: titleFontSize * 1.35 },
                  fontsLoaded ? { fontFamily: 'Nunito_700Bold' } : { fontWeight: '700' },
                ]}
              >
                {isCompleteFlow ? 'Compléter mon profil' : 'Créer un compte'}
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  fontsLoaded ? { fontFamily: 'Nunito_400Regular' } : { fontWeight: '400' },
                ]}
              >
                {isCompleteFlow
                  ? 'Bienvenue sur Quizz+. Ajoute les infos complémentaires pour finaliser ton compte.'
                  : 'Complète ton profil. Ces infos restent privées et personnalisent ton expérience.'}
              </Text>
            </View>

            <ScrollView
              style={styles.formScroll}
              contentContainerStyle={styles.form}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <OnboardingFilledField
                label="Nom complet"
                value={fullName}
                onChangeText={setFullName}
                placeholder={AUTH_FORM_PLACEHOLDERS.fullName}
                labelFontFamily={fontsLoaded ? 'Nunito_600SemiBold' : undefined}
                valueFontFamily={fontsLoaded ? 'Nunito_700Bold' : undefined}
              />

              <OnboardingDateField
                label="Date de naissance"
                value={birthDate}
                onChange={setBirthDate}
                placeholder={AUTH_FORM_PLACEHOLDERS.birthDate}
                labelFontFamily={fontsLoaded ? 'Nunito_600SemiBold' : undefined}
                valueFontFamily={fontsLoaded ? 'Nunito_700Bold' : undefined}
              />

              <OnboardingGenderField
                label="Genre"
                value={gender}
                onChange={setGender}
                labelFontFamily={fontsLoaded ? 'Nunito_600SemiBold' : undefined}
                valueFontFamily={fontsLoaded ? 'Nunito_700Bold' : undefined}
              />

              <OnboardingInternationalPhoneField
                label="Numéro de téléphone"
                country={selectedCountry}
                onChangeCountry={setSelectedCountry}
                onChangePhoneNumber={(value) => {
                  setPhoneValue(value);
                }}
                defaultCountry={selectedCountry.cca2}
                placeholder={AUTH_FORM_PLACEHOLDERS.phone}
                labelFontFamily={fontsLoaded ? 'Nunito_600SemiBold' : undefined}
              />

              <OnboardingCountryPickerField
                label="Pays"
                country={selectedCountry}
                onChangeCountry={setSelectedCountry}
                labelFontFamily={fontsLoaded ? 'Nunito_600SemiBold' : undefined}
                valueFontFamily={fontsLoaded ? 'Nunito_700Bold' : undefined}
              />

              <OnboardingFilledField
                label="Âge"
                value={ageLabel}
                editable={false}
                labelFontFamily={fontsLoaded ? 'Nunito_600SemiBold' : undefined}
                valueFontFamily={fontsLoaded ? 'Nunito_700Bold' : undefined}
              />
            </ScrollView>
          </View>
        </View>
      </View>

      <OnboardingContinueBar
        onPress={handleContinue}
        fontFamily={fontsLoaded ? 'Nunito_700Bold' : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  globalContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    paddingBottom: 48,
    alignItems: 'center',
  },
  mainContent: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 24,
  },
  navbar: {
    width: '100%',
    height: 48,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 16,
  },
  backButton: {
    width: 24,
    height: 24,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  navRightSpacer: {
    width: 24,
  },
  body: {
    width: '100%',
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    gap: 28,
  },
  textBlock: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    width: '100%',
    textAlign: 'center',
    color: '#212121',
  },
  subtitle: {
    width: '100%',
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
    letterSpacing: 0.2,
    color: '#212121',
  },
  formScroll: {
    width: '100%',
    flexGrow: 1,
    maxHeight: 491,
  },
  form: {
    width: '100%',
    flexGrow: 1,
    minHeight: 200,
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 24,
    paddingBottom: 8,
  },
});
