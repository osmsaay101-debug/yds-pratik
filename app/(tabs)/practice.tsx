import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowRight,
  CheckCircle2,
  Languages,
  Link2,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react-native';
import { TranslationQuiz } from '../../src/components/practice/TranslationQuiz';
import { Card } from '../../src/components/ui/Card';
import { ProgressBar } from '../../src/components/ui/ProgressBar';
import { useAppData } from '../../src/context/AppDataContext';
import conjunctionsData from '../../src/data/conjunctions.json';
import { useTheme } from '../../src/theme/ThemeContext';
import {
  ConjunctionCategory,
  ConjunctionQuestion,
  WordRecord,
} from '../../src/types';

type PracticeTab = 'conjunctions' | 'translations' | 'synonyms';
type CategoryFilter = 'all' | ConjunctionCategory;

const CATEGORY_FILTERS: { key: CategoryFilter; label: string }[] = [
  { key: 'all', label: 'Tümü (80)' },
  { key: 'Zıtlık', label: 'Zıtlık' },
  { key: 'Sebep-Sonuç', label: 'Sebep-Sonuç' },
  { key: 'Koşul', label: 'Koşul' },
  { key: 'Ekleme', label: 'Ekleme' },
];

interface PreparedQuestion {
  id: string;
  category: ConjunctionQuestion['category'];
  sentence: string;
  options: string[];
  correctAnswer: string;
  explanation_tr: string;
}

interface SynonymPair {
  id: string;
  word: string;
  synonym: string;
  meaning_tr: string;
}

function shuffleArray<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildConjunctionQuiz(category: CategoryFilter): PreparedQuestion[] {
  const all = conjunctionsData as ConjunctionQuestion[];
  const pool =
    category === 'all' ? all : all.filter((q) => q.category === category);
  const picked = shuffleArray(pool).slice(0, 10);
  return picked.map((q) => {
    const correctAnswer = q.options[q.correct_index];
    return {
      id: q.id,
      category: q.category,
      sentence: q.sentence,
      options: shuffleArray([...q.options]),
      correctAnswer,
      explanation_tr: q.explanation_tr,
    };
  });
}

function buildSynonymRound(words: WordRecord[]): {
  pairs: SynonymPair[];
  rightOrder: SynonymPair[];
} {
  const eligible = words.filter((w) => w.synonyms.length > 0);
  const picked = shuffleArray(eligible).slice(0, 5);
  const pairs: SynonymPair[] = picked.map((w) => ({
    id: w.id,
    word: w.word,
    synonym: w.synonyms[0].toUpperCase(),
    meaning_tr: w.meaning_tr,
  }));
  return {
    pairs,
    rightOrder: shuffleArray(pairs),
  };
}

