import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type {
  ArenaBracketDuty,
  ArenaCampusCupPayload,
  ArenaEdition,
  ArenaFinalistsPayload,
  ArenaGrandeFinalePayload,
  ArenaMatchResult,
  ArenaMissionBoard,
  ArenaPublicParticipant,
  ArenaRegistration,
  ArenaVisibilityNotice,
} from '@app-types/arena.types';
import { ArenaCalendarSection } from '@components/ui/arena/ArenaCalendarSection';
import { ArenaCampusPicker } from '@components/ui/arena/ArenaCampusPicker';
import { ArenaPedigreeSection } from '@components/ui/arena/ArenaPedigreeSection';
import { SectionTabs } from '@components/ui/studio/SectionTabs';
import { StatisticsNavbar } from '@components/ui/statistics/StatisticsNavbar';
import { StudioButton } from '@components/ui/studio/StudioButton';
import { bodyText, titleText } from '@constants/appText';
import { Studio, studioBody, studioCard, studioLead, studioTitle } from '@constants/studioTheme';
import {
  buildArenaBracketLiveHref,
  buildArenaMissionPlayHref,
  Routes,
} from '@constants/Routes';
import { Spacing } from '@constants/Spacing';
import { invalidateAuthMeCache } from '@services/auth/authMeRepository';
import {
  acceptArenaPartnerConsent,
  fetchArenaBracketMine,
  fetchArenaEdition,
  fetchArenaCampusCup,
  fetchArenaFinalists,
  fetchArenaGrandeFinale,
  fetchArenaMe,
  fetchArenaMissions,
  fetchArenaParticipants,
  patchArenaCampus,
  registerArenaCampus,
  submitArenaDocument,
} from '@services/arena/arenaRepository';
import { useAuthStore } from '@stores/authStore';
import {
  arenaDocumentStatusMessage,
  arenaFinalistsPublishedCopy,
  arenaMissionStateLabel,
  arenaPhaseLabel,
  arenaTieBreakCopy,
  formatArenaSlotTime,
  isArenaFridayPhase,
  resolveArenaPageContent,
  sortArenaCampuses,
} from '@utils/arenaDisplay';
import { clearArenaResult, readArenaResult } from '@utils/arenaMatch';

const fonts = { bold: undefined as string | undefined, semiBold: undefined as string | undefined };

type LoadPhase = 'idle' | 'loading' | 'ready' | 'error';
type MePhase = 'idle' | 'loading' | 'ready' | 'error';
type ArenaTab = 'moi' | 'classement' | 'finalistes' | 'missions' | 'calendrier' | 'pedigree';

const ARENA_TABS: readonly ArenaTab[] = [
  'moi',
  'classement',
  'finalistes',
  'missions',
  'calendrier',
  'pedigree',
];

function parseArenaTab(value: string | string[] | undefined): ArenaTab | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return null;
  return ARENA_TABS.includes(raw as ArenaTab) ? (raw as ArenaTab) : null;
}

