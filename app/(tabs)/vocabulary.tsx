import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookOpen, Layers, Search, X } from 'lucide-react-native';
import { FlashcardDeck } from '../../src/components/practice/FlashcardDeck';
import { ProgressBar } from '../../src/components/ui/ProgressBar';
import { useAppData } from '../../src/context/AppDataContext';
import { useTheme } from '../../src/theme/ThemeContext';
import { LEVEL_LABELS, POS_TR, WordRecord } from '../../src/types';

type MasteryFilter = 'all' | 'learned' | 'studying' | 'hard';
type VocabViewMode = 'dictionary' | 'flashcards';

const FILTER_OPTIONS: { key: MasteryFilter; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'learned', label: 'Öğrenildi (>80%)' },
  { key: 'studying', label: 'Çalışılıyor' },
  { key: 'hard', label: 'Zorlanılan (<40%)' },
];

export default function VocabularyScreen() {
  const { colors } = useTheme();
  const { words } = useAppData();

  const [viewMode, setViewMode] = useState<VocabViewMode>('dictionary');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<MasteryFilter>('all');
  const [selectedWord, setSelectedWord] = useState<WordRecord | null>(null);

  const filteredWords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return words.filter((w) => {
      if (filter === 'learned' && w.mastery_score <= 80) return false;
      if (
        filter === 'studying' &&
        (w.mastery_score < 40 || w.mastery_score > 80)
      ) {
        return false;
      }
      if (filter === 'hard' && w.mastery_score >= 40) return false;

      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        w.meaning_tr.toLowerCase().includes(q) ||
        w.synonyms.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [words, query, filter]);

  const getMasteryTone = (score: number) => {
    if (score > 80) {
      return { bg: colors.successBg, fg: colors.success };
    }
    if (score >= 40) {
      return { bg: colors.warningBg, fg: colors.warning };
    }
    return { bg: colors.errorBg, fg: colors.error };
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Kelime Havuzu</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {words.length} akademik YDS kelimesi · sözlük ve bilgi kartları
        </Text>

        {/* Sözlük / Bilgi Kartı Switcher */}
        <View
          style={[
            styles.modeSwitcher,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => setViewMode('dictionary')}
            style={[
              styles.modePill,
              viewMode === 'dictionary' && { backgroundColor: colors.primary },
            ]}
          >
            <BookOpen
              size={15}
              color={
                viewMode === 'dictionary'
                  ? colors.primaryText
                  : colors.textSecondary
              }
            />
            <Text
              style={[
                styles.modePillText,
                {
                  color:
                    viewMode === 'dictionary'
                      ? colors.primaryText
                      : colors.textSecondary,
                },
              ]}
            >
              Sözlük ({filteredWords.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setViewMode('flashcards')}
            style={[
              styles.modePill,
              viewMode === 'flashcards' && { backgroundColor: colors.primary },
            ]}
          >
            <Layers
              size={15}
              color={
                viewMode === 'flashcards'
                  ? colors.primaryText
                  : colors.textSecondary
              }
            />
            <Text
              style={[
                styles.modePillText,
                {
                  color:
                    viewMode === 'flashcards'
                      ? colors.primaryText
                      : colors.textSecondary,
                },
              ]}
            >
              Bilgi Kartı
            </Text>
          </Pressable>
        </View>

        {viewMode === 'dictionary' && (
          <>
            {/* Search Input */}
            <View
              style={[
                styles.searchBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Search size={18} color={colors.textSecondary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Kelime, Türkçe anlam veya eş anlamlı ara..."
                placeholderTextColor={colors.textSecondary}
                style={[styles.searchInput, { color: colors.text }]}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <X size={18} color={colors.textSecondary} />
                </Pressable>
              )}
            </View>

            {/* Filter Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {FILTER_OPTIONS.map((opt) => {
                const active = filter === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setFilter(opt.key)}
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : colors.surface,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        {
                          color: active
                            ? colors.primaryText
                            : colors.textSecondary,
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </>
        )}
      </View>

      {viewMode === 'flashcards' ? (
        <ScrollView
          contentContainerStyle={styles.flashcardScroll}
          showsVerticalScrollIndicator={false}
        >
          <FlashcardDeck />
        </ScrollView>
      ) : (
      <FlatList
        data={filteredWords}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Bu filtreye uygun kelime bulunamadı.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const tone = getMasteryTone(item.mastery_score);
          return (
            <Pressable
              onPress={() => setSelectedWord(item)}
              style={[
                styles.wordCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.wordLeft}>
                <View style={styles.wordTopRow}>
                  <Text style={[styles.wordText, { color: colors.text }]}>
                    {item.word}
                  </Text>
                  <View
                    style={[
                      styles.levelTag,
                      { backgroundColor: colors.background },
                    ]}
                  >
                    <Text
                      style={[
                        styles.levelTagText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {LEVEL_LABELS[item.level]}
                    </Text>
                  </View>
                </View>
                <Text
                  style={[styles.meaningText, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {item.meaning_tr}
                </Text>
              </View>

              <View
                style={[styles.scoreBadge, { backgroundColor: tone.bg }]}
              >
                <Text style={[styles.scoreBadgeText, { color: tone.fg }]}>
                  %{item.mastery_score}
                </Text>
              </View>
            </Pressable>
          );
        }}
      />
      )}

      {/* Word Detail Modal */}
      <Modal
        visible={selectedWord !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedWord(null)}
      >
        <View style={styles.modalBackdrop}>
          {selectedWord && (
            <View
              style={[
                styles.modalSheet,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.modalHeader,
                  { borderBottomColor: colors.border },
                ]}
              >
                <View>
                  <Text style={[styles.modalWord, { color: colors.text }]}>
                    {selectedWord.word}
                  </Text>
                  <Text
                    style={[
                      styles.modalMeta,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {POS_TR[selectedWord.pos.toLowerCase()] ?? selectedWord.pos}{' '}
                    · {LEVEL_LABELS[selectedWord.level]} Seviyesi
                  </Text>
                </View>
                <Pressable
                  onPress={() => setSelectedWord(null)}
                  style={styles.closeBtn}
                  accessibilityLabel="Kapat"
                >
                  <X size={22} color={colors.textSecondary} />
                </Pressable>
              </View>

              <ScrollView
                contentContainerStyle={styles.modalBody}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.detailBlock}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Türkçe Anlamı
                  </Text>
                  <Text style={[styles.detailValue, { color: colors.text }]}>
                    {selectedWord.meaning_tr}
                  </Text>
                </View>

                <View style={styles.detailBlock}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Akademik Eş Anlamlılar
                  </Text>
                  <View style={styles.synRow}>
                    {selectedWord.synonyms.map((syn) => (
                      <View
                        key={syn}
                        style={[
                          styles.synChip,
                          { backgroundColor: colors.activeRowHighlight },
                        ]}
                      >
                        <Text
                          style={[
                            styles.synChipText,
                            { color: colors.accent },
                          ]}
                        >
                          {syn}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>

                <View style={styles.detailBlock}>
                  <Text
                    style={[
                      styles.detailLabel,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Akademik Örnek Cümle
                  </Text>
                  <View
                    style={[
                      styles.exampleBox,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.exampleText, { color: colors.text }]}>
                      {selectedWord.example_sentence.replace(
                        '_____',
                        selectedWord.word.toLowerCase()
                      )}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailBlock}>
                  <View style={styles.masteryRow}>
                    <Text
                      style={[
                        styles.detailLabel,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Kişisel Ustalık Puanı
                    </Text>
                    <Text
                      style={[styles.masteryNum, { color: colors.primary }]}
                    >
                      {selectedWord.mastery_score} / 100
                    </Text>
                  </View>
                  <ProgressBar
                    progress={selectedWord.mastery_score / 100}
                    color={getMasteryTone(selectedWord.mastery_score).fg}
                    height={10}
                  />
                  <Text
                    style={[
                      styles.seenText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Bulmacalarda görülme sayısı: {selectedWord.seen_count}
                  </Text>
                </View>
              </ScrollView>
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 15,
    marginTop: -6,
  },
  modeSwitcher: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  modePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  modePillText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  flashcardScroll: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 10,
  },
  wordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  wordLeft: {
    flex: 1,
    gap: 4,
  },
  wordTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wordText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  levelTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  levelTagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  meaningText: {
    fontSize: 15,
  },
  scoreBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  scoreBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  modalWord: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  modalMeta: {
    fontSize: 14,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  modalBody: {
    padding: 16,
    gap: 16,
    paddingBottom: 32,
  },
  detailBlock: {
    gap: 6,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: 17,
    fontWeight: '600',
    lineHeight: 24,
  },
  synRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  synChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  synChipText: {
    fontSize: 14,
    fontWeight: '700',
  },
  exampleBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  exampleText: {
    fontSize: 15,
    lineHeight: 23,
  },
  masteryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  masteryNum: {
    fontSize: 15,
    fontWeight: '800',
  },
  seenText: {
    fontSize: 13,
    marginTop: 2,
  },
});
