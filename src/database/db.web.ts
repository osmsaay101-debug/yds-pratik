import {
  ActivePuzzleRecord,
  CrosswordPuzzle,
  PuzzleUserState,
  UserStats,
  VocabLevel,
  WordRecord,
} from '../types';

const WORDS_KEY = 'yds_pratik_words_v1';
const PUZZLE_KEY = 'yds_pratik_active_puzzle_v1';
const STATS_KEY = 'yds_pratik_stats_v1';

// In-memory fallback if storage is unavailable (e.g. SSR or strict private mode)
const memoryFallback = new Map<string, string>();

function readStorage(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // ignore storage quota/privacy errors
  }
  return memoryFallback.get(key) ?? null;
}

function writeStorage(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
      return;
    }
  } catch {
    // ignore
  }
  memoryFallback.set(key, value);
}

function removeStorage(key: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
      return;
    }
  } catch {
    // ignore
  }
  memoryFallback.delete(key);
}

export function readStoredWordsSync(): WordRecord[] {
  const raw = readStorage(WORDS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WordRecord[]) : [];
  } catch {
    return [];
  }
}

export function writeStoredWordsSync(words: WordRecord[]): void {
  writeStorage(WORDS_KEY, JSON.stringify(words));
}

export async function getAllWords(): Promise<WordRecord[]> {
  return [...readStoredWordsSync()].sort((a, b) => a.word.localeCompare(b.word));
}

export async function getWordsByLevel(level: VocabLevel): Promise<WordRecord[]> {
  return readStoredWordsSync()
    .filter((w) => w.level === level)
    .sort((a, b) => a.word.localeCompare(b.word));
}

export async function getWeakestWords(limit = 3): Promise<WordRecord[]> {
  const sorted = [...readStoredWordsSync()].sort((a, b) => {
    const aWeak = a.seen_count > 0 && a.mastery_score < 60 ? 0 : 1;
    const bWeak = b.seen_count > 0 && b.mastery_score < 60 ? 0 : 1;
    if (aWeak !== bWeak) return aWeak - bWeak;
    if (a.mastery_score !== b.mastery_score) {
      return a.mastery_score - b.mastery_score;
    }
    return a.last_reviewed_at - b.last_reviewed_at;
  });
  return sorted.slice(0, limit);
}

export function calculateNextMastery(
  currentScore: number,
  hintsUsed: number,
  wasWordRevealedOrUnsolved: boolean
): number {
  if (wasWordRevealedOrUnsolved) {
    return 15;
  }
  if (hintsUsed <= 0) {
    return Math.min(100, currentScore + 25);
  }
  return Math.max(0, currentScore - hintsUsed * 10);
}

export async function updateWordMastery(
  wordId: string,
  hintsUsed: number,
  wasWordRevealedOrUnsolved: boolean
): Promise<number> {
  const words = readStoredWordsSync();
  const idx = words.findIndex((w) => w.id === wordId);
  if (idx === -1) return 0;

  const existing = words[idx];
  const nextScore = calculateNextMastery(
    existing.mastery_score ?? 0,
    hintsUsed,
    wasWordRevealedOrUnsolved
  );
  words[idx] = {
    ...existing,
    mastery_score: nextScore,
    seen_count: (existing.seen_count ?? 0) + 1,
    last_reviewed_at: Date.now(),
  };
  writeStoredWordsSync(words);
  return nextScore;
}

export async function getActivePuzzle(): Promise<ActivePuzzleRecord | null> {
  const raw = readStorage(PUZZLE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ActivePuzzleRecord;
  } catch {
    return null;
  }
}

export async function saveActivePuzzle(
  puzzle: CrosswordPuzzle,
  userState: PuzzleUserState
): Promise<void> {
  const record: ActivePuzzleRecord = {
    id: 1,
    level: puzzle.level,
    mode: puzzle.mode,
    puzzle,
    userState,
    updated_at: Date.now(),
  };
  writeStorage(PUZZLE_KEY, JSON.stringify(record));
}

export async function clearActivePuzzle(): Promise<void> {
  removeStorage(PUZZLE_KEY);
}

function getTodayDateString(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getYesterdayDateString(): string {
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const yyyy = yesterday.getFullYear();
  const mm = String(yesterday.getMonth() + 1).padStart(2, '0');
  const dd = String(yesterday.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export async function getUserStats(): Promise<UserStats> {
  const raw = readStorage(STATS_KEY);
  if (!raw) {
    return {
      id: 1,
      streak_days: 0,
      last_active_date: null,
      total_puzzles_solved: 0,
    };
  }
  try {
    return JSON.parse(raw) as UserStats;
  } catch {
    return {
      id: 1,
      streak_days: 0,
      last_active_date: null,
      total_puzzles_solved: 0,
    };
  }
}

export async function recordDailyActivity(
  incrementPuzzlesSolved = false
): Promise<UserStats> {
  const stats = await getUserStats();
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();

  let nextStreak = stats.streak_days;
  if (stats.last_active_date === today) {
    nextStreak = Math.max(1, stats.streak_days);
  } else if (stats.last_active_date === yesterday) {
    nextStreak = stats.streak_days + 1;
  } else {
    nextStreak = 1;
  }

  const nextStats: UserStats = {
    id: 1,
    streak_days: nextStreak,
    last_active_date: today,
    total_puzzles_solved: incrementPuzzlesSolved
      ? stats.total_puzzles_solved + 1
      : stats.total_puzzles_solved,
  };
  writeStorage(STATS_KEY, JSON.stringify(nextStats));
  return nextStats;
}
