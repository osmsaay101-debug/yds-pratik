import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  XCircle,
} from 'lucide-react-native';
import translationsData from '../../data/translations.json';
import { useTheme } from '../../theme/ThemeContext';
import {
  PuzzleMode,
  TranslationQuestion,
  TranslationTopic,
} from '../../types';
import { Card } from '../ui/Card';
import { ProgressBar } from '../ui/ProgressBar';

type TopicFilter = 'all' | TranslationTopic;

const TOPIC_FILTERS: { key: TopicFilter; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'Bilim & Tıp', label: 'Bilim & Tıp' },
  { key: 'Çevre & İklim', label: 'Çevre & İklim' },
  { key: 'Tarih & Toplum', label: 'Tarih & Toplum' },
  { key: 'Teknoloji', label: 'Teknoloji' },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

interface PreparedTranslation {
  id: string;
  direction: PuzzleMode;
  topic: TranslationTopic;
  source: string;
  options: string[];
  correctAnswer: string;
  key_structure: string;
  explanation_tr: string;
}

function shuffleArray<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildTranslationRound(
  direction: PuzzleMode,
  topic: TopicFilter
): PreparedTranslation[] {
  const all = translationsData as TranslationQuestion[];
  const pool = all.filter(
    (q) =>
      q.direction === direction && (topic === 'all' || q.topic === topic)
  );
  const picked = shuffleArray(pool).slice(0, 10);
  return picked.map((q) => {
    const correctAnswer = q.options[q.correct_index];
    return {
      id: q.id,
      direction: q.direction,
      topic: q.topic,
      source: q.source,
      options: shuffleArray([...q.options]),
      correctAnswer,
      key_structure: q.key_structure,
      explanation_tr: q.explanation_tr,
    };
  });
}

