import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  clearActivePuzzle,
  getActivePuzzle,
  getAllWords,
  getUserStats,
  getWeakestWords,
  getWordsByLevel,
  recordDailyActivity,
  saveActivePuzzle,
  updateWordMastery,
} from '../database/db';
import { seedDatabase } from '../database/seed';
import { generateCrossword } from '../engine/crosswordGenerator';
import { selectWordsForPuzzle } from '../engine/srsSelector';
import {
  ActivePuzzleRecord,
  CrosswordPuzzle,
  PuzzleMode,
  PuzzleUserState,
  UserStats,
  VocabLevel,
  WordRecord,
} from '../types';

interface AppDataContextValue {
  isReady: boolean;
  words: WordRecord[];
  weakestWords: WordRecord[];
  activePuzzle: ActivePuzzleRecord | null;
  stats: UserStats;
  selectedLevel: VocabLevel;
  setSelectedLevel: (level: VocabLevel) => void;
  selectedMode: PuzzleMode;
  setSelectedMode: (mode: PuzzleMode) => void;
  refreshData: () => Promise<void>;
  startNewPuzzle: (
    level: VocabLevel,
    mode?: PuzzleMode
  ) => Promise<ActivePuzzleRecord>;
  persistPuzzleState: (
    puzzle: CrosswordPuzzle,
    userState: PuzzleUserState
  ) => Promise<void>;
  recordWordCompletion: (
    wordId: string,
    hintsUsed: number,
    wasRevealed: boolean
  ) => Promise<void>;
  markPuzzleFinished: () => Promise<void>;
}

const EMPTY_STATS: UserStats = {
  id: 1,
  streak_days: 0,
  last_active_date: null,
  total_puzzles_solved: 0,
};

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [words, setWords] = useState<WordRecord[]>([]);
  const [weakestWords, setWeakestWords] = useState<WordRecord[]>([]);
  const [activePuzzle, setActivePuzzle] = useState<ActivePuzzleRecord | null>(
    null
  );
  const [stats, setStats] = useState<UserStats>(EMPTY_STATS);
  const [selectedLevel, setSelectedLevel] = useState<VocabLevel>('basic');
  const [selectedMode, setSelectedMode] = useState<PuzzleMode>('tr_to_en');

  const refreshData = useCallback(async () => {
    const [allWords, weak3, currentPuzzle, currentStats] = await Promise.all([
      getAllWords(),
      getWeakestWords(3),
      getActivePuzzle(),
      getUserStats(),
    ]);
    setWords(allWords);
    setWeakestWords(weak3);
    setActivePuzzle(currentPuzzle);
    setStats(currentStats);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await seedDatabase();
        await refreshData();
      } finally {
        if (mounted) {
          setIsReady(true);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshData]);

  const startNewPuzzle = useCallback(
    async (
      level: VocabLevel,
      modeOverride?: PuzzleMode
    ): Promise<ActivePuzzleRecord> => {
      const mode = modeOverride ?? selectedMode;
      const levelWords = await getWordsByLevel(level);
      const selected = selectWordsForPuzzle(levelWords, { level, count: 10 });
      const puzzle = generateCrossword(selected, level, {
        mode,
        gridSize: 12,
        minWords: 7,
        maxWords: 10,
        fallbackPool: levelWords,
      });

      const initialUserState: PuzzleUserState = {
        letters: {},
        hintedCells: {},
        revealedWordIds: [],
        solvedWordIds: [],
        hintsUsedByWord: {},
      };

      await saveActivePuzzle(puzzle, initialUserState);
      const record: ActivePuzzleRecord = {
        id: 1,
        level,
        mode,
        puzzle,
        userState: initialUserState,
        updated_at: Date.now(),
      };
      setActivePuzzle(record);
      setSelectedLevel(level);
      setSelectedMode(mode);
      return record;
    },
    [selectedMode]
  );

  const persistPuzzleState = useCallback(
    async (puzzle: CrosswordPuzzle, userState: PuzzleUserState) => {
      await saveActivePuzzle(puzzle, userState);
      setActivePuzzle({
        id: 1,
        level: puzzle.level,
        mode: puzzle.mode,
        puzzle,
        userState,
        updated_at: Date.now(),
      });
    },
    []
  );

  const recordWordCompletion = useCallback(
    async (wordId: string, hintsUsed: number, wasRevealed: boolean) => {
      await updateWordMastery(wordId, hintsUsed, wasRevealed);
      await recordDailyActivity(false);
      const [allWords, weak3, currentStats] = await Promise.all([
        getAllWords(),
        getWeakestWords(3),
        getUserStats(),
      ]);
      setWords(allWords);
      setWeakestWords(weak3);
      setStats(currentStats);
    },
    []
  );

  const markPuzzleFinished = useCallback(async () => {
    const nextStats = await recordDailyActivity(true);
    await clearActivePuzzle();
    setStats(nextStats);
    setActivePuzzle(null);
  }, []);

  const value = useMemo<AppDataContextValue>(
    () => ({
      isReady,
      words,
      weakestWords,
      activePuzzle,
      stats,
      selectedLevel,
      setSelectedLevel,
      selectedMode,
      setSelectedMode,
      refreshData,
      startNewPuzzle,
      persistPuzzleState,
      recordWordCompletion,
      markPuzzleFinished,
    }),
    [
      isReady,
      words,
      weakestWords,
      activePuzzle,
      stats,
      selectedLevel,
      selectedMode,
      refreshData,
      startNewPuzzle,
      persistPuzzleState,
      recordWordCompletion,
      markPuzzleFinished,
    ]
  );

  return (
    <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
  );
}

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used within an AppDataProvider');
  }
  return ctx;
}
