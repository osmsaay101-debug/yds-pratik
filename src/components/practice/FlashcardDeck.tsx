import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Shuffle,
} from 'lucide-react-native';
import { Card } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';
import { useAppData } from '../../context/AppDataContext';
import { useTheme } from '../../theme/ThemeContext';
import {
  LEVEL_LABELS,
  POS_TR,
  PuzzleMode,
  VocabLevel,
  WordRecord,
} from '../../types';

type DeckFilter = 'all' | 'weak' | VocabLevel;

const DECK_FILTERS: { key: DeckFilter; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'weak', label: 'Zayıf (<60%)' },
  { key: 'basic', label: 'Giriş' },
  { key: 'intermediate', label: 'Orta' },
  { key: 'advanced', label: 'İleri' },
];

function shuffleWords(list: WordRecord[]): WordRecord[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function FlashcardDeck() {
  const { colors } = useTheme();
  const { words, recordWordCompletion } = useAppData();

  // Front face direction: en_to_tr = Front English / Back Turkish, tr_to_en = Front Turkish / Back English
  const [cardDirection, setCardDirection] = useState<PuzzleMode>('en_to_tr');
  const [filter, setFilter] = useState<DeckFilter>('all');
  const [deck, setDeck] = useState<WordRecord[]>([]);
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [knownCount, setKnownCount] = useState(0);

  const filteredPool = useMemo(() => {
    if (filter === 'all') return words;
    if (filter === 'weak') return words.filter((w) => w.mastery_score < 60);
    return words.filter((w) => w.level === filter);
  }, [words, filter]);

  useEffect(() => {
    setDeck(shuffleWords(filteredPool));
    setIndex(0);
    setIsFlipped(false);
    setKnownCount(0);
  }, [filter, words.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentCard = deck[index] ?? null;

  const handleShuffle = useCallback(() => {
    setDeck(shuffleWords(filteredPool));
    setIndex(0);
    setIsFlipped(false);
    setKnownCount(0);
  }, [filteredPool]);

  const handleStep = useCallback(
    (delta: 1 | -1) => {
      if (deck.length === 0) return;
      setIsFlipped(false);
      setIndex((prev) => (prev + delta + deck.length) % deck.length);
    },
    [deck.length]
  );

  const handleMarkKnown = useCallback(() => {
    if (!currentCard) return;
    setKnownCount((c) => c + 1);
    void recordWordCompletion(currentCard.id, 0, false);
    setIsFlipped(false);
    setIndex((prev) => (prev + 1 < deck.length ? prev + 1 : 0));
  }, [currentCard, deck.length, recordWordCompletion]);

  const handleRepeatLater = useCallback(() => {
    if (!currentCard) return;
    // Re-insert this card 4 positions ahead in the session so user reviews it soon
    setDeck((prev) => {
      if (prev.length <= 1) return prev;
      const copy = [...prev];
      const insertAt = Math.min(copy.length, index + 5);
      copy.splice(insertAt, 0, currentCard);
      return copy;
    });
    setIsFlipped(false);
    setIndex((prev) => prev + 1);
  }, [currentCard, index]);

  const isEnFront = cardDirection === 'en_to_tr';

  return (
    <View style={styles.container}>
      {/* Direction Toggle: EN → TR vs TR → EN */}
      <Card style={styles.controlsCard}>
        <View
          style={[
            styles.dirToggle,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => {
              setCardDirection('en_to_tr');
              setIsFlipped(false);
            }}
            style={[
              styles.dirPill,
              isEnFront && { backgroundColor: colors.accent },
            ]}
          >
            <ArrowLeftRight
              size={14}
              color={isEnFront ? '#FFFFFF' : colors.textSecondary}
            />
            <Text
              style={[
                styles.dirLabel,
                { color: isEnFront ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              Ön Yüz: İngilizce (EN → TR)
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setCardDirection('tr_to_en');
              setIsFlipped(false);
            }}
            style={[
              styles.dirPill,
              !isEnFront && { backgroundColor: colors.accent },
            ]}
          >
            <ArrowLeftRight
              size={14}
              color={!isEnFront ? '#FFFFFF' : colors.textSecondary}
            />
            <Text
              style={[
                styles.dirLabel,
                { color: !isEnFront ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              Ön Yüz: Türkçe (TR → EN)
            </Text>
          </Pressable>
        </View>

        {/* Filter Pills + Shuffle */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {DECK_FILTERS.map((opt) => {
            const active = filter === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => setFilter(opt.key)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? colors.primary : colors.background,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    {
                      color: active ? colors.primaryText : colors.textSecondary,
                    },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={handleShuffle}
            style={[
              styles.filterPill,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              },
            ]}
          >
            <Shuffle size={13} color={colors.primary} />
            <Text style={[styles.filterText, { color: colors.primary }]}>
              Karıştır
            </Text>
          </Pressable>
        </ScrollView>
      </Card>

      {!currentCard ? (
        <Card style={styles.emptyCard}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Bu filtrede gösterilecek bilgi kartı bulunamadı.
          </Text>
        </Card>
      ) : (
        <>
          {/* Progress row */}
          <View style={styles.progressHeader}>
            <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>
              Kart{' '}
              <Text style={{ color: colors.text, fontWeight: '800' }}>
                {index + 1} / {deck.length}
              </Text>
            </Text>
            <Text style={[styles.progressLabel, { color: colors.success }]}>
              Bildiğin: {knownCount}
            </Text>
          </View>
          <ProgressBar
            progress={deck.length > 0 ? (index + 1) / deck.length : 0}
            color={colors.primary}
            height={6}
          />

          {/* Interactive Flashcard */}
          <Pressable
            onPress={() => setIsFlipped((f) => !f)}
            style={[
              styles.flashcard,
              {
                backgroundColor: isFlipped
                  ? colors.surface
                  : colors.surface,
                borderColor: isFlipped ? colors.accent : colors.border,
                borderWidth: isFlipped ? 2 : 1.5,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Kartı çevir"
          >
            <View style={styles.cardTopMeta}>
              <View
                style={[
                  styles.metaBadge,
                  { backgroundColor: colors.activeRowHighlight },
                ]}
              >
                <Text style={[styles.metaBadgeText, { color: colors.accent }]}>
                  {LEVEL_LABELS[currentCard.level]} ·{' '}
                  {POS_TR[currentCard.pos.toLowerCase()] ?? currentCard.pos}
                </Text>
              </View>
              <View
                style={[
                  styles.metaBadge,
                  {
                    backgroundColor: isFlipped
                      ? colors.successBg
                      : colors.background,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.metaBadgeText,
                    {
                      color: isFlipped
                        ? colors.success
                        : colors.textSecondary,
                    },
                  ]}
                >
                  {isFlipped ? 'Arka Yüz' : 'Ön Yüz'} · %{currentCard.mastery_score}
                </Text>
              </View>
            </View>

            {!isFlipped ? (
              <View style={styles.frontBody}>
                <Text style={[styles.mainWord, { color: colors.text }]}>
                  {isEnFront ? currentCard.word : currentCard.meaning_tr}
                </Text>
                <Text
                  style={[styles.tapHint, { color: colors.textSecondary }]}
                >
                  Cevabı görmek için karta dokun
                </Text>
              </View>
            ) : (
              <View style={styles.backBody}>
                <Text style={[styles.answerWord, { color: colors.primary }]}>
                  {isEnFront ? currentCard.meaning_tr : currentCard.word}
                </Text>

                {currentCard.synonyms.length > 0 && (
                  <View style={styles.synRow}>
                    {currentCard.synonyms.map((syn) => (
                      <View
                        key={syn}
                        style={[
                          styles.synChip,
                          { backgroundColor: colors.activeRowHighlight },
                        ]}
                      >
                        <Text
                          style={[styles.synChipText, { color: colors.accent }]}
                        >
                          {syn}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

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
                    {currentCard.example_sentence.replace(
                      '_____',
                      currentCard.word.toLowerCase()
                    )}
                  </Text>
                </View>
              </View>
            )}
          </Pressable>

          {/* Action Bar: Prev, Repeat, Known, Next */}
          <View style={styles.actionsRow}>
            <Pressable
              onPress={() => handleStep(-1)}
              style={[
                styles.iconNavBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              accessibilityLabel="Önceki kart"
            >
              <ChevronLeft size={20} color={colors.textSecondary} />
            </Pressable>

            <Pressable
              onPress={handleRepeatLater}
              style={[
                styles.rateBtn,
                {
                  backgroundColor: colors.warningBg,
                  borderColor: colors.warning,
                },
              ]}
            >
              <RotateCcw size={16} color={colors.warning} />
              <Text style={[styles.rateBtnText, { color: colors.warning }]}>
                Tekrar Et
              </Text>
            </Pressable>

            <Pressable
              onPress={handleMarkKnown}
              style={[
                styles.rateBtn,
                {
                  backgroundColor: colors.successBg,
                  borderColor: colors.success,
                },
              ]}
            >
              <Check size={17} color={colors.success} />
              <Text style={[styles.rateBtnText, { color: colors.success }]}>
                Biliyorum
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleStep(1)}
              style={[
                styles.iconNavBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              accessibilityLabel="Sonraki kart"
            >
              <ChevronRight size={20} color={colors.textSecondary} />
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  controlsCard: {
    gap: 10,
    padding: 12,
  },
  dirToggle: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  dirPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
  },
  dirLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  filterRow: {
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  flashcard: {
    borderRadius: 18,
    padding: 18,
    minHeight: 245,
    justifyContent: 'space-between',
    gap: 14,
  },
  cardTopMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  metaBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  frontBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 14,
  },
  mainWord: {
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.6,
  },
  tapHint: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  backBody: {
    flex: 1,
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  answerWord: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  synRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  synChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  synChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  exampleBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  exampleText: {
    fontSize: 15,
    lineHeight: 22.5,
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconNavBtn: {
    width: 44,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1.25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  rateBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  emptyCard: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
  },
});
