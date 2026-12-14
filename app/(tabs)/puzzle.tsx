import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CheckCircle2,
  Eye,
  Lightbulb,
  List,
  RefreshCw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react-native';
import { ClueBar } from '../../src/components/crossword/ClueBar';
import { CustomKeyboard } from '../../src/components/crossword/CustomKeyboard';
import { GridBoard } from '../../src/components/crossword/GridBoard';
import { Card } from '../../src/components/ui/Card';
import { LevelSelector } from '../../src/components/ui/LevelSelector';
import { ModeSelector } from '../../src/components/ui/ModeSelector';
import { ProgressBar } from '../../src/components/ui/ProgressBar';
import { useAppData } from '../../src/context/AppDataContext';
import { useTheme } from '../../src/theme/ThemeContext';
import {
  CrosswordPuzzle,
  Direction,
  LEVEL_LABELS,
  PUZZLE_MODE_LABELS,
  PlacedWord,
  PuzzleUserState,
} from '../../src/types';

function getWordCoords(
  word: PlacedWord
): { row: number; col: number; key: string }[] {
  const dr = word.direction === 'down' ? 1 : 0;
  const dc = word.direction === 'across' ? 1 : 0;
  return Array.from({ length: word.length }, (_, i) => {
    const row = word.row + dr * i;
    const col = word.col + dc * i;
    return { row, col, key: `${row},${col}` };
  });
}

