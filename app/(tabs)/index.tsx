import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Flame,
  Moon,
  Play,
  Plus,
  Sun,
} from 'lucide-react-native';
import { Card } from '../../src/components/ui/Card';
import { LevelSelector } from '../../src/components/ui/LevelSelector';
import { ModeSelector } from '../../src/components/ui/ModeSelector';
import { ProgressBar } from '../../src/components/ui/ProgressBar';
import { useAppData } from '../../src/context/AppDataContext';
import { useTheme } from '../../src/theme/ThemeContext';
import {
  LEVEL_DESCRIPTIONS,
  LEVEL_LABELS,
  PUZZLE_MODE_LABELS,
} from '../../src/types';

export default function DashboardScreen() {
  const router = useRouter();
  const { colors, isDark, toggleTheme } = useTheme();
  const {
    words,
    weakestWords,
    activePuzzle,
    stats,
    selectedLevel,
    setSelectedLevel,
    selectedMode,
    setSelectedMode,
    startNewPuzzle,
  } = useAppData();

  const [creating, setCreating] = useState(false);

  const learnedStats = useMemo(() => {
    const total = words.length;
    const learned = words.filter((w) => w.mastery_score >= 80).length;
    const pct = total > 0 ? Math.round((learned / total) * 100) : 0;
    return { total, learned, pct };
  }, [words]);

  const handleStartNew = async () => {
    if (creating) return;
    setCreating(true);
    try {
      await startNewPuzzle(selectedLevel, selectedMode);
      router.push('/puzzle');
    } finally {
      setCreating(false);
    }
  };

  const handleContinue = () => {
    router.push('/puzzle');
  };

  const activeSolvedCount = activePuzzle
    ? activePuzzle.userState.solvedWordIds.length
    : 0;
  const activeTotalCount = activePuzzle ? activePuzzle.puzzle.words.length : 0;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>YDS Pratik</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Çevrimdışı Akademik Kelime, Bulmaca & Çeviri
            </Text>
          </View>
          <Pressable
            onPress={toggleTheme}
            style={[
              styles.themeToggle,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            accessibilityLabel={isDark ? 'Aydınlık temaya geç' : 'Karanlık temaya geç'}
          >
            {isDark ? (
              <Sun size={20} color={colors.primary} />
            ) : (
              <Moon size={20} color={colors.primary} />
            )}
          </Pressable>
        </View>

        {/* Stats Row: Streak & Learned Percentage */}
        <View style={styles.statsRow}>
          <Card style={styles.statCard}>
            <View style={styles.statHeader}>
              <View
                style={[
                  styles.iconCircle,
                  { backgroundColor: colors.warningBg },
                ]}
              >
                <Flame size={18} color={colors.warning} />
              </View>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Günlük Seri
              </Text>
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {stats.streak_days}{' '}
              <Text style={[styles.statUnit, { color: colors.textSecondary }]}>
                gün
              </Text>
            </Text>
          </Card>

          <Card style={styles.statCard}>
            <View style={styles.statHeader}>
              <View
                style={[
                  styles.iconCircle,
                  { backgroundColor: colors.successBg },
                ]}
              >
                <Award size={18} color={colors.success} />
              </View>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Öğrenilen
              </Text>
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>
              %{learnedStats.pct}
            </Text>
            <ProgressBar
              progress={learnedStats.total > 0 ? learnedStats.learned / learnedStats.total : 0}
              color={colors.success}
              height={6}
              style={styles.miniProgress}
            />
            <Text style={[styles.statCaption, { color: colors.textSecondary }]}>
              {learnedStats.learned} / {learnedStats.total} kelime
            </Text>
          </Card>
        </View>

        {/* Quick Start Card */}
        <Card style={styles.sectionCard}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Hızlı Başlat
          </Text>
          <Text style={[styles.sectionHint, { color: colors.textSecondary }]}>
            {LEVEL_DESCRIPTIONS[selectedLevel]}
          </Text>

          <LevelSelector value={selectedLevel} onChange={setSelectedLevel} />

          <ModeSelector value={selectedMode} onChange={setSelectedMode} />

          {activePuzzle && (
            <Pressable
              onPress={handleContinue}
              style={({ pressed }) => [
                styles.primaryButton,
                {
                  backgroundColor: colors.accent,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <Play size={18} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>
                Devam Et ({LEVEL_LABELS[activePuzzle.level]} ·{' '}
                {PUZZLE_MODE_LABELS[activePuzzle.mode]} · {activeSolvedCount}/
                {activeTotalCount})
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={handleStartNew}
            disabled={creating}
            style={({ pressed }) => [
              styles.primaryButton,
              {
                backgroundColor: colors.primary,
                opacity: pressed || creating ? 0.85 : 1,
              },
            ]}
          >
            <Plus size={18} color={colors.primaryText} />
            <Text
              style={[styles.primaryButtonText, { color: colors.primaryText }]}
            >
              {creating ? 'Bulmaca Oluşturuluyor...' : 'Yeni Bulmaca Oluştur'}
            </Text>
          </Pressable>
        </Card>

        {/* 3 Weakest Words Card */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitleRow}>
              <AlertCircle size={18} color={colors.warning} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Günün 3 Zayıf Kelimesi
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/vocabulary')}
              style={styles.linkRow}
            >
              <Text style={[styles.linkText, { color: colors.primary }]}>
                Tümü
              </Text>
              <ArrowRight size={15} color={colors.primary} />
            </Pressable>
          </View>

          <View style={styles.weakList}>
            {weakestWords.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => router.push('/vocabulary')}
                style={[
                  styles.weakRow,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.weakInfo}>
                  <Text style={[styles.weakWord, { color: colors.text }]}>
                    {item.word}
                  </Text>
                  <Text
                    style={[styles.weakMeaning, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {item.meaning_tr}
                  </Text>
                </View>
                <View
                  style={[
                    styles.masteryBadge,
                    {
                      backgroundColor:
                        item.mastery_score < 40
                          ? colors.errorBg
                          : colors.warningBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.masteryBadgeText,
                      {
                        color:
                          item.mastery_score < 40
                            ? colors.error
                            : colors.warning,
                      },
                    ]}
                  >
                    %{item.mastery_score}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    marginTop: 2,
  },
  themeToggle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    gap: 8,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
  },
  statUnit: {
    fontSize: 15,
    fontWeight: '600',
  },
  miniProgress: {
    marginTop: 2,
  },
  statCaption: {
    fontSize: 13,
  },
  sectionCard: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  sectionHint: {
    fontSize: 15,
    lineHeight: 22,
    marginTop: -6,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '700',
  },
  weakList: {
    gap: 8,
  },
  weakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  weakInfo: {
    flex: 1,
    gap: 2,
  },
  weakWord: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  weakMeaning: {
    fontSize: 14,
  },
  masteryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  masteryBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