export function TranslationQuiz() {
  const { colors } = useTheme();

  const [direction, setDirection] = useState<PuzzleMode>('en_to_tr');
  const [topic, setTopic] = useState<TopicFilter>('all');
  const [questions, setQuestions] = useState<PreparedTranslation[]>(() =>
    buildTranslationRound('en_to_tr', 'all')
  );
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const currentQ = questions[qIndex];

  const resetWith = (nextDir: PuzzleMode, nextTopic: TopicFilter) => {
    setDirection(nextDir);
    setTopic(nextTopic);
    setQuestions(buildTranslationRound(nextDir, nextTopic));
    setQIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setFinished(false);
  };

  const handleSelectOption = (option: string) => {
    if (selectedOption !== null || !currentQ) return;
    setSelectedOption(option);
    if (option === currentQ.correctAnswer) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNext = () => {
    if (qIndex + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setQIndex((i) => i + 1);
    setSelectedOption(null);
  };

  const isEnToTr = direction === 'en_to_tr';

  return (
    <View style={styles.container}>
      {/* Direction & Topic Controls */}
      <Card style={styles.controlsCard}>
        <View
          style={[
            styles.dirToggle,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => resetWith('en_to_tr', topic)}
            style={[
              styles.dirPill,
              isEnToTr && { backgroundColor: colors.accent },
            ]}
          >
            <ArrowLeftRight
              size={14}
              color={isEnToTr ? '#FFFFFF' : colors.textSecondary}
            />
            <Text
              style={[
                styles.dirLabel,
                { color: isEnToTr ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              İngilizce → Türkçe (25)
            </Text>
          </Pressable>

          <Pressable
            onPress={() => resetWith('tr_to_en', topic)}
            style={[
              styles.dirPill,
              !isEnToTr && { backgroundColor: colors.accent },
            ]}
          >
            <ArrowLeftRight
              size={14}
              color={!isEnToTr ? '#FFFFFF' : colors.textSecondary}
            />
            <Text
              style={[
                styles.dirLabel,
                { color: !isEnToTr ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              Türkçe → İngilizce (25)
            </Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.topicRow}
        >
          {TOPIC_FILTERS.map((opt) => {
            const active = topic === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => resetWith(direction, opt.key)}
                style={[
                  styles.topicPill,
                  {
                    backgroundColor: active ? colors.primary : colors.background,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.topicText,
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
        </ScrollView>
      </Card>

      {finished ? (
        <Card style={styles.cardGap}>
          <Text style={[styles.resultTitle, { color: colors.text }]}>
            Çeviri Eleme Testi Tamamlandı!
          </Text>
          <Text style={[styles.resultScore, { color: colors.primary }]}>
            {correctCount} / {questions.length} Doğru
          </Text>
          <ProgressBar
            progress={questions.length > 0 ? correctCount / questions.length : 0}
            color={colors.success}
            height={10}
          />
          <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
            {correctCount >= Math.ceil(questions.length * 0.8)
              ? 'Mükemmel! YDS çeviri sorularındaki zaman ve bağlaç tuzaklarını çok iyi eliyorsun.'
              : 'İyi çalışma! Özellikle bağlaç ve edilgen/etken kilit yapılarına dikkat ederek tekrar çözebilirsin.'}
          </Text>
          <Pressable
            onPress={() => resetWith(direction, topic)}
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          >
            <RefreshCw size={18} color={colors.primaryText} />
            <Text
              style={[styles.primaryBtnText, { color: colors.primaryText }]}
            >
              Yeni Çeviri Testi Başlat
            </Text>
          </Pressable>
        </Card>
      ) : currentQ ? (
        <Card style={styles.cardGap}>
          <View style={styles.metaRow}>
            <View
              style={[
                styles.topicBadge,
                { backgroundColor: colors.activeRowHighlight },
              ]}
            >
              <Text style={[styles.topicBadgeText, { color: colors.accent }]}>
                {currentQ.topic}
              </Text>
            </View>
            <Text style={[styles.counterText, { color: colors.textSecondary }]}>
              Soru {qIndex + 1} / {questions.length}
            </Text>
          </View>

          <ProgressBar
            progress={(qIndex + 1) / questions.length}
            color={colors.primary}
            height={6}
          />

          {/* Source Sentence Box */}
          <View
            style={[
              styles.sourceBox,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.sourceLabel, { color: colors.textSecondary }]}>
              {isEnToTr
                ? 'En yakın Türkçe çeviriyi seçin:'
                : 'En yakın İngilizce çeviriyi seçin:'}
            </Text>
            <Text style={[styles.sourceText, { color: colors.text }]}>
              {currentQ.source}
            </Text>
          </View>

          {/* 4 Options (A, B, C, D) */}
          <View style={styles.optionsList}>
            {currentQ.options.map((opt, idx) => {
              const isAnswered = selectedOption !== null;
              const isSelected = selectedOption === opt;
              const isCorrect = opt === currentQ.correctAnswer;

              let bgColor = colors.background;
              let borderColor = colors.border;
              let textColor = colors.text;
              let badgeBg = colors.surface;
              let badgeColor = colors.primary;

              if (isAnswered) {
                if (isCorrect) {
                  bgColor = colors.successBg;
                  borderColor = colors.success;
                  textColor = colors.success;
                  badgeBg = colors.success;
                  badgeColor = '#FFFFFF';
                } else if (isSelected && !isCorrect) {
                  bgColor = colors.errorBg;
                  borderColor = colors.error;
                  textColor = colors.error;
                  badgeBg = colors.error;
                  badgeColor = '#FFFFFF';
                }
              }

              return (
                <Pressable
                  key={`${currentQ.id}_${idx}`}
                  onPress={() => handleSelectOption(opt)}
                  disabled={isAnswered}
                  style={[
                    styles.optionCard,
                    { backgroundColor: bgColor, borderColor },
                  ]}
                >
                  <View
                    style={[
                      styles.letterBadge,
                      { backgroundColor: badgeBg, borderColor },
                    ]}
                  >
                    <Text
                      style={[styles.letterBadgeText, { color: badgeColor }]}
                    >
                      {OPTION_LETTERS[idx]}
                    </Text>
                  </View>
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

          {/* Key Structure + Elimination Explanation */}
          {selectedOption !== null && (
            <>
              <View
                style={[
                  styles.structureBox,
                  {
                    backgroundColor: colors.activeRowHighlight,
                    borderColor: colors.accent,
                  },
                ]}
              >
                <KeyRound size={15} color={colors.accent} />
                <Text style={[styles.structureText, { color: colors.accent }]}>
                  {currentQ.key_structure}
                </Text>
              </View>

              <View
                style={[
                  styles.explanationBox,
                  {
                    backgroundColor:
                      selectedOption === currentQ.correctAnswer
                        ? colors.successBg
                        : colors.warningBg,
                    borderColor:
                      selectedOption === currentQ.correctAnswer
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
                        selectedOption === currentQ.correctAnswer
                          ? colors.success
                          : colors.warning,
                    },
                  ]}
                >
                  {currentQ.explanation_tr}
                </Text>
              </View>

              <Pressable
                onPress={handleNext}
                style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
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
  topicRow: {
    gap: 6,
  },
  topicPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
  },
  topicText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  cardGap: {
    gap: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topicBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  topicBadgeText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  counterText: {
    fontSize: 13,
    fontWeight: '600',
  },
  sourceBox: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  sourceLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  sourceText: {
    fontSize: 15.5,
    lineHeight: 24,
    fontWeight: '600',
  },
  optionsList: {
    gap: 9,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.25,
    gap: 10,
  },
  letterBadge: {
    width: 26,
    height: 26,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  letterBadgeText: {
    fontSize: 13,
    fontWeight: '800',
  },
  optionText: {
    flex: 1,
    fontSize: 14.5,
    lineHeight: 21.5,
    fontWeight: '500',
  },
  structureBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  structureText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 19,
  },
  explanationBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  explanationText: {
    fontSize: 14.5,
    lineHeight: 22,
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
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
  },
  resultScore: {
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 22.5,
  },
});
