import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeContext';
import { PlacedWord } from '../../types';

interface ClueBarProps {
  word: PlacedWord | null;
  onPrev: () => void;
  onNext: () => void;
  onPressClue?: () => void;
}

export function ClueBar({ word, onPrev, onNext, onPressClue }: ClueBarProps) {
  const { colors } = useTheme();

  if (!word) {
    return null;
  }

  const directionLabel = word.direction === 'across' ? 'Yatay' : 'Dikey';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <Pressable
        onPress={onPrev}
        style={({ pressed }) => [
          styles.navButton,
          { backgroundColor: pressed ? colors.border : 'transparent' },
        ]}
        accessibilityLabel="Önceki ipucu"
        hitSlop={6}
      >
        <ChevronLeft size={22} color={colors.primary} />
      </Pressable>

      <Pressable
        onPress={onPressClue}
        style={styles.clueContent}
        accessibilityLabel="Aktif ipucu"
      >
        <View style={styles.badgeRow}>
          <View
            style={[styles.badge, { backgroundColor: colors.activeRowHighlight }]}
          >
            <Text style={[styles.badgeText, { color: colors.accent }]}>
              {word.number} {directionLabel}
            </Text>
          </View>
          <Text style={[styles.lengthText, { color: colors.textSecondary }]}>
            {word.length} harf
          </Text>
        </View>
        <Text
          style={[styles.clueText, { color: colors.text }]}
          numberOfLines={3}
        >
          {word.clue}
        </Text>
      </Pressable>

      <Pressable
        onPress={onNext}
        style={({ pressed }) => [
          styles.navButton,
          { backgroundColor: pressed ? colors.border : 'transparent' },
        ]}
        accessibilityLabel="Sonraki ipucu"
        hitSlop={6}
      >
        <ChevronRight size={22} color={colors.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    gap: 6,
  },
  navButton: {
    width: 36,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clueContent: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  lengthText: {
    fontSize: 12,
    fontWeight: '500',
  },
  clueText: {
    fontSize: 15,
    lineHeight: 22.5,
    fontWeight: '500',
  },
});