export default function ArenaScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const insets = useSafeAreaInsets();
  const token = useAuthStore((s) => s.token);
  const hydrated = useAuthStore((s) => s.hydrated);
  const authRedirectedRef = useRef(false);

  const [phase, setPhase] = useState<LoadPhase>('idle');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [edition, setEdition] = useState<ArenaEdition | null>(null);
  const [registration, setRegistration] = useState<ArenaRegistration | null>(null);
  const [mePhase, setMePhase] = useState<MePhase>('idle');
  const [meError, setMeError] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<ArenaVisibilityNotice | null>(null);
  const [partnerConsentAt, setPartnerConsentAt] = useState<string | null>(null);
  const [participants, setParticipants] = useState<ArenaPublicParticipant[]>([]);
  const [missions, setMissions] = useState<ArenaMissionBoard | null>(null);
  const [consentBusy, setConsentBusy] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);

  const [selectedCampusId, setSelectedCampusId] = useState<string | null>(null);
  const [regulationConsent, setRegulationConsent] = useState(false);
  const [registerBusy, setRegisterBusy] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [arenaSettings, setArenaSettings] = useState<{
    require_regulation_consent?: boolean;
    allow_player_campus_change?: boolean;
  } | null>(null);

  const [campusEditOpen, setCampusEditOpen] = useState(false);
  const [campusDraftId, setCampusDraftId] = useState<string | null>(null);
  const [campusBusy, setCampusBusy] = useState(false);
  const [campusError, setCampusError] = useState<string | null>(null);

  const [documentRef, setDocumentRef] = useState('');
  const [arenaTab, setArenaTab] = useState<ArenaTab>(() => parseArenaTab(params.tab) ?? 'moi');
  const [documentBusy, setDocumentBusy] = useState(false);
  const [documentError, setDocumentError] = useState<string | null>(null);
  const [bracketDuties, setBracketDuties] = useState<ArenaBracketDuty[]>([]);
  const [result, setResult] = useState<ArenaMatchResult | null>(null);
  const [finalists, setFinalists] = useState<ArenaFinalistsPayload | null>(null);
  const [finalistsNote, setFinalistsNote] = useState<string | null>(null);
  const [finalistCampusId, setFinalistCampusId] = useState<string | null>(null);
  const [campusCup, setCampusCup] = useState<ArenaCampusCupPayload | null>(null);
  const [grandeFinale, setGrandeFinale] = useState<ArenaGrandeFinalePayload | null>(null);

  useEffect(() => {
    const fromQuery = parseArenaTab(params.tab);
    if (fromQuery && fromQuery !== arenaTab) setArenaTab(fromQuery);
  }, [params.tab, arenaTab]);

  const campuses = useMemo(
    () => (edition ? sortArenaCampuses(edition.campuses) : []),
    [edition],
  );

  const applyMe = useCallback((meRes: Awaited<ReturnType<typeof fetchArenaMe>>) => {
    setRegistration(meRes.registration);
    setVisibility(meRes.visibility ?? null);
    setPartnerConsentAt(meRes.partner_consent_at ?? null);
    setArenaSettings(meRes.settings ?? null);
  }, []);

  const loadArena = useCallback(async () => {
    if (!token?.trim()) return;
    setPhase('loading');
    setMePhase('loading');
    setLoadError(null);
    setMeError(null);
    try {
      const editionRes = await fetchArenaEdition();
      setEdition(editionRes);
      setPhase('ready');
    } catch {
      setLoadError('Impossible de joindre l’API Arena. Vérifiez votre connexion.');
      setPhase('error');
      setMePhase('idle');
      return;
    }
    try {
      const [meRes, board, missionBoard, duties, cup, finale] = await Promise.all([
        fetchArenaMe(),
        fetchArenaParticipants().catch(() => [] as ArenaPublicParticipant[]),
        fetchArenaMissions().catch(() => null),
        fetchArenaBracketMine().catch(() => [] as ArenaBracketDuty[]),
        fetchArenaCampusCup(),
        fetchArenaGrandeFinale(),
      ]);
      const mineCampusId = meRes.registration?.campus?.id;
      const finalistsRes = await fetchArenaFinalists(mineCampusId);
      applyMe(meRes);
      setParticipants(board);
      setMissions(missionBoard);
      setBracketDuties(duties);
      setCampusCup(cup);
      setGrandeFinale(finale);
      setFinalists(finalistsRes.payload);
      setFinalistCampusId(finalistsRes.payload?.selected_campus?.id ?? mineCampusId ?? null);
      setFinalistsNote(finalistsRes.payload ? null : finalistsRes.note || null);
      setMePhase('ready');
    } catch {
      setMeError('Impossible de charger ton inscription pour le moment.');
      setMePhase('error');
    }
  }, [applyMe, token]);

  useEffect(() => {
    if (!hydrated) return;
    if (!token?.trim()) {
      if (authRedirectedRef.current) return;
      authRedirectedRef.current = true;
      router.replace({
        pathname: Routes.LOGIN,
        params: { returnTo: Routes.ARENA },
      });
      return;
    }
    void loadArena();
  }, [hydrated, token, router, loadArena]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void readArenaResult().then((stored) => {
        if (!active || !stored) return;
        setResult(stored);
        setArenaTab('missions');
      });
      return () => {
        active = false;
      };
    }, []),
  );

  const onConfirmRegistration = useCallback(async () => {
    if (!selectedCampusId || registerBusy) return;
    const requireRegulation =
      arenaSettings?.require_regulation_consent ?? edition?.settings?.require_regulation_consent ?? true;
    if (requireRegulation && !regulationConsent) {
      setRegisterError('Le consentement au règlement Arena est obligatoire.');
      return;
    }
    setRegisterError(null);
    setRegisterBusy(true);
    try {
      const result = await registerArenaCampus(selectedCampusId, {
        regulationConsent: requireRegulation ? true : regulationConsent,
      });
      setRegistration(result.registration);
      await invalidateAuthMeCache();
    } catch (error) {
      setRegisterError(error instanceof Error ? error.message : 'Inscription impossible.');
    } finally {
      setRegisterBusy(false);
    }
  }, [arenaSettings?.require_regulation_consent, edition?.settings?.require_regulation_consent, registerBusy, regulationConsent, selectedCampusId]);

  const onConfirmCampusChange = useCallback(async () => {
    if (!campusDraftId || campusBusy) return;
    setCampusError(null);
    setCampusBusy(true);
    try {
      const updated = await patchArenaCampus(campusDraftId);
      setRegistration(updated);
      setCampusEditOpen(false);
      setCampusDraftId(null);
    } catch (error) {
      setCampusError(error instanceof Error ? error.message : 'Changement impossible.');
    } finally {
      setCampusBusy(false);
    }
  }, [campusBusy, campusDraftId]);

  const onSubmitDocument = useCallback(async () => {
    const reference = documentRef.trim();
    if (reference.length < 6 || documentBusy) return;
    setDocumentError(null);
    setDocumentBusy(true);
    try {
      const updated = await submitArenaDocument(reference);
      setRegistration(updated);
      setDocumentRef('');
    } catch (error) {
      setDocumentError(error instanceof Error ? error.message : 'Le numéro étudiant n’a pas été enregistré.');
    } finally {
      setDocumentBusy(false);
    }
  }, [documentBusy, documentRef]);

  const allowPlayerCampusChange =
    arenaSettings?.allow_player_campus_change ?? edition?.settings?.allow_player_campus_change ?? false;
  const requireRegulationConsent =
    arenaSettings?.require_regulation_consent ?? edition?.settings?.require_regulation_consent ?? true;

  const playMissionQuiz = useCallback(
    (universe: string) => {
      router.push(buildArenaMissionPlayHref(universe));
    },
    [router],
  );

  const content = resolveArenaPageContent(edition);
  const documentMessage = arenaDocumentStatusMessage(registration, content);
  const showRegistrationForm =
    phase === 'ready' && edition != null && mePhase === 'ready' && registration == null;
  const showRegistered =
    phase === 'ready' && edition != null && mePhase === 'ready' && registration != null;

  return (
    <View style={styles.root}>
      <View style={[styles.chrome, { paddingTop: insets.top + 8 }]}>
        <StatisticsNavbar title={content.hero_title} fonts={fonts} onBack={() => router.back()} fullWidth />
        <Text style={styles.intro}>{content.intro}</Text>
        {edition && phase === 'ready' ? (
          <SectionTabs
            tabs={[
              { id: 'moi', label: content.tab_labels.inscription },
              { id: 'classement', label: content.tab_labels.classement },
              { id: 'finalistes', label: content.tab_labels.finalistes },
              { id: 'missions', label: content.tab_labels.missions },
              { id: 'calendrier', label: content.tab_labels.calendrier },
              { id: 'pedigree', label: content.tab_labels.pedigree },
            ]}
            value={arenaTab}
            onChange={setArenaTab}
          />
        ) : null}
      </View>
      {result ? (
        <View
          style={[
            styles.result,
            result.tie || result.refereeView
              ? null
              : result.winner_campus === result.mineCampus
                ? styles.resultWin
                : styles.resultLose,
          ]}
        >
          <Text style={styles.resultKicker}>{result.label}</Text>
          <Text style={styles.resultTitle}>{result.headline}</Text>
          <Text style={styles.body}>{result.message}</Text>
          <View style={styles.resultScores}>
            {result.schools.map((school) => (
              <View key={`${school.campus}-${school.pseudonym}`} style={styles.resultScore}>
                <Text style={styles.resultCampus}>{school.campus || school.pseudonym}</Text>
                <Text style={styles.resultName}>{school.pseudonym}{school.mine ? ' · toi' : ''}</Text>
                <Text style={styles.resultPoints}>{school.score}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.body}>
            {result.next
              ? `Prochaine rencontre : ${result.next.label}, à ${result.next.when}.`
              : 'Rendez-vous au prochain tirage.'}
          </Text>
          <StudioButton
            label="Continuer"
            onPress={() => {
              void clearArenaResult();
              setResult(null);
            }}
          />
        </View>
      ) : null}
      <ScrollView
        key={arenaTab}
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 28, paddingHorizontal: Spacing.screenHorizontal },
        ]}
        keyboardShouldPersistTaps="handled"
      >

        {!hydrated || (hydrated && phase === 'loading') ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#E8431A" />
            <Text style={styles.loadingText}>
              {hydrated ? 'Chargement d’Arena…' : 'Initialisation de la session…'}
            </Text>
          </View>
        ) : null}

        {phase === 'error' ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Arena indisponible</Text>
            <Text style={styles.body}>{loadError}</Text>
            <StudioButton label="Réessayer" onPress={() => void loadArena()} />
          </View>
        ) : null}

        {edition && phase === 'ready' ? (
          <>
            {arenaTab === 'moi' ? (
            <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{content.inscription.title}</Text>
              {mePhase === 'loading' ? (
                <Text style={styles.body}>Chargement de ton inscription…</Text>
              ) : null}
              {mePhase === 'error' ? (
                <>
                  <Text style={styles.error}>{meError}</Text>
                  <StudioButton
                    label="Réessayer"
                    variant="secondary"
                    onPress={() => {
                      setMePhase('loading');
                      setMeError(null);
                      void fetchArenaMe()
                        .then((meRes) => {
                          applyMe(meRes);
                          setMePhase('ready');
                        })
                        .catch(() => {
                          setMeError('Impossible de charger ton inscription pour le moment.');
                          setMePhase('error');
                        });
                    }}
                  />
                </>
              ) : null}

              {showRegistered ? (
                <>
                  <Text style={styles.lead}>Campus {registration.campus.name}.</Text>
                  {documentMessage ? (
                    <Text
                      style={[
                        styles.status,
                        registration.document_status === 'accepted' && styles.statusOk,
                        registration.document_status === 'rejected' && styles.statusBad,
                      ]}
                    >
                      {documentMessage}
                    </Text>
                  ) : null}
                  {registration.document_status !== 'accepted' ? (
                    <View style={styles.field}>
                      <Text style={styles.fieldLabel}>Numéro étudiant</Text>
                      <TextInput
                        value={documentRef}
                        onChangeText={setDocumentRef}
                        autoCapitalize="characters"
                        maxLength={32}
                        placeholder="Ex. 20220AYK4"
                        placeholderTextColor="#9CA3AF"
                        style={styles.input}
                      />
                      <Text style={styles.hint}>6 à 32 caractères alphanumériques. Aucune carte à uploader.</Text>
                      {documentError ? <Text style={styles.error}>{documentError}</Text> : null}
                      <StudioButton
                        label={documentBusy ? 'Envoi…' : 'Envoyer le numéro étudiant'}
                        variant="secondary"
                        disabled={documentRef.trim().length < 6 || documentBusy}
                        onPress={() => void onSubmitDocument()}
                      />
                    </View>
                  ) : null}

                  {allowPlayerCampusChange && !campusEditOpen ? (
                    <StudioButton
                      label="Changer de campus"
                      variant="secondary"
                      onPress={() => {
                        setCampusEditOpen(true);
                        setCampusDraftId(registration.campus.id);
                        setCampusError(null);
                      }}
                    />
                  ) : allowPlayerCampusChange ? (
                    <View style={styles.editBlock}>
                      <Text style={styles.body}>Choisis un nouveau campus, puis confirme.</Text>
                      <ArenaCampusPicker
                        campuses={campuses}
                        selectedId={campusDraftId}
                        onSelect={setCampusDraftId}
                        disabled={campusBusy}
                      />
                      {campusError ? <Text style={styles.error}>{campusError}</Text> : null}
                      <View style={styles.editActions}>
                        <Pressable
                          style={styles.ghostBtn}
                          disabled={campusBusy}
                          onPress={() => {
                            setCampusEditOpen(false);
                            setCampusDraftId(null);
                            setCampusError(null);
                          }}
                        >
                          <Text style={styles.ghostText}>Annuler</Text>
                        </Pressable>
                        <StudioButton
                          label={campusBusy ? undefined : 'Confirmer le changement'}
                          disabled={!campusDraftId || campusBusy}
                          onPress={() => void onConfirmCampusChange()}
                          style={styles.primaryGrow}
                        >
                          {campusBusy ? <ActivityIndicator color="#FFFFFF" /> : undefined}
                        </StudioButton>
                      </View>
                    </View>
                  ) : null}
                </>
              ) : null}

              {showRegistrationForm ? (
                <>
                  <Text style={styles.body}>{content.inscription.lead}</Text>
                  {campuses.length === 0 ? (
                    <Text style={styles.body}>Aucun campus disponible pour le moment.</Text>
                  ) : (
                    <ArenaCampusPicker
                      campuses={campuses}
                      selectedId={selectedCampusId}
                      onSelect={setSelectedCampusId}
                      disabled={registerBusy}
                    />
                  )}
                  {requireRegulationConsent ? (
                    <Pressable
                      style={styles.consentRow}
                      onPress={() => setRegulationConsent((value) => !value)}
                      disabled={registerBusy}
                    >
                      <View style={[styles.checkbox, regulationConsent && styles.checkboxOn]}>
                        {regulationConsent ? <Feather name="check" size={14} color="#FFFFFF" /> : null}
                      </View>
                      <Text style={styles.body}>J’accepte le règlement Arena (obligatoire).</Text>
                    </Pressable>
                  ) : null}
                  {registerError ? <Text style={styles.error}>{registerError}</Text> : null}
                  <StudioButton
                    disabled={
                      !selectedCampusId ||
                      registerBusy ||
                      campuses.length === 0 ||
                      (requireRegulationConsent && !regulationConsent)
                    }
                    onPress={() => void onConfirmRegistration()}
                  >
                    {registerBusy ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.primaryBtnText}>Confirmer l’inscription</Text>
                    )}
                  </StudioButton>
                </>
              ) : null}
            </View>

            {showRegistered ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{content.inscription.partner_title}</Text>
                {partnerConsentAt ? (
                  <Text style={styles.body}>{content.inscription.partner_done}</Text>
                ) : (
                  <>
                    <Text style={styles.body}>{content.inscription.partner_lead}</Text>
                    {consentError ? <Text style={styles.error}>{consentError}</Text> : null}
                    <StudioButton
                      label={consentBusy ? 'Enregistrement…' : content.inscription.partner_cta}
                      variant="secondary"
                      disabled={consentBusy}
                      onPress={() => {
                        setConsentBusy(true);
                        setConsentError(null);
                        void acceptArenaPartnerConsent()
                          .then(setPartnerConsentAt)
                          .catch((error: unknown) => {
                            setConsentError(
                              error instanceof Error ? error.message : 'Consentement impossible.',
                            );
                          })
                          .finally(() => setConsentBusy(false));
                      }}
                    />
                  </>
                )}
              </View>
            ) : null}

            {visibility ? (
              <View style={[styles.card, styles.note]}>
                <Text style={styles.cardTitle}>{content.inscription.visibility_title}</Text>
                <Text style={styles.lead}>
                  Le classement digital affiche {visibility.digital_public.join(', ')}. Restent privés :{' '}
                  {visibility.restricted.join(', ')}. {visibility.recipients}
                </Text>
              </View>
            ) : null}
            </>
            ) : null}

            {arenaTab === 'classement' && mePhase === 'ready' ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{content.classement.title}</Text>
                {isArenaFridayPhase(missions?.phase) ? (
                  <Text style={styles.callout}>{content.classement.friday_callout}</Text>
                ) : null}
                {participants.length === 0 ? (
                  <Text style={styles.body}>{content.classement.empty}</Text>
                ) : (
                  participants.map((row) => (
                    <View key={row.user_id} style={styles.rankCard}>
                      <Text style={styles.rank}>#{row.rank}</Text>
                      <Text style={styles.rankName}>{row.pseudonym}</Text>
                      <Text style={styles.lead}>{row.campus.name}</Text>
                      <Text style={styles.rankScore}>{row.score}</Text>
                    </View>
                  ))
                )}
              </View>
            ) : null}

            {arenaTab === 'finalistes' && mePhase === 'ready' ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>
                  {finalists?.selected_campus
                    ? `Top 20 · ${finalists.selected_campus.name}`
                    : content.finalistes.title}
                </Text>
                {finalists?.campuses && finalists.campuses.length > 1 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.campusSwitch}>
                    {finalists.campuses.map((campus) => {
                      const selected = (finalistCampusId ?? finalists.selected_campus?.id) === campus.id;
                      const mine = registration?.campus.id === campus.id;
                      return (
                        <Pressable
                          key={campus.id}
                          onPress={() => {
                            setFinalistCampusId(campus.id);
                            void fetchArenaFinalists(campus.id).then((res) => {
                              setFinalists(res.payload);
                              setFinalistsNote(res.payload ? null : res.note || null);
                            });
                          }}
                          style={[styles.campusChip, selected ? styles.campusChipOn : null]}
                        >
                          <Text style={styles.campusChipText}>
                            {campus.acronym || campus.name}{mine ? ' · mon campus' : ''}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : null}
                {finalists ? (
                  <>
                    <Text style={styles.body}>
                      {finalists.status === 'provisional'
                        ? `Classement provisoire. Recours jusqu’à ${finalists.appeal_until ?? '12:00'}, heure de Dakar. Le Top 20 définitif est annoncé juste après.`
                        : arenaFinalistsPublishedCopy(finalists.published_at, edition.timezone, content)}
                    </Text>
                    {finalists.finalists.map((row) => (
                      <View key={`${row.rank}-${row.pseudonym}`} style={styles.rankCard}>
                        <Text style={styles.rank}>#{row.rank}</Text>
                        <Text style={styles.rankName}>{row.pseudonym}</Text>
                        <Text style={styles.lead}>{row.campus}</Text>
                        <Text style={styles.rankScore}>{row.score}</Text>
                      </View>
                    ))}
                  </>
                ) : (
                  <Text style={styles.body}>{finalistsNote ?? content.finalistes.empty_note}</Text>
                )}
                {campusCup ? (
                  <>
                    <Text style={styles.cardTitle}>Campus Cup</Text>
                    <Text style={styles.body}>{campusCup.formula_label}</Text>
                    {campusCup.standings.length > 0 ? (
                      campusCup.standings.map((row) => (
                        <View key={row.campus_id} style={styles.rankCard}>
                          <Text style={styles.rank}>#{row.rank}</Text>
                          <Text style={styles.rankName}>{row.campus_name}</Text>
                          <Text style={styles.rankScore}>{row.score}</Text>
                        </View>
                      ))
                    ) : (
                      <Text style={styles.body}>Le classement Campus Cup sera publié après contrôle de la Grande Finale.</Text>
                    )}
                  </>
                ) : null}
                {grandeFinale ? (
                  <>
                    <Text style={styles.cardTitle}>Grande Finale</Text>
                    <Text style={styles.body}>{grandeFinale.selection_label}</Text>
                    {grandeFinale.structure.map((round) => (
                      <Text key={round.round} style={styles.body}>{round.label} — {round.detail}</Text>
                    ))}
                    {grandeFinale.published && grandeFinale.finalists.length > 0 ? (
                      grandeFinale.finalists.map((row) => (
                        <View key={row.user_id} style={styles.rankCard}>
                          <Text style={styles.rank}>#{row.rank}</Text>
                          <Text style={styles.rankName}>{row.pseudonym}</Text>
                          <Text style={styles.lead}>
                            {row.campus}
                            {row.mode === 'wildcard' ? ' · meilleur score' : ''}
                          </Text>
                          <Text style={styles.rankScore}>{row.score}</Text>
                        </View>
                      ))
                    ) : (
                      <Text style={styles.body}>Les 20 Grand Finalists seront annoncés après la Champions Week.</Text>
                    )}
                  </>
                ) : null}
              </View>
            ) : null}

            {arenaTab === 'missions' ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{content.missions.title}</Text>
              {missions ? (
                <>
                  <Text style={styles.body}>
                    {arenaPhaseLabel(missions.phase, content)}. Heure de {missions.timezone}.
                  </Text>
                  {isArenaFridayPhase(missions.phase) ? (
                    <Text style={styles.callout}>{content.missions.friday_callout}</Text>
                  ) : null}
                  {missions.finals ? <Text style={styles.callout}>{missions.finals.reason}</Text> : null}
                  {missions.tie_break.window_open ? (
                    <Text style={styles.callout}>{arenaTieBreakCopy(missions.tie_break.can_enter, content)}</Text>
                  ) : null}
                  {missions.phase === 'campus_finals' ? (
                    <>
                      <Text style={styles.sectionHeading}>{content.missions.live_section_title}</Text>
                      {bracketDuties.length === 0 ? (
                        <Text style={styles.body}>{content.missions.live_empty}</Text>
                      ) : (
                        bracketDuties.map((duty) => (
                          <View key={duty.code} style={styles.mission}>
                            <View style={styles.missionTop}>
                              <Text style={styles.missionTime}>{formatArenaSlotTime(duty.starts_at)}</Text>
                              <Text style={styles.missionState}>{duty.code}</Text>
                            </View>
                            <Text style={styles.missionLabel}>{duty.home_label} contre {duty.away_label}</Text>
                            <StudioButton
                              label={duty.mine ? 'Ouvrir l’arbitrage' : 'Ouvrir le match'}
                              onPress={() => router.push(buildArenaBracketLiveHref(duty.code))}
                            />
                          </View>
                        ))
                      )}
                    </>
                  ) : null}
                  {missions.phase !== 'campus_finals' ? (
                    <>
                      <Text style={styles.sectionHeading}>{content.missions.quiz_section_title}</Text>
                      {missions.missions.map((mission) => (
                        <View
                          key={mission.universe}
                          style={[styles.mission, mission.state === 'closed' && styles.missionClosed]}
                        >
                          <View style={styles.missionTop}>
                            <Text style={styles.missionTime}>
                              {formatArenaSlotTime(mission.opens_at, missions.timezone)}
                            </Text>
                            <Text style={[styles.missionState, mission.state === 'open' && styles.missionStateOpen]}>
                              {arenaMissionStateLabel(mission.state, content)}
                            </Text>
                          </View>
                          <Text style={styles.missionLabel}>{mission.label}</Text>
                          {mission.accepts_answers ? (
                            <StudioButton
                              label="Jouer la mission"
                              onPress={() => playMissionQuiz(mission.universe)}
                            />
                          ) : (
                            <Text style={styles.reason}>{mission.reason}</Text>
                          )}
                        </View>
                      ))}
                    </>
                  ) : null}
                </>
              ) : (
                <Text style={styles.body}>{content.missions.empty}</Text>
              )}
            </View>
            ) : null}

            {arenaTab === 'calendrier' ? <ArenaCalendarSection edition={edition} /> : null}
            {arenaTab === 'pedigree' ? <ArenaPedigreeSection /> : null}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Studio.bg },
  chrome: {
    paddingHorizontal: Spacing.screenHorizontal,
    gap: 10,
    paddingBottom: 8,
    maxWidth: Spacing.onboardingMaxWidth,
    width: '100%',
    alignSelf: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: { gap: 16, maxWidth: Spacing.onboardingMaxWidth, width: '100%', alignSelf: 'center' },
  intro: studioLead,
  loadingBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, gap: 12 },
  loadingText: { fontSize: 15, ...bodyText, color: Studio.muted },
  card: studioCard,
  note: { backgroundColor: Studio.goldSoft, borderColor: Studio.gold },
  cardTitle: studioTitle,
  body: studioBody,
  lead: studioLead,
  status: {
    margin: 0,
    padding: 12,
    borderRadius: 14,
    backgroundColor: Studio.goldSoft,
    color: Studio.text,
    fontSize: 14,
    lineHeight: 20,
    ...titleText,
  },
  statusOk: { backgroundColor: Studio.okBg, color: Studio.okText },
  statusBad: { backgroundColor: Studio.errorBg, color: Studio.orange },
  error: {
    fontSize: 14,
    lineHeight: 20,
    ...titleText,
    color: Studio.orange,
    backgroundColor: Studio.errorBg,
    borderRadius: 14,
    padding: 12,
  },
  callout: {
    fontSize: 14,
    lineHeight: 20,
    ...bodyText,
    color: Studio.text,
    backgroundColor: Studio.goldSoft,
    borderRadius: 14,
    padding: 12,
  },
  field: { gap: 8 },
  fieldLabel: { fontSize: 14, ...titleText, color: Studio.text },
  consentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Studio.fieldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxOn: { backgroundColor: Studio.gold, borderColor: Studio.gold },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: Studio.fieldBorder,
    borderRadius: 14,
    paddingHorizontal: 12,
    fontSize: 15,
    color: Studio.text,
    backgroundColor: Studio.card,
  },
  hint: { fontSize: 13, ...bodyText, color: Studio.muted, fontWeight: '400' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, ...titleText },
  primaryGrow: { flexGrow: 1 },
  editBlock: { gap: 12 },
  editActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' },
  ghostBtn: { minHeight: 44, paddingHorizontal: 8, justifyContent: 'center' },
  ghostText: { fontSize: 14, ...titleText, color: Studio.muted },
  campusSwitch: { gap: 8, paddingVertical: 4 },
  campusChip: {
    borderWidth: 1,
    borderColor: Studio.fieldBorder,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  campusChipOn: { backgroundColor: Studio.goldSoft, borderColor: Studio.gold },
  campusChipText: { fontSize: 13, ...titleText, color: Studio.text },
  rankCard: {
    gap: 4,
    padding: 12,
    borderRadius: 14,
    backgroundColor: Studio.bg,
  },
  rank: { fontSize: 15, ...titleText, color: Studio.text },
  rankName: { fontSize: 15, ...titleText, color: Studio.text },
  rankScore: { fontSize: 15, ...titleText, color: Studio.orange },
  mission: {
    borderRadius: Studio.radius,
    borderWidth: 1,
    borderColor: Studio.border,
    padding: 14,
    gap: 4,
    backgroundColor: Studio.card,
  },
  missionClosed: { opacity: 0.78 },
  missionTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  missionTime: { fontSize: 13, ...titleText, color: Studio.text },
  missionState: {
    fontSize: 13,
    ...titleText,
    color: Studio.text,
    backgroundColor: Studio.chipIdle,
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  missionStateOpen: { backgroundColor: Studio.gold },
  sectionHeading: { ...titleText, color: Studio.text, fontSize: 17, marginTop: 4 },
  missionLabel: { fontSize: 16, ...titleText, color: Studio.text },
  reason: { fontSize: 14, lineHeight: 20, ...bodyText, color: Studio.text },
  result: {
    marginHorizontal: Spacing.screenHorizontal,
    marginBottom: 8,
    padding: 16,
    borderRadius: 18,
    backgroundColor: Studio.card,
    gap: 8,
  },
  resultWin: { backgroundColor: '#E8FFF6' },
  resultLose: { backgroundColor: '#FFF1EE' },
  resultKicker: { ...titleText, color: '#8A6A12', fontSize: 12, textTransform: 'uppercase' },
  resultTitle: { ...titleText, color: Studio.text, fontSize: 22 },
  resultScores: { flexDirection: 'row', gap: 10 },
  resultScore: { flex: 1, gap: 2 },
  resultCampus: { ...titleText, color: Studio.text, fontSize: 14 },
  resultName: { ...bodyText, color: Studio.muted, fontSize: 13 },
  resultPoints: { ...titleText, color: Studio.text, fontSize: 28 },
});
