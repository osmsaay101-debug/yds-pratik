import * as SQLite from 'expo-sqlite';
import {
  ActivePuzzleRecord,
  CrosswordPuzzle,
  PuzzleMode,
  PuzzleUserState,
  UserStats,
  VocabLevel,
  WordRecord,
} from '../types';

const DB_NAME = 'yds_master.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }
  dbInstance = await SQLite.openDatabaseAsync(DB_NAME);
  await initTables(dbInstance);
  return dbInstance;
}

async function ensureColumn(
  db: SQLite.SQLiteDatabase,
  table: string,
  column: string,
  definition: string
): Promise<void> {
  const cols = await db.getAllAsync<{ name: string }>(
    `PRAGMA table_info(${table})`
  );
  if (!cols.some((c) => c.name === column)) {
    await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

async function initTables(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS words (
      id TEXT PRIMARY KEY,
      word TEXT NOT NULL,
      level TEXT NOT NULL CHECK(level IN ('basic', 'intermediate', 'advanced')),
      pos TEXT NOT NULL,
      meaning_tr TEXT NOT NULL,
      answer_tr TEXT NOT NULL DEFAULT '',
      synonyms TEXT NOT NULL,
      example_sentence TEXT NOT NULL,
      mastery_score INTEGER DEFAULT 0,
      seen_count INTEGER DEFAULT 0,
      last_reviewed_at INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS active_puzzle (
      id INTEGER PRIMARY KEY,
      level TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'tr_to_en',
      grid_json TEXT NOT NULL,
      words_json TEXT NOT NULL,
      user_inputs_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_stats (
      id INTEGER PRIMARY KEY,
      streak_days INTEGER DEFAULT 0,
      last_active_date TEXT,
      total_puzzles_solved INTEGER DEFAULT 0
    );

    INSERT OR IGNORE INTO user_stats (id, streak_days, last_active_date, total_puzzles_solved)
    VALUES (1, 0, NULL, 0);
  `);

  // Safe migrations for existing installs without wiping user progress
  await ensureColumn(db, 'words', 'answer_tr', "TEXT NOT NULL DEFAULT ''");
  await ensureColumn(
    db,
    'active_puzzle',
    'mode',
    "TEXT NOT NULL DEFAULT 'tr_to_en'"
  );

  // Enforce case-insensitive uniqueness on English word so duplicate imports never stack
  await db.execAsync(`
    DELETE FROM words
    WHERE rowid NOT IN (
      SELECT MIN(rowid) FROM words GROUP BY UPPER(TRIM(word))
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_words_word_unique
      ON words(UPPER(TRIM(word)));
  `);
}

interface WordRow {
  id: string;
  word: string;
  level: VocabLevel;
  pos: string;
  meaning_tr: string;
  answer_tr: string;
  synonyms: string;
  example_sentence: string;
  mastery_score: number;
  seen_count: number;
  last_reviewed_at: number;
}

function mapWordRow(row: WordRow): WordRecord {
  let synonyms: string[] = [];
  try {
    const parsed = JSON.parse(row.synonyms);
    if (Array.isArray(parsed)) {
      synonyms = parsed.map(String);
    }
  } catch {
    synonyms = [];
  }
  return {
    id: row.id,
    word: row.word,
    level: row.level,
    pos: row.pos,
    meaning_tr: row.meaning_tr,
    answer_tr: row.answer_tr ?? '',
    synonyms,
    example_sentence: row.example_sentence,
    mastery_score: row.mastery_score ?? 0,
    seen_count: row.seen_count ?? 0,
    last_reviewed_at: row.last_reviewed_at ?? 0,
  };
}

export async function getAllWords(): Promise<WordRecord[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<WordRow>(
    'SELECT * FROM words ORDER BY word ASC'
  );
  return rows.map(mapWordRow);
}

export async function getWordsByLevel(level: VocabLevel): Promise<WordRecord[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<WordRow>(
    'SELECT * FROM words WHERE level = ? ORDER BY word ASC',
    [level]
  );
  return rows.map(mapWordRow);
}

export async function getWeakestWords(limit = 3): Promise<WordRecord[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<WordRow>(
    `SELECT * FROM words
     ORDER BY
       CASE WHEN seen_count > 0 AND mastery_score < 60 THEN 0 ELSE 1 END ASC,
       mastery_score ASC,
       last_reviewed_at ASC
     LIMIT ?`,
    [limit]
  );
  return rows.map(mapWordRow);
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
  const db = await getDatabase();
  const existing = await db.getFirstAsync<{
    mastery_score: number;
    seen_count: number;
  }>('SELECT mastery_score, seen_count FROM words WHERE id = ?', [wordId]);
  if (!existing) {
    return 0;
  }
  const nextScore = calculateNextMastery(
    existing.mastery_score ?? 0,
    hintsUsed,
    wasWordRevealedOrUnsolved
  );
  const now = Date.now();
  await db.runAsync(
    `UPDATE words
     SET mastery_score = ?, seen_count = seen_count + 1, last_reviewed_at = ?
     WHERE id = ?`,
    [nextScore, now, wordId]
  );
  return nextScore;
}

export async function getActivePuzzle(): Promise<ActivePuzzleRecord | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{
    id: number;
    level: VocabLevel;
    mode: PuzzleMode | null;
    grid_json: string;
    words_json: string;
    user_inputs_json: string;
    updated_at: number;
  }>('SELECT * FROM active_puzzle WHERE id = 1');

  if (!row) {
    return null;
  }

  try {
    const grid = JSON.parse(row.grid_json);
    const words = JSON.parse(row.words_json);
    const userState = JSON.parse(row.user_inputs_json) as PuzzleUserState;
    const mode: PuzzleMode =
      row.mode === 'en_to_tr' ? 'en_to_tr' : 'tr_to_en';
    return {
      id: row.id,
      level: row.level,
      mode,
      puzzle: {
        size: grid.length,
        level: row.level,
        mode,
        grid,
        words,
      },
      userState,
      updated_at: row.updated_at,
    };
  } catch {
    return null;
  }
}

export async function saveActivePuzzle(
  puzzle: CrosswordPuzzle,
  userState: PuzzleUserState
): Promise<void> {
  const db = await getDatabase();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO active_puzzle (id, level, mode, grid_json, words_json, user_inputs_json, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       level = excluded.level,
       mode = excluded.mode,
       grid_json = excluded.grid_json,
       words_json = excluded.words_json,
       user_inputs_json = excluded.user_inputs_json,
       updated_at = excluded.updated_at`,
    [
      puzzle.level,
      puzzle.mode,
      JSON.stringify(puzzle.grid),
      JSON.stringify(puzzle.words),
      JSON.stringify(userState),
      now,
    ]
  );
}

export async function clearActivePuzzle(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM active_puzzle WHERE id = 1');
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
  const db = await getDatabase();
  const row = await db.getFirstAsync<UserStats>(
    'SELECT * FROM user_stats WHERE id = 1'
  );
  if (!row) {
    return {
      id: 1,
      streak_days: 0,
      last_active_date: null,
      total_puzzles_solved: 0,
    };
  }
  return row;
}

export async function recordDailyActivity(
  incrementPuzzlesSolved = false
): Promise<UserStats> {
  const db = await getDatabase();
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

  const nextTotal = incrementPuzzlesSolved
    ? stats.total_puzzles_solved + 1
    : stats.total_puzzles_solved;

  await db.runAsync(
    `UPDATE user_stats
     SET streak_days = ?, last_active_date = ?, total_puzzles_solved = ?
     WHERE id = 1`,
    [nextStreak, today, nextTotal]
  );

  return {
    id: 1,
    streak_days: nextStreak,
    last_active_date: today,
    total_puzzles_solved: nextTotal,
  };
}
