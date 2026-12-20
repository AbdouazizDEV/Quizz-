import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';

import type { ArenaCampus } from '@app-types/arena.types';
import { titleText } from '@constants/appText';
import { Studio } from '@constants/studioTheme';
import { arenaCampusDisplayName } from '@utils/arenaDisplay';

interface ArenaCampusPickerProps {
  campuses: ArenaCampus[];
  selectedId: string | null;
  onSelect: (campusId: string) => void;
  disabled?: boolean;
}

export function ArenaCampusPicker({
  campuses,
  selectedId,
  onSelect,
  disabled = false,
}: ArenaCampusPickerProps) {
  return (
    <View style={styles.list}>
      {campuses.map((campus) => {
        const selected = campus.id === selectedId;
        const acronym = (campus.acronym || campus.code || '?').slice(0, 3).toUpperCase();
        return (
          <Pressable
            key={campus.id}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onSelect(campus.id)}
            style={({ pressed }) => [
              styles.row,
              selected && styles.rowSelected,
              pressed && !disabled && { opacity: 0.92 },
              disabled && styles.rowDisabled,
            ]}
          >
            {campus.logo_url ? (
              <Image source={{ uri: campus.logo_url }} style={styles.logo} />
            ) : (
              <View style={[styles.logoFallback, selected && styles.logoFallbackSelected]}>
                <Text style={styles.logoText}>{acronym}</Text>
              </View>
            )}
            <View style={styles.labelCol}>
              <Text style={[styles.name, selected && styles.nameSelected]}>
                {arenaCampusDisplayName(campus)}
              </Text>
              <Text style={styles.hint}>
                {[campus.acronym || campus.code, campus.city, campus.role === 'backup' ? 'Remplaçant' : null]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
            <View style={[styles.radio, selected && styles.radioSelected]}>
              {selected ? <Feather name="check" size={14} color={Studio.text} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderColor: Studio.border,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
    backgroundColor: Studio.card,
    minHeight: 64,
  },
  rowSelected: {
    borderColor: Studio.gold,
    backgroundColor: Studio.goldSoft,
  },
  rowDisabled: { opacity: 0.6 },
  logo: { width: 40, height: 40, borderRadius: 20, backgroundColor: Studio.chipIdle },
  logoFallback: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Studio.chipIdle,
    borderWidth: 1,
    borderColor: Studio.border,
  },
  logoFallbackSelected: { borderColor: Studio.gold },
  logoText: { fontSize: 11, fontWeight: '800', color: Studio.text },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Studio.fieldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: Studio.gold,
    backgroundColor: Studio.gold,
  },
  labelCol: { flex: 1, gap: 2 },
  name: { fontSize: 15, ...titleText, color: Studio.text },
  nameSelected: { color: Studio.text },
  hint: { fontSize: 12, fontWeight: '600', color: Studio.muted },
});
