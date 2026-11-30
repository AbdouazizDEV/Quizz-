import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isAxiosError } from 'axios';

import { BadgeGrid } from '@components/ui/badges/BadgeGrid';
import { SectionTabs } from '@components/ui/studio/SectionTabs';
import { StudioButton } from '@components/ui/studio/StudioButton';
import { StatisticsNavbar } from '@components/ui/statistics/StatisticsNavbar';
import { profileFonts } from '@components/ui/profile/ProfileFonts';
import { titleText } from '@constants/appText';
import { Routes } from '@constants/Routes';
import { Spacing } from '@constants/Spacing';
import { Studio, studioBody, studioCard, studioLead, studioTitle } from '@constants/studioTheme';
import { readApiError } from '@services/payments/paymentsRepository';
import {
  optionChoices,
  progressionApi,
  type CategoryStat,
  type Notebook,
  type PlayerBadge,
  type ReviewQuestion,
  type StyleItem,
  type WeeklyGoal,
} from '@services/progression/progressionRepository';

type CarnetTab = 'erreurs' | 'badges' | 'style' | 'semaine';
type StyleKind = 'frame' | 'theme' | 'avatar';

function isPremiumDenied(error: unknown): boolean {
  if (isAxiosError(error) && error.response?.status === 403) return true;
  return readApiError(error, '').toLowerCase().includes('réservé au premium');
}

