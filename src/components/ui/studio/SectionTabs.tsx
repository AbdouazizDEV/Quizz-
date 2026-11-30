import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { titleText } from '@constants/appText';
import { Studio } from '@constants/studioTheme';

interface SectionTabsProps<T extends string> {
  tabs: { id: T; label: string; disabled?: boolean }[];
  value: T;
  onChange: (id: T) => void;
}

export function SectionTabs<T extends string>({ tabs, value, onChange }: SectionTabsProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {tabs.map((tab) => {
        const selected = tab.id === value;
        const disabled = tab.disabled === true;
        return (
          <Pressable
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(tab.id)}
            style={[styles.chip, selected && styles.chipOn, disabled && styles.chipDisabled]}
          >
            <Text style={[styles.label, selected && styles.labelOn, disabled && styles.labelDisabled]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 2 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Studio.card,
    borderWidth: 1,
    borderColor: Studio.border,
  },
  chipOn: { backgroundColor: Studio.text, borderColor: Studio.text },
  chipDisabled: { backgroundColor: Studio.lockedBg, opacity: 0.7 },
  label: { fontSize: 14, ...titleText, color: Studio.text },
  labelOn: { color: '#FFFFFF' },
  labelDisabled: { color: Studio.muted },
});
