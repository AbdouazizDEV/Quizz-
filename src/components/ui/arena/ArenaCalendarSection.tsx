import { StyleSheet, Text, View } from 'react-native';

import type { ArenaEdition } from '@app-types/arena.types';
import { bodyText, titleText } from '@constants/appText';
import { Studio, studioCard, studioLead, studioTitle } from '@constants/studioTheme';
import { buildArenaScheduleSummary, formatArenaDate, resolveArenaPageContent } from '@utils/arenaDisplay';

interface ArenaCalendarSectionProps {
  edition: ArenaEdition;
}

export function ArenaCalendarSection({ edition }: ArenaCalendarSectionProps) {
  const content = resolveArenaPageContent(edition);
  const scheduleLines = buildArenaScheduleSummary(edition, content);
  const periods = [...edition.periods].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>{content.calendrier.title}</Text>
      <Text style={styles.lead}>Fuseau {edition.timezone}.</Text>
      {scheduleLines.map((line) => (
        <Text key={line} style={styles.line}>
          {line}
        </Text>
      ))}
      <View style={styles.hours}>
        {edition.schedule.daily_open_hours.map((hour) => (
          <View key={hour} style={styles.hourChip}>
            <Text style={styles.hourText}>{hour}</Text>
          </View>
        ))}
      </View>
      {content.calendar_note ? <Text style={styles.callout}>{content.calendar_note}</Text> : null}
      {periods.map((period) => {
        const start = formatArenaDate(period.starts_on, edition.timezone);
        const end = formatArenaDate(period.ends_on, edition.timezone);
        const range = period.starts_on === period.ends_on ? start : `${start} → ${end}`;
        const campus = period.campus?.name ? ` · ${period.campus.name}` : '';
        return (
          <View key={period.id} style={styles.period}>
            <Text style={styles.periodTitle}>{period.label}</Text>
            <Text style={styles.line}>
              {range}
              {campus}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: studioCard,
  sectionTitle: studioTitle,
  lead: studioLead,
  line: studioLead,
  callout: {
    fontSize: 14,
    lineHeight: 20,
    ...bodyText,
    color: Studio.text,
    backgroundColor: Studio.goldSoft,
    borderRadius: 14,
    padding: 12,
  },
  hours: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hourChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: Studio.goldSoft,
    borderWidth: 1,
    borderColor: Studio.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hourText: { fontSize: 13, ...titleText, color: Studio.text },
  period: {
    gap: 4,
    padding: 12,
    borderRadius: 14,
    backgroundColor: Studio.bg,
  },
  periodTitle: { fontSize: 15, ...titleText, color: Studio.text },
});
