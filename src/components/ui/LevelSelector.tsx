import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { LEVEL_LABELS, VocabLevel } from '../../types';

interface LevelSelectorProps {
  value: VocabLevel;
  onChange: (level: VocabLevel) => void;
}

const LEVELS: VocabLevel[] = ['basic', 'intermediate', 'advanced'];

export function LevelSelector({ value, onChange }: LevelSelectorProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}
    >
      {LEVELS.map((lvl) => {
        const selected = lvl === value;
        return (
          <Pressable
            key={lvl}
            onPress={() => onChange(lvl)}
            style={[
              styles.pill,
              selected && {
                backgroundColor: colors.primary,
              },
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected }}
          >
            <Text
              style={[
                styles.label,
                {
                  color: selected ? colors.primaryText : colors.textSecondary,
                  fontWeight: selected ? '700' : '600',
                },
              ]}
            >
              {LEVEL_LABELS[lvl]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  pill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 15,
  },
});