export default function PracticeScreen() {
  const { colors } = useTheme();
  const { words } = useAppData();

  const [activeTab, setActiveTab] = useState<PracticeTab>('conjunctions');

  // Module 1: Conjunctions & Prepositions Speed Quiz (80-question pool + category filter)
  const [catFilter, setCatFilter] = useState<CategoryFilter>('all');
  const [questions, setQuestions] = useState<PreparedQuestion[]>(() =>
    buildConjunctionQuiz('all')
  );
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Module 3: Synonym Sprint
  const [synRound, setSynRound] = useState(() => buildSynonymRound(words));
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPair, setWrongPair] = useState<{
    leftId: string;
    rightId: string;
  } | null>(null);
  const [sprintMistakes, setSprintMistakes] = useState(0);

  const currentQuestion = questions[qIndex];

  const handleCategoryChange = (nextCat: CategoryFilter) => {
    setCatFilter(nextCat);
    setQuestions(buildConjunctionQuiz(nextCat));
    setQIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setQuizFinished(false);
  };

  const handleSelectOption = (option: string) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(option);
    if (option === currentQuestion.correctAnswer) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 >= questions.length) {
      setQuizFinished(true);
      return;
    }
    setQIndex((i) => i + 1);
    setSelectedOption(null);
  };

  const handleRestartQuiz = () => {
    setQuestions(buildConjunctionQuiz(catFilter));
    setQIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setQuizFinished(false);
  };

  const startNewSynonymRound = useCallback(() => {
    setSynRound(buildSynonymRound(words));
    setSelectedLeftId(null);
    setMatchedIds([]);
    setWrongPair(null);
    setSprintMistakes(0);
  }, [words]);

  const handleSelectLeft = (id: string) => {
    if (matchedIds.includes(id)) return;
    setWrongPair(null);
    setSelectedLeftId((prev) => (prev === id ? null : id));
  };

  const handleSelectRight = (rightId: string) => {
    if (!selectedLeftId || matchedIds.includes(rightId)) return;
    if (selectedLeftId === rightId) {
      setMatchedIds((prev) => [...prev, rightId]);
      setSelectedLeftId(null);
      setWrongPair(null);
    } else {
      setSprintMistakes((m) => m + 1);
      setWrongPair({ leftId: selectedLeftId, rightId });
      setTimeout(() => {
        setWrongPair(null);
      }, 500);
    }
  };

  const sprintCompleted = useMemo(
    () =>
      synRound.pairs.length > 0 && matchedIds.length === synRound.pairs.length,
    [matchedIds.length, synRound.pairs.length]
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>YDS Pratik</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          80 bağlaç sorusu, 50 çeviri eleme sorusu ve eş anlamlı eşleştirme
        </Text>

        {/* 3-Module Switcher */}
        <View
          style={[
            styles.switcher,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => setActiveTab('conjunctions')}
            style={[
              styles.switchPill,
              activeTab === 'conjunctions' && {
                backgroundColor: colors.primary,
              },
            ]}
          >
            <Link2
              size={15}
              color={
                activeTab === 'conjunctions'
                  ? colors.primaryText
                  : colors.textSecondary
              }
            />
            <Text
              style={[
                styles.switchLabel,
                {
                  color:
                    activeTab === 'conjunctions'
                      ? colors.primaryText
                      : colors.textSecondary,
                },
              ]}
            >
              Bağlaç
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('translations')}
            style={[
              styles.switchPill,
              activeTab === 'translations' && {
                backgroundColor: colors.primary,
              },
            ]}
          >
            <Languages
              size={15}
              color={
                activeTab === 'translations'
                  ? colors.primaryText
                  : colors.textSecondary
              }
            />
            <Text
              style={[
                styles.switchLabel,
                {
                  color:
                    activeTab === 'translations'
                      ? colors.primaryText
                      : colors.textSecondary,
                },
              ]}
            >
              Çeviri
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('synonyms')}
            style={[
              styles.switchPill,
              activeTab === 'synonyms' && { backgroundColor: colors.primary },
            ]}
          >
            <Sparkles
              size={15}
              color={
                activeTab === 'synonyms'
                  ? colors.primaryText
                  : colors.textSecondary
              }
            />
            <Text
              style={[
                styles.switchLabel,
                {
                  color:
                    activeTab === 'synonyms'
                      ? colors.primaryText
                      : colors.textSecondary,
                },
              ]}
            >
              Eş Anlamlı
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'translations' ? (
          <TranslationQuiz />
        ) : activeTab === 'conjunctions' ? (
          <View style={styles.sectionGap}>
            {/* Category Filter Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catRow}
            >
              {CATEGORY_FILTERS.map((opt) => {
                const active = catFilter === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => handleCategoryChange(opt.key)}
                    style={[
                      styles.catPill,
                      {
                        backgroundColor: active
                          ? colors.accent
                          : colors.surface,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.catText,
                        { color: active ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {quizFinished ? (
              <Card style={styles.cardGap}>
                <Text style={[styles.resultTitle, { color: colors.text }]}>
                  Hız Testi Tamamlandı!
                </Text>
                <Text style={[styles.resultScore, { color: colors.primary }]}>
                  {correctCount} / {questions.length} Doğru
                </Text>
                <ProgressBar
                  progress={correctCount / questions.length}
                  color={colors.success}
                  height={10}
                />
                <Text
                  style={[styles.bodyText, { color: colors.textSecondary }]}
                >
                  {correctCount >= 8
                    ? 'Harika! YDS bağlaç ve edat refleksin çok güçlü.'
                    : 'İyi gidiyorsun! Yanlış yaptığın bağlaç kategorilerini seçip tekrar çözerek pekiştirebilirsin.'}
                </Text>
                <Pressable
                  onPress={handleRestartQuiz}
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: colors.primary },
                  ]}
                >
                  <RefreshCw size={18} color={colors.primaryText} />
                  <Text
                    style={[
                      styles.primaryBtnText,
                      { color: colors.primaryText },
                    ]}
                  >
                    Yeni 10 Soru Başlat
                  </Text>
                </Pressable>
              </Card>
            ) : currentQuestion ? (
              <Card style={styles.cardGap}>
                <View style={styles.quizMetaRow}>
                  <View
                    style={[
                      styles.categoryBadge,
                      { backgroundColor: colors.activeRowHighlight },
                    ]}
                  >
                    <Text
                      style={[styles.categoryText, { color: colors.accent }]}
                    >
                      {currentQuestion.category}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.counterText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Soru {qIndex + 1} / {questions.length}
                  </Text>
                </View>

                <ProgressBar
                  progress={(qIndex + 1) / questions.length}
                  color={colors.primary}
                  height={6}
                />

                <Text style={[styles.sentenceText, { color: colors.text }]}>
                  {currentQuestion.sentence}
                </Text>

                <View style={styles.optionsList}>
                  {currentQuestion.options.map((opt) => {
                    const isAnswered = selectedOption !== null;
                    const isSelected = selectedOption === opt;
                    const isCorrect = opt === currentQuestion.correctAnswer;

                    let bgColor = colors.background;
                    let borderColor = colors.border;
                    let textColor = colors.text;

                    if (isAnswered) {
                      if (isCorrect) {
                        bgColor = colors.successBg;
                        borderColor = colors.success;
                        textColor = colors.success;
                      } else if (isSelected && !isCorrect) {
                        bgColor = colors.errorBg;
                        borderColor = colors.error;
                        textColor = colors.error;
                      }
                    }

                    return (
                      <Pressable
                        key={opt}
                        onPress={() => handleSelectOption(opt)}
                        disabled={isAnswered}
                        style={[
                          styles.optionBtn,
                          { backgroundColor: bgColor, borderColor },
                        ]}
                      >
                        <Text style={[styles.optionText, { color: textColor }]}>
                          {opt}
                        </Text>
                        {isAnswered && isCorrect && (
                          <CheckCircle2 size={18} color={colors.success} />
                        )}
                        {isAnswered && isSelected && !isCorrect && (
                          <XCircle size={18} color={colors.error} />
                        )}
                      </Pressable>
                    );
                  })}
                </View>

                {selectedOption !== null && (
                  <>
                    <View
                      style={[
                        styles.explanationBox,
                        {
                          backgroundColor:
                            selectedOption === currentQuestion.correctAnswer
                              ? colors.successBg
                              : colors.warningBg,
                          borderColor:
                            selectedOption === currentQuestion.correctAnswer
                              ? colors.success
                              : colors.warning,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.explanationText,
                          {
                            color:
                              selectedOption === currentQuestion.correctAnswer
                                ? colors.success
                                : colors.warning,
                          },
                        ]}
                      >
                        {currentQuestion.explanation_tr}
                      </Text>
                    </View>

                    <Pressable
                      onPress={handleNextQuestion}
                      style={[
                        styles.primaryBtn,
                        { backgroundColor: colors.primary },
                      ]}
                    >
                      <Text
                        style={[
                          styles.primaryBtnText,
                          { color: colors.primaryText },
                        ]}
                      >
                        {qIndex + 1 >= questions.length
                          ? 'Sonucu Gör'
                          : 'Sonraki Soru'}
                      </Text>
                      <ArrowRight size={18} color={colors.primaryText} />
                    </Pressable>
                  </>
                )}
              </Card>
            ) : null}
          </View>
        ) : (
          /* Module 3: Synonym Sprint */
          <Card style={styles.cardGap}>
            <View style={styles.quizMetaRow}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Eş Anlamlı Eşleştirme
              </Text>
              <Text
                style={[styles.counterText, { color: colors.textSecondary }]}
              >
                {matchedIds.length} / {synRound.pairs.length} · Hata:{' '}
                {sprintMistakes}
              </Text>
            </View>

            <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
              Soldan bir akademik kelime seç, ardından sağ sütundaki eş
              anlamlısına dokun.
            </Text>

            <View style={styles.sprintColumns}>
              <View style={styles.sprintCol}>
                {synRound.pairs.map((item) => {
                  const isMatched = matchedIds.includes(item.id);
                  const isSelected = selectedLeftId === item.id;
                  const isWrong = wrongPair?.leftId === item.id;

                  let bgColor = colors.background;
                  let borderColor = colors.border;
                  let textColor = colors.text;

                  if (isMatched) {
                    bgColor = colors.successBg;
                    borderColor = colors.success;
                    textColor = colors.success;
                  } else if (isWrong) {
                    bgColor = colors.errorBg;
                    borderColor = colors.error;
                    textColor = colors.error;
                  } else if (isSelected) {
                    bgColor = colors.activeRowHighlight;
                    borderColor = colors.accent;
                    textColor = colors.accent;
                  }

                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => handleSelectLeft(item.id)}
                      disabled={isMatched}
                      style={[
                        styles.sprintChip,
                        { backgroundColor: bgColor, borderColor },
                      ]}
                    >
                      <Text
                        style={[styles.sprintWordText, { color: textColor }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {item.word}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.sprintCol}>
                {synRound.rightOrder.map((item) => {
                  const isMatched = matchedIds.includes(item.id);
                  const isWrong = wrongPair?.rightId === item.id;

                  let bgColor = colors.background;
                  let borderColor = colors.border;
                  let textColor = colors.text;

                  if (isMatched) {
                    bgColor = colors.successBg;
                    borderColor = colors.success;
                    textColor = colors.success;
                  } else if (isWrong) {
                    bgColor = colors.errorBg;
                    borderColor = colors.error;
                    textColor = colors.error;
                  }

                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => handleSelectRight(item.id)}
                      disabled={isMatched}
                      style={[
                        styles.sprintChip,
                        { backgroundColor: bgColor, borderColor },
                      ]}
                    >
                      <Text
                        style={[styles.sprintWordText, { color: textColor }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {item.synonym}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {sprintCompleted && (
              <View
                style={[
                  styles.explanationBox,
                  {
                    backgroundColor: colors.successBg,
                    borderColor: colors.success,
                  },
                ]}
              >
                <Text
                  style={[styles.explanationText, { color: colors.success }]}
                >
                  Tüm 5 eş anlamlı çifti başarıyla eşleştirdin!
                </Text>
              </View>
            )}

            <Pressable
              onPress={startNewSynonymRound}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <RefreshCw size={18} color={colors.primaryText} />
              <Text
                style={[styles.primaryBtnText, { color: colors.primaryText }]}
              >
                {sprintCompleted ? 'Yeni Tur Başlat' : 'Kelimeleri Yenile'}
              </Text>
            </Pressable>
          </Card>
        )}
      </ScrollView>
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
    paddingBottom: 8,
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    marginTop: -4,
  },
  switcher: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 4,
    marginTop: 4,
  },
  switchPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 9,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  sectionGap: {
    gap: 12,
  },
  catRow: {
    gap: 8,
  },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  catText: {
    fontSize: 13,
    fontWeight: '700',
  },
  cardGap: {
    gap: 14,
  },
  quizMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '700',
  },
  counterText: {
    fontSize: 13,
    fontWeight: '600',
  },
  sentenceText: {
    fontSize: 16,
    lineHeight: 25,
    fontWeight: '600',
  },
  optionsList: {
    gap: 10,
  },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1.25,
  },
  optionText: {
    fontSize: 15,
    fontWeight: '600',
  },
  explanationBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  explanationText: {
    fontSize: 15,
    lineHeight: 22.5,
    fontWeight: '500',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  resultTitle: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  resultScore: {
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 22.5,
  },
  sprintColumns: {
    flexDirection: 'row',
    gap: 10,
  },
  sprintCol: {
    flex: 1,
    gap: 10,
  },
  sprintChip: {
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sprintWordText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