export default function PuzzleScreen() {
  const { colors } = useTheme();
  const {
    activePuzzle,
    selectedLevel,
    setSelectedLevel,
    selectedMode,
    setSelectedMode,
    startNewPuzzle,
    persistPuzzleState,
    recordWordCompletion,
    markPuzzleFinished,
  } = useAppData();

  const puzzle: CrosswordPuzzle | null = activePuzzle?.puzzle ?? null;

  // Local optimistic state for 0ms zero-latency typing
  const [localUserState, setLocalUserState] = useState<PuzzleUserState | null>(
    activePuzzle?.userState ?? null
  );
  const localStateRef = useRef<PuzzleUserState | null>(localUserState);
  const puzzleIdentityRef = useRef<string | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [selectedCell, setSelectedCell] = useState<{
    row: number;
    col: number;
  } | null>(null);
  const [activeDirection, setActiveDirection] = useState<Direction>('across');
  const [clueModalVisible, setClueModalVisible] = useState(false);
  const [solvedBanner, setSolvedBanner] = useState<string | null>(null);
  const [completedSummary, setCompletedSummary] = useState<{
    wordCount: number;
    levelLabel: string;
  } | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Sync local state ONLY when a brand-new puzzle loads (never clobber in-flight typing)
  const puzzleSignature = useMemo(() => {
    if (!puzzle) return null;
    return `${puzzle.level}:${puzzle.mode}:${puzzle.words.map((w) => w.id).join(',')}`;
  }, [puzzle]);

  useEffect(() => {
    if (puzzleSignature !== puzzleIdentityRef.current) {
      puzzleIdentityRef.current = puzzleSignature;
      const incoming = activePuzzle?.userState ?? null;
      localStateRef.current = incoming;
      setLocalUserState(incoming);
      setSelectedCell(null);
    }
  }, [puzzleSignature, activePuzzle]);

  // Clear pending timers on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const schedulePersist = useCallback(
    (p: CrosswordPuzzle, nextState: PuzzleUserState) => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = setTimeout(() => {
        void persistPuzzleState(p, nextState);
      }, 350);
    },
    [persistPuzzleState]
  );

  const showSolvedToast = useCallback((message: string) => {
    setSolvedBanner(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setSolvedBanner(null);
    }, 2400);
  }, []);

  const userState = localUserState;

  // Initialize cursor on first unsolved word whenever puzzle loads
  useEffect(() => {
    if (!puzzle || !userState) {
      setSelectedCell(null);
      return;
    }

    const cellValid =
      selectedCell !== null &&
      selectedCell.row < puzzle.size &&
      selectedCell.col < puzzle.size &&
      puzzle.grid[selectedCell.row][selectedCell.col].letter !== null;

    if (!cellValid && puzzle.words.length > 0) {
      const solvedSet = new Set(userState.solvedWordIds);
      const firstUnsolved =
        puzzle.words.find((w) => !solvedSet.has(w.id)) ?? puzzle.words[0];
      setSelectedCell({ row: firstUnsolved.row, col: firstUnsolved.col });
      setActiveDirection(firstUnsolved.direction);
    }
  }, [puzzle, userState, selectedCell]);

  const activeWord = useMemo<PlacedWord | null>(() => {
    if (!puzzle || !selectedCell) return null;
    const cell = puzzle.grid[selectedCell.row]?.[selectedCell.col];
    if (!cell || cell.letter === null) return null;

    const preferredId =
      activeDirection === 'across' ? cell.acrossWordId : cell.downWordId;
    const fallbackId =
      activeDirection === 'across' ? cell.downWordId : cell.acrossWordId;
    const targetId = preferredId ?? fallbackId;
    if (!targetId) return null;

    return puzzle.words.find((w) => w.id === targetId) ?? null;
  }, [puzzle, selectedCell, activeDirection]);

  const isCellLocked = useCallback(
    (
      row: number,
      col: number,
      state: PuzzleUserState,
      p: CrosswordPuzzle
    ): boolean => {
      const cell = p.grid[row]?.[col];
      if (!cell) return true;
      const solvedSet = new Set(state.solvedWordIds);
      return (
        (cell.acrossWordId !== null && solvedSet.has(cell.acrossWordId)) ||
        (cell.downWordId !== null && solvedSet.has(cell.downWordId))
      );
    },
    []
  );

  const handleSelectCell = useCallback(
    (row: number, col: number) => {
      if (!puzzle) return;
      const cell = puzzle.grid[row]?.[col];
      if (!cell || cell.letter === null) return;

      const isSameCell =
        selectedCell?.row === row && selectedCell?.col === col;

      if (isSameCell && cell.acrossWordId && cell.downWordId) {
        setActiveDirection((prev) => (prev === 'across' ? 'down' : 'across'));
        return;
      }

      setSelectedCell({ row, col });
      if (activeDirection === 'across' && !cell.acrossWordId && cell.downWordId) {
        setActiveDirection('down');
      } else if (
        activeDirection === 'down' &&
        !cell.downWordId &&
        cell.acrossWordId
      ) {
        setActiveDirection('across');
      }
    },
    [puzzle, selectedCell, activeDirection]
  );

  const focusWord = useCallback(
    (word: PlacedWord, state: PuzzleUserState, p: CrosswordPuzzle) => {
      const coords = getWordCoords(word);
      const firstEditable =
        coords.find(
          (pt) => !isCellLocked(pt.row, pt.col, state, p) && !state.letters[pt.key]
        ) ??
        coords.find((pt) => !isCellLocked(pt.row, pt.col, state, p)) ??
        coords[0];

      setActiveDirection(word.direction);
      setSelectedCell({ row: firstEditable.row, col: firstEditable.col });
    },
    [isCellLocked]
  );

  const handleCycleClue = useCallback(
    (delta: 1 | -1) => {
      const state = localStateRef.current;
      if (!puzzle || !state || puzzle.words.length === 0) return;
      const currentIdx = activeWord
        ? puzzle.words.findIndex((w) => w.id === activeWord.id)
        : 0;
      const nextIdx =
        (currentIdx + delta + puzzle.words.length) % puzzle.words.length;
      focusWord(puzzle.words[nextIdx], state, puzzle);
    },
    [puzzle, activeWord, focusWord]
  );

  /**
   * Synchronous optimistic update for instant typing, with background SQLite persistence.
   */
  const commitStateUpdate = useCallback(
    (
      p: CrosswordPuzzle,
      draftState: PuzzleUserState,
      currentWord: PlacedWord | null,
      advanceCursorFrom?: { row: number; col: number }
    ) => {
      const solvedSet = new Set(draftState.solvedWordIds);
      const newlySolved: PlacedWord[] = [];

      for (const pw of p.words) {
        if (solvedSet.has(pw.id)) continue;
        const coords = getWordCoords(pw);
        const matches = coords.every(
          (pt, idx) => draftState.letters[pt.key] === pw.word[idx]
        );
        if (matches) {
          solvedSet.add(pw.id);
          newlySolved.push(pw);
        }
      }

      const nextState: PuzzleUserState = {
        ...draftState,
        solvedWordIds: Array.from(solvedSet),
      };

      // 1. Update UI immediately (0ms)
      localStateRef.current = nextState;
      setLocalUserState(nextState);

      // 2. Advance cursor immediately
      if (currentWord && solvedSet.has(currentWord.id)) {
        const nextUnsolved = p.words.find((w) => !solvedSet.has(w.id));
        if (nextUnsolved) {
          focusWord(nextUnsolved, nextState, p);
        }
      } else if (currentWord && advanceCursorFrom) {
        const coords = getWordCoords(currentWord);
        const curIdx = coords.findIndex(
          (pt) =>
            pt.row === advanceCursorFrom.row && pt.col === advanceCursorFrom.col
        );
        let nextTarget = coords
          .slice(curIdx + 1)
          .find(
            (pt) =>
              !isCellLocked(pt.row, pt.col, nextState, p) &&
              !nextState.letters[pt.key]
          );
        if (!nextTarget) {
          nextTarget = coords
            .slice(curIdx + 1)
            .find((pt) => !isCellLocked(pt.row, pt.col, nextState, p));
        }
        if (!nextTarget) {
          nextTarget = coords.find(
            (pt) =>
              !isCellLocked(pt.row, pt.col, nextState, p) &&
              !nextState.letters[pt.key]
          );
        }
        if (nextTarget) {
          setSelectedCell({ row: nextTarget.row, col: nextTarget.col });
        }
      }

      // 3. Celebratory feedback & background SQLite scoring
      if (newlySolved.length > 0) {
        const firstSolved = newlySolved[0];
        const hintsUsed = nextState.hintsUsedByWord[firstSolved.id] ?? 0;
        const wasRevealed = nextState.revealedWordIds.includes(firstSolved.id);
        const scoreTag = wasRevealed
          ? 'Puan: 15'
          : hintsUsed === 0
            ? '+25 Ustalık'
            : `${-hintsUsed * 10} İpucu`;
        showSolvedToast(
          `${firstSolved.englishWord} · ${firstSolved.meaning_tr} (${scoreTag})`
        );

        for (const pw of newlySolved) {
          const revealed = nextState.revealedWordIds.includes(pw.id);
          const hints = nextState.hintsUsedByWord[pw.id] ?? 0;
          void recordWordCompletion(pw.id, hints, revealed);
        }
      }

      // 4. Finish puzzle or schedule debounced save
      if (nextState.solvedWordIds.length === p.words.length) {
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        setCompletedSummary({
          wordCount: p.words.length,
          levelLabel: LEVEL_LABELS[p.level],
        });
        void markPuzzleFinished();
        return;
      }

      schedulePersist(p, nextState);
    },
    [
      focusWord,
      isCellLocked,
      markPuzzleFinished,
      recordWordCompletion,
      schedulePersist,
      showSolvedToast,
    ]
  );

  const handleKeyPress = useCallback(
    (letter: string) => {
      const state = localStateRef.current;
      if (!puzzle || !state || !selectedCell || !activeWord) return;

      let targetCell = selectedCell;
      if (isCellLocked(targetCell.row, targetCell.col, state, puzzle)) {
        const coords = getWordCoords(activeWord);
        const firstUnlocked = coords.find(
          (pt) => !isCellLocked(pt.row, pt.col, state, puzzle)
        );
        if (!firstUnlocked) return;
        targetCell = { row: firstUnlocked.row, col: firstUnlocked.col };
      }

      const key = `${targetCell.row},${targetCell.col}`;
      const normalizedLetter =
        puzzle.mode === 'en_to_tr'
          ? letter.toLocaleUpperCase('tr-TR')
          : letter.toUpperCase();

      const nextState: PuzzleUserState = {
        ...state,
        letters: {
          ...state.letters,
          [key]: normalizedLetter,
        },
      };

      commitStateUpdate(puzzle, nextState, activeWord, targetCell);
    },
    [puzzle, selectedCell, activeWord, isCellLocked, commitStateUpdate]
  );

  const handleBackspace = useCallback(() => {
    const state = localStateRef.current;
    if (!puzzle || !state || !selectedCell || !activeWord) return;

    const key = `${selectedCell.row},${selectedCell.col}`;
    const currentLocked = isCellLocked(
      selectedCell.row,
      selectedCell.col,
      state,
      puzzle
    );

    if (!currentLocked && state.letters[key]) {
      const nextLetters = { ...state.letters };
      delete nextLetters[key];
      const nextState = { ...state, letters: nextLetters };
      localStateRef.current = nextState;
      setLocalUserState(nextState);
      schedulePersist(puzzle, nextState);
      return;
    }

    const coords = getWordCoords(activeWord);
    const curIdx = coords.findIndex(
      (pt) => pt.row === selectedCell.row && pt.col === selectedCell.col
    );
    for (let i = curIdx - 1; i >= 0; i--) {
      const prev = coords[i];
      if (!isCellLocked(prev.row, prev.col, state, puzzle)) {
        const nextLetters = { ...state.letters };
        delete nextLetters[prev.key];
        const nextState = { ...state, letters: nextLetters };
        localStateRef.current = nextState;
        setLocalUserState(nextState);
        setSelectedCell({ row: prev.row, col: prev.col });
        schedulePersist(puzzle, nextState);
        return;
      }
    }
  }, [puzzle, selectedCell, activeWord, isCellLocked, schedulePersist]);

  const handleHintLetter = useCallback(() => {
    const state = localStateRef.current;
    if (!puzzle || !state || !activeWord) return;

    const coords = getWordCoords(activeWord);
    let target = selectedCell
      ? coords.find(
          (pt, idx) =>
            pt.row === selectedCell.row &&
            pt.col === selectedCell.col &&
            state.letters[pt.key] !== activeWord.word[idx]
        )
      : undefined;

    if (!target) {
      target = coords.find(
        (pt, idx) => state.letters[pt.key] !== activeWord.word[idx]
      );
    }

    if (!target) return;

    const targetIndex = coords.findIndex((pt) => pt.key === target!.key);
    const correctChar = activeWord.word[targetIndex];
    const prevHints = state.hintsUsedByWord[activeWord.id] ?? 0;

    const nextState: PuzzleUserState = {
      ...state,
      letters: {
        ...state.letters,
        [target.key]: correctChar,
      },
      hintedCells: {
        ...state.hintedCells,
        [target.key]: true,
      },
      hintsUsedByWord: {
        ...state.hintsUsedByWord,
        [activeWord.id]: prevHints + 1,
      },
    };

    commitStateUpdate(puzzle, nextState, activeWord, target);
  }, [puzzle, activeWord, selectedCell, commitStateUpdate]);

  const handleRevealActiveWord = useCallback(
    (wordToReveal: PlacedWord) => {
      const state = localStateRef.current;
      if (!puzzle || !state) return;
      const coords = getWordCoords(wordToReveal);
      const nextLetters = { ...state.letters };
      const nextHinted = { ...state.hintedCells };

      coords.forEach((pt, idx) => {
        nextLetters[pt.key] = wordToReveal.word[idx];
        nextHinted[pt.key] = true;
      });

      const revealedSet = new Set(state.revealedWordIds);
      revealedSet.add(wordToReveal.id);

      const nextState: PuzzleUserState = {
        ...state,
        letters: nextLetters,
        hintedCells: nextHinted,
        revealedWordIds: Array.from(revealedSet),
      };

      setClueModalVisible(false);
      commitStateUpdate(puzzle, nextState, wordToReveal);
    },
    [puzzle, commitStateUpdate]
  );

  const handleStartNewFromScreen = async () => {
    if (isCreating) return;
    setIsCreating(true);
    try {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      setCompletedSummary(null);
      setSolvedBanner(null);
      await startNewPuzzle(selectedLevel, selectedMode);
      setSelectedCell(null);
    } finally {
      setIsCreating(false);
    }
  };

  if (!puzzle || !userState) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={['top']}
      >
        <View style={styles.emptyContainer}>
          <Card style={styles.emptyCard}>
            {completedSummary ? (
              <>
                <View
                  style={[
                    styles.trophyCircle,
                    { backgroundColor: colors.successBg },
                  ]}
                >
                  <Trophy size={34} color={colors.success} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  Tebrikler! Bulmaca Tamamlandı
                </Text>
                <Text
                  style={[styles.emptySubtitle, { color: colors.textSecondary }]}
                >
                  {completedSummary.levelLabel} seviyesinde{' '}
                  {completedSummary.wordCount} akademik kelimeyi başarıyla
                  çözdün ve ustalık puanların güncellendi.
                </Text>
              </>
            ) : (
              <>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  Yeni Çengel Bulmaca
                </Text>
                <Text
                  style={[styles.emptySubtitle, { color: colors.textSecondary }]}
                >
                  Seviyeni ve çeviri yönünü seç, 40/40/20 tekrar motoru sana özel
                  bulmacayı hemen oluştursun.
                </Text>
              </>
            )}

            <LevelSelector value={selectedLevel} onChange={setSelectedLevel} />

            <ModeSelector value={selectedMode} onChange={setSelectedMode} />

            <Pressable
              onPress={handleStartNewFromScreen}
              disabled={isCreating}
              style={[styles.startButton, { backgroundColor: colors.primary }]}
            >
              <RefreshCw size={18} color={colors.primaryText} />
              <Text
                style={[styles.startButtonText, { color: colors.primaryText }]}
              >
                {isCreating ? 'Oluşturuluyor...' : 'Yeni Bulmaca Oluştur'}
              </Text>
            </Pressable>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  const solvedCount = userState.solvedWordIds.length;
  const totalWords = puzzle.words.length;
  const totalHintsUsed = Object.values(userState.hintsUsedByWord).reduce(
    (sum, n) => sum + n,
    0
  );
  const acrossWords = puzzle.words.filter((w) => w.direction === 'across');
  const downWords = puzzle.words.filter((w) => w.direction === 'down');
  const solvedSet = new Set(userState.solvedWordIds);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      {/* Top Bar: Level/Mode badge, progress bar, Listeyi Gör */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <View
          style={[
            styles.levelBadge,
            { backgroundColor: colors.activeRowHighlight },
          ]}
        >
          <Text style={[styles.levelBadgeText, { color: colors.accent }]}>
            {LEVEL_LABELS[puzzle.level]} · {PUZZLE_MODE_LABELS[puzzle.mode]}
          </Text>
        </View>

        <View style={styles.progressColumn}>
          <Text style={[styles.progressText, { color: colors.text }]}>
            {solvedCount}/{totalWords} Kelime
          </Text>
          <ProgressBar
            progress={totalWords > 0 ? solvedCount / totalWords : 0}
            color={colors.success}
            height={6}
          />
        </View>

        <Pressable
          onPress={() => setClueModalVisible(true)}
          style={[
            styles.listButton,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <List size={16} color={colors.primary} />
          <Text style={[styles.listButtonText, { color: colors.primary }]}>
            Liste
          </Text>
        </Pressable>
      </View>

      {/* Compact HUD Strip: Remaining, Hints, Quick New Puzzle */}
      <View
        style={[
          styles.hudStrip,
          { backgroundColor: colors.background, borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.hudStats}>
          <View
            style={[
              styles.hudPill,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Sparkles size={13} color={colors.accent} />
            <Text style={[styles.hudPillText, { color: colors.textSecondary }]}>
              Kalan: <Text style={{ color: colors.text, fontWeight: '700' }}>{totalWords - solvedCount}</Text>
            </Text>
          </View>

          <View
            style={[
              styles.hudPill,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Lightbulb size={13} color={colors.warning} />
            <Text style={[styles.hudPillText, { color: colors.textSecondary }]}>
              İpucu: <Text style={{ color: colors.text, fontWeight: '700' }}>{totalHintsUsed}</Text>
            </Text>
          </View>
        </View>

        <Pressable
          onPress={handleStartNewFromScreen}
          disabled={isCreating}
          style={[
            styles.newMiniBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <RefreshCw size={13} color={colors.primary} />
          <Text style={[styles.newMiniText, { color: colors.primary }]}>
            Yeni
          </Text>
        </Pressable>
      </View>

      {/* Middle: Auto-cropped Modern Tile Crossword Grid */}
      <GridBoard
        puzzle={puzzle}
        userState={userState}
        selectedCell={selectedCell}
        activeDirection={activeWord?.direction ?? activeDirection}
        activeWordId={activeWord?.id ?? null}
        onSelectCell={handleSelectCell}
      />

      {/* Rewarding Inline Toast when a word is solved */}
      {solvedBanner && (
        <View
          style={[
            styles.solvedToast,
            { backgroundColor: colors.successBg, borderColor: colors.success },
          ]}
        >
          <CheckCircle2 size={16} color={colors.success} />
          <Text
            style={[styles.solvedToastText, { color: colors.success }]}
            numberOfLines={1}
          >
            {solvedBanner}
          </Text>
        </View>
      )}

      {/* Sticky Clue Bar above Custom Keyboard */}
      <ClueBar
        word={activeWord}
        onPrev={() => handleCycleClue(-1)}
        onNext={() => handleCycleClue(1)}
        onPressClue={() => setClueModalVisible(true)}
      />

      {/* Fixed Zero-Latency Custom Keyboard (EN 26-key or TR 29-key) */}
      <CustomKeyboard
        language={puzzle.mode === 'en_to_tr' ? 'tr' : 'en'}
        onKeyPress={handleKeyPress}
        onBackspace={handleBackspace}
        onHintLetter={handleHintLetter}
      />

      {/* All Clues Modal */}
      <Modal
        visible={clueModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setClueModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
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
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Tüm İpuçları ({solvedCount}/{totalWords})
              </Text>
              <Pressable
                onPress={() => setClueModalVisible(false)}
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
              {activeWord && !solvedSet.has(activeWord.id) && (
                <Pressable
                  onPress={() => handleRevealActiveWord(activeWord)}
                  style={[
                    styles.revealWordBtn,
                    {
                      backgroundColor: colors.errorBg,
                      borderColor: colors.error,
                    },
                  ]}
                >
                  <Eye size={16} color={colors.error} />
                  <Text
                    style={[styles.revealWordText, { color: colors.error }]}
                  >
                    Aktif Kelimeyi Göster ({activeWord.number}{' '}
                    {activeWord.direction === 'across' ? 'Yatay' : 'Dikey'}) ·
                    Puan 15&apos;e düşer
                  </Text>
                </Pressable>
              )}

              <Text style={[styles.clueGroupTitle, { color: colors.primary }]}>
                Yatay (Across)
              </Text>
              {acrossWords.map((w) => {
                const isSolved = solvedSet.has(w.id);
                const isCurrent = activeWord?.id === w.id;
                return (
                  <Pressable
                    key={w.id}
                    onPress={() => {
                      focusWord(w, userState, puzzle);
                      setClueModalVisible(false);
                    }}
                    style={[
                      styles.clueItem,
                      {
                        backgroundColor: isCurrent
                          ? colors.activeRowHighlight
                          : colors.background,
                        borderColor: isCurrent ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <View style={styles.clueItemHeader}>
                      <Text
                        style={[styles.clueItemNum, { color: colors.primary }]}
                      >
                        {w.number}. ({w.length} harf)
                      </Text>
                      {isSolved && (
                        <CheckCircle2 size={16} color={colors.success} />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.clueItemText,
                        {
                          color: isSolved ? colors.textSecondary : colors.text,
                          textDecorationLine: isSolved ? 'line-through' : 'none',
                        },
                      ]}
                    >
                      {w.clue}
                    </Text>
                  </Pressable>
                );
              })}

              <Text style={[styles.clueGroupTitle, { color: colors.primary }]}>
                Dikey (Down)
              </Text>
              {downWords.map((w) => {
                const isSolved = solvedSet.has(w.id);
                const isCurrent = activeWord?.id === w.id;
                return (
                  <Pressable
                    key={w.id}
                    onPress={() => {
                      focusWord(w, userState, puzzle);
                      setClueModalVisible(false);
                    }}
                    style={[
                      styles.clueItem,
                      {
                        backgroundColor: isCurrent
                          ? colors.activeRowHighlight
                          : colors.background,
                        borderColor: isCurrent ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <View style={styles.clueItemHeader}>
                      <Text
                        style={[styles.clueItemNum, { color: colors.primary }]}
                      >
                        {w.number}. ({w.length} harf)
                      </Text>
                      {isSolved && (
                        <CheckCircle2 size={16} color={colors.success} />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.clueItemText,
                        {
                          color: isSolved ? colors.textSecondary : colors.text,
                          textDecorationLine: isSolved ? 'line-through' : 'none',
                        },
                      ]}
                    >
                      {w.clue}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  levelBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  levelBadgeText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  progressColumn: {
    flex: 1,
    gap: 4,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '700',
  },
  listButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
  },
  listButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  hudStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  hudStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hudPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  hudPillText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  newMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  newMiniText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  solvedToast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 12,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  solvedToastText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  emptyCard: {
    gap: 14,
    alignItems: 'stretch',
  },
  trophyCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 15,
    lineHeight: 22.5,
    textAlign: 'center',
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  startButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '82%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
  },
  modalBody: {
    padding: 16,
    gap: 10,
    paddingBottom: 32,
  },
  revealWordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 6,
  },
  revealWordText: {
    fontSize: 13,
    fontWeight: '700',
  },
  clueGroupTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 6,
  },
  clueItem: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  clueItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clueItemNum: {
    fontSize: 13,
    fontWeight: '700',
  },
  clueItemText: {
    fontSize: 15,
    lineHeight: 22.5,
  },
});
