import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowLeftRight } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeContext';
import {
  PUZZLE_MODE_DESCRIPTIONS,
  PUZZLE_MODE_LABELS,
  PuzzleMode,
} from '../../types';

interface ModeSelectorProps {
  value: PuzzleMode;
  onChange: (mode: PuzzleMode) => void;
}

const MODES: PuzzleMode[] = ['tr_to_en', 'en_to_tr'];

export function ModeSelector({ value, onChange }: ModeSelectorProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.container,
          { backgroundColor: colors.background, borderColor: colors.border },
        ]}
      >
        {MODES.map((mode) => {
          const selected = mode === value;
          return (
            <Pressable
              key={mode}
              onPress={() => onChange(mode)}
              style={[
                styles.pill,
                selected && { backgroundColor: colors.accent },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <ArrowLeftRight
                size={14}
                color={selected ? '#FFFFFF' : colors.textSecondary}
              />
              <Text
                style={[
                  styles.label,
                  {
                    color: selected ? '#FFFFFF' : colors.textSecondary,
                    fontWeight: selected ? '700' : '600',
                  },
                ]}
              >
                {PUZZLE_MODE_LABELS[mode]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        {PUZZLE_MODE_DESCRIPTIONS[value]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  container: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  pill: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 14,
  },
  hint: {
    fontSize: 13,
    lineHeight: 19,
  },
});