export default function CarnetScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [badges, setBadges] = useState<PlayerBadge[]>([]);
  const [stylesCatalog, setStylesCatalog] = useState<StyleItem[]>([]);
  const [goal, setGoal] = useState<WeeklyGoal | null>(null);
  const [stats, setStats] = useState<CategoryStat[]>([]);
  const [review, setReview] = useState<ReviewQuestion[] | null>(null);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [notebookLocked, setNotebookLocked] = useState(false);
  const [goalLocked, setGoalLocked] = useState(false);
  const [statsLocked, setStatsLocked] = useState(false);
  const [reviewLocked, setReviewLocked] = useState(false);
  const [tab, setTab] = useState<CarnetTab>('erreurs');
  const [styleKind, setStyleKind] = useState<StyleKind>('frame');
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const [reviewIndex, setReviewIndex] = useState(0);

  const load = useCallback(async (options?: { keepNotice?: boolean }) => {
    if (!options?.keepNotice) setNotice(null);
    const badgeRes = await progressionApi.badges().catch(() => null);
    if (badgeRes) setBadges(badgeRes.badges);
    const styleRes = await progressionApi.style().catch(() => null);
    if (styleRes) setStylesCatalog(styleRes.catalog);

    try {
      setNotebook(await progressionApi.notebook());
      setNotebookLocked(false);
    } catch (error) {
      setNotebookLocked(isPremiumDenied(error));
      if (!options?.keepNotice && !isPremiumDenied(error)) {
        setNotice(readApiError(error, 'Le carnet est indisponible pour le moment.'));
      }
    }

    try {
      setGoal(await progressionApi.goal());
      setGoalLocked(false);
    } catch (error) {
      setGoalLocked(isPremiumDenied(error));
    }

    try {
      const statsRes = await progressionApi.stats();
      setStats(statsRes.categories);
      setStatsLocked(false);
    } catch (error) {
      setStatsLocked(isPremiumDenied(error));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const equip = async (item: StyleItem) => {
    if (item.locked) return;
    const key = item.kind === 'frame' ? 'frame_code' : item.kind === 'theme' ? 'theme_code' : 'avatar_code';
    try {
      await progressionApi.equip({ [key]: item.code });
      await load({ keepNotice: true });
    } catch (error) {
      setNotice(readApiError(error, 'Ce style n’est pas disponible.'));
    }
  };

  const submitReview = async () => {
    if (!review) return;
    try {
      const result = await progressionApi.submitReview(
        review.map((question) => ({ questionId: question.question_id, selected: picks[question.question_id] })),
      );
      setNotice(`${result.resolved} erreur(s) corrigée(s). Points ajoutés : ${result.points_awarded}.`);
      setReview(null);
      await load({ keepNotice: true });
    } catch (error) {
      setNotice(readApiError(error, 'La révision n’a pas pu être envoyée.'));
    }
  };

  const currentQuestion = review?.[reviewIndex] ?? null;
  const activeCategory =
    notebook?.categories.find((category) => category.category_name === openCategory) ??
    notebook?.categories[0] ??
    null;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.chrome}>
        <StatisticsNavbar title="Carnet" fonts={profileFonts} onBack={() => router.back()} fullWidth />
        <Text style={styles.lead}>La révision n’ajoute aucun point au classement.</Text>
        <SectionTabs
          tabs={[
            { id: 'erreurs', label: 'Erreurs' },
            { id: 'badges', label: 'Badges' },
            { id: 'style', label: 'Style', disabled: true },
            { id: 'semaine', label: 'Semaine' },
          ]}
          value={tab}
          onChange={(next) => {
            if (next === 'style') return;
            setTab(next);
          }}
        />
      </View>
      <ScrollView
        key={tab}
        style={styles.panel}
        contentContainerStyle={[styles.panelContent, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        {tab === 'erreurs' ? (
          notebookLocked ? (
            <LockCard title="Carnet d’erreurs" onPremium={() => router.push(Routes.PREMIUM)} />
          ) : (
            <View style={styles.card}>
              <Text style={styles.title}>Carnet d’erreurs</Text>
              {notebook?.access === 'empty' ? (
                <Text style={styles.empty}>
                  {notebook.message || 'Aucune erreur à revoir pour le moment'}
                </Text>
              ) : null}
              {notebook?.access === 'embargoed' ? (
                <Text style={styles.notice}>
                  {notebook.message ||
                    `Disponible ${notebook.available_after_label ?? 'après clôture du jour'}.`}
                </Text>
              ) : null}
              {notebook &&
              (notebook.access === 'open' || (!notebook.access && notebook.open_count > 0)) ? (
                <Text style={styles.body}>{notebook.open_count} question(s) encore ouvertes.</Text>
              ) : null}
              {review ||
              !(notebook && (notebook.access === 'open' || (!notebook.access && notebook.open_count > 0))) ? null : (
                <View style={styles.block}>
                  {notebook.categories.map((category) => {
                    const open = activeCategory?.category_name === category.category_name;
                    return (
                      <Pressable
                        key={category.category_name}
                        accessibilityRole="button"
                        onPress={() => setOpenCategory(open ? null : category.category_name)}
                        style={styles.categoryRow}
                      >
                        <Text style={styles.subtitle}>{category.category_name}</Text>
                        <Text style={styles.styleEm}>{category.open_count}</Text>
                      </Pressable>
                    );
                  })}
                  {activeCategory?.mistakes.map((mistake) => (
                    <View key={mistake.question_id} style={styles.mistake}>
                      <Text style={styles.question}>{mistake.question_text}</Text>
                      <Text style={styles.answerLine}>
                        <Text style={styles.answerLabel}>Ta réponse </Text>
                        {mistake.your_answer ?? '—'}
                      </Text>
                      <Text style={styles.answerLine}>
                        <Text style={styles.answerLabel}>Bonne réponse </Text>
                        {mistake.correct_answer ?? '—'}
                      </Text>
                      {mistake.explanation ? <Text style={styles.explain}>{mistake.explanation}</Text> : null}
                    </View>
                  ))}
                </View>
              )}
              {reviewLocked ? <LockCard title="Révision" onPremium={() => router.push(Routes.PREMIUM)} /> : null}
              {!review &&
              !reviewLocked &&
              notebook &&
              notebook.open_count > 0 &&
              (notebook.access === 'open' || !notebook.access) ? (
                <StudioButton
                  label="Refaire les questions ratées"
                  onPress={() => {
                    void progressionApi
                      .review()
                      .then((res) => {
                        setReviewLocked(false);
                        setReview(res.questions);
                        setReviewIndex(0);
                        setPicks({});
                      })
                      .catch((error) => {
                        if (isPremiumDenied(error)) {
                          setReviewLocked(true);
                          return;
                        }
                        setNotice(readApiError(error, 'La révision est indisponible.'));
                      });
                  }}
                />
              ) : null}
              {currentQuestion ? (
                <View style={styles.mistake}>
                  <Text style={styles.lead}>
                    Question {reviewIndex + 1} sur {review?.length ?? 0}
                  </Text>
                  <Text style={styles.subtitle}>{currentQuestion.question_text}</Text>
                  {optionChoices(currentQuestion.options).map((option) => {
                    const selected = picks[currentQuestion.question_id] === option.id;
                    return (
                      <Pressable
                        key={option.id}
                        onPress={() =>
                          setPicks((current) => ({ ...current, [currentQuestion.question_id]: option.id }))
                        }
                        style={[styles.choice, selected && styles.choiceOn]}
                      >
                        <Text style={styles.body}>{option.label}</Text>
                      </Pressable>
                    );
                  })}
                  <View style={styles.actions}>
                    {reviewIndex > 0 ? (
                      <StudioButton
                        label="Précédente"
                        variant="secondary"
                        onPress={() => setReviewIndex((index) => Math.max(0, index - 1))}
                      />
                    ) : null}
                    {review && reviewIndex < review.length - 1 ? (
                      <StudioButton
                        label="Suivante"
                        disabled={!picks[currentQuestion.question_id]}
                        onPress={() => setReviewIndex((index) => index + 1)}
                      />
                    ) : (
                      <StudioButton label="Corriger sans marquer de points" onPress={() => void submitReview()} />
                    )}
                  </View>
                </View>
              ) : null}
            </View>
          )
        ) : null}

        {tab === 'badges' ? (
          <View style={styles.card}>
            <Text style={styles.title}>Badges d’Afrique de l’Ouest</Text>
            <Text style={styles.body}>
              Médaillons de terre cuite, indigo waxi et or du Sahel. Un badge non obtenu reste le même objet, mat.
            </Text>
            <BadgeGrid badges={badges} />
          </View>
        ) : null}

        {tab === 'style' ? (
          <View style={styles.card}>
            <Text style={styles.title}>Style</Text>
            <SectionTabs
              tabs={[
                { id: 'frame', label: 'Cadre' },
                { id: 'theme', label: 'Thème' },
                { id: 'avatar', label: 'Avatar' },
              ]}
              value={styleKind}
              onChange={setStyleKind}
            />
            {stylesCatalog
              .filter((item) => item.kind === styleKind)
              .map((item) => (
                <Pressable
                  key={item.code}
                  disabled={item.locked}
                  onPress={() => void equip(item)}
                  style={[styles.styleRow, item.locked && styles.styleLocked]}
                >
                  <Text style={[styles.styleName, item.locked && styles.styleNameLocked]}>{item.name}</Text>
                  <Text style={styles.styleEm}>{item.locked ? 'Premium' : 'Équiper'}</Text>
                </Pressable>
              ))}
          </View>
        ) : null}

        {tab === 'semaine' ? (
          <>
            {goalLocked ? (
              <LockCard title="Objectif de la semaine" onPremium={() => router.push(Routes.PREMIUM)} />
            ) : goal ? (
              <View style={styles.card}>
                <Text style={styles.title}>Objectif de la semaine</Text>
                <Text style={styles.lead}>{goal.label}</Text>
                <Text style={styles.count}>
                  {goal.progress}/{goal.target}
                </Text>
                <View style={styles.meter}>
                  <LinearGradient
                    colors={[Studio.orange, '#F5A623']}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={[
                      styles.meterFill,
                      {
                        width: `${goal.target > 0 ? Math.min(100, Math.round((goal.progress / goal.target) * 100)) : 0}%`,
                      },
                    ]}
                  />
                </View>
                <View style={styles.actions}>
                  <StudioButton
                    label={goal.reminder_enabled ? 'Rappel activé' : 'Activer le rappel'}
                    variant="secondary"
                    onPress={() => {
                      void progressionApi
                        .reminder(!goal.reminder_enabled)
                        .then(() => load({ keepNotice: true }))
                        .catch((error) => setNotice(readApiError(error, 'Le rappel n’a pas été enregistré.')));
                    }}
                  />
                  <StudioButton
                    label="Geler la série"
                    variant="secondary"
                    onPress={() => {
                      void progressionApi
                        .freeze()
                        .then(() => load({ keepNotice: true }))
                        .catch((error) => setNotice(readApiError(error, 'Le gel n’est pas disponible.')));
                    }}
                  />
                </View>
              </View>
            ) : null}
            {statsLocked ? (
              <LockCard title="30 derniers jours" onPremium={() => router.push(Routes.PREMIUM)} />
            ) : stats.length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.title}>30 derniers jours</Text>
                {stats.map((row) => (
                  <View key={row.category_name} style={styles.statRow}>
                    <Text style={styles.subtitle}>{row.category_name}</Text>
                    <Text style={styles.lead}>
                      {row.plays} parties classées · {row.open_mistakes} erreurs ouvertes
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

function LockCard({ title, onPremium }: { title: string; onPremium: () => void }) {
  return (
    <View style={styles.lock}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.lead}>Réservé au Premium. Ces outils n’ajoutent aucun point.</Text>
      <StudioButton label="Voir le Premium" onPress={onPremium} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Studio.bg },
  chrome: {
    paddingHorizontal: Spacing.screenHorizontal,
    gap: 10,
    paddingBottom: 8,
    maxWidth: Spacing.onboardingMaxWidth,
    width: '100%',
    alignSelf: 'center',
  },
  panel: { flex: 1 },
  panelContent: {
    paddingHorizontal: Spacing.screenHorizontal,
    paddingTop: 8,
    gap: 14,
    maxWidth: Spacing.onboardingMaxWidth,
    width: '100%',
    alignSelf: 'center',
  },
  categoryRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: Studio.bg,
  },
  lead: studioLead,
  card: studioCard,
  lock: {
    ...studioCard,
    backgroundColor: Studio.orangeSoft,
    borderColor: 'rgba(232, 67, 26, 0.28)',
  },
  title: studioTitle,
  subtitle: { fontSize: 16, ...titleText, color: Studio.text },
  count: { fontSize: 18, ...titleText, color: Studio.text },
  body: studioBody,
  question: { fontSize: 15, ...titleText, color: Studio.text },
  answerLine: { fontSize: 15, lineHeight: 22, ...titleText, color: Studio.text },
  answerLabel: {
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: Studio.orange,
    ...titleText,
  },
  explain: studioLead,
  empty: {
    fontSize: 14,
    lineHeight: 20,
    ...titleText,
    color: Studio.muted,
    backgroundColor: Studio.bg,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  notice: {
    fontSize: 14,
    lineHeight: 20,
    ...titleText,
    color: Studio.text,
    backgroundColor: Studio.goldSoft,
    borderRadius: 14,
    padding: 12,
  },
  block: { gap: 8 },
  mistake: {
    gap: 4,
    borderRadius: 14,
    padding: 12,
    backgroundColor: Studio.bg,
  },
  choice: {
    minHeight: 44,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    justifyContent: 'center',
    backgroundColor: Studio.bg,
  },
  choiceOn: {
    backgroundColor: Studio.goldSoft,
    borderWidth: 1,
    borderColor: Studio.gold,
  },
  styleRow: {
    minHeight: 56,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Studio.border,
    backgroundColor: Studio.card,
  },
  styleLocked: { backgroundColor: Studio.lockedBg },
  styleName: { flex: 1, fontSize: 15, ...titleText, color: Studio.text },
  styleNameLocked: { color: Studio.muted },
  styleEm: { fontSize: 12, ...titleText, color: Studio.orange },
  actions: { gap: 10 },
  meter: {
    height: 10,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: 999,
  },
  statRow: {
    gap: 4,
    padding: 12,
    borderRadius: 14,
    backgroundColor: Studio.bg,
  },
});
