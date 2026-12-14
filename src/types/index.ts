export type VocabLevel = 'basic' | 'intermediate' | 'advanced';

export type PuzzleMode = 'tr_to_en' | 'en_to_tr';

export type Direction = 'across' | 'down';

export interface VocabSeedItem {
  id: string;
  word: string;
  level: VocabLevel;
  pos: string;
  meaning_tr: string;
  /** Tek kelimelik net Türkçe bulmaca cevabı (EN → TR modu için, 3-12 harf) */
  answer_tr: string;
  synonyms: string[];
  example_sentence: string;
}

export interface WordRecord {
  id: string;
  word: string;
  level: VocabLevel;
  pos: string;
  meaning_tr: string;
  answer_tr: string;
  synonyms: string[];
  example_sentence: string;
  mastery_score: number;
  seen_count: number;
  last_reviewed_at: number;
}

export type ConjunctionCategory =
  | 'Zıtlık'
  | 'Sebep-Sonuç'
  | 'Koşul'
  | 'Ekleme';

export interface ConjunctionQuestion {
  id: string;
  category: ConjunctionCategory;
  sentence: string;
  options: [string, string, string, string];
  correct_index: number;
  explanation_tr: string;
}

export type TranslationTopic =
  | 'Bilim & Tıp'
  | 'Çevre & İklim'
  | 'Tarih & Toplum'
  | 'Teknoloji';

export interface TranslationQuestion {
  id: string;
  direction: PuzzleMode;
  topic: TranslationTopic;
  source: string;
  options: [string, string, string, string];
  correct_index: number;
  key_structure: string;
  explanation_tr: string;
}

export interface PlacedWord {
  id: string;
  /** Bulmaca ızgarasına yazılacak cevap (tr_to_en: İngilizce, en_to_tr: Türkçe) */
  word: string;
  englishWord: string;
  answer_tr: string;
  number: number;
  direction: Direction;
  row: number;
  col: number;
  length: number;
  pos: string;
  meaning_tr: string;
  synonyms: string[];
  example_sentence: string;
  clue: string;
}

export interface GridCell {
  row: number;
  col: number;
  letter: string | null;
  number: number | null;
  acrossWordId: string | null;
  downWordId: string | null;
}

export interface CrosswordPuzzle {
  size: number;
  level: VocabLevel;
  mode: PuzzleMode;
  grid: GridCell[][];
  words: PlacedWord[];
}

export interface PuzzleUserState {
  /** Key format: "row,col" -> single uppercase letter */
  letters: Record<string, string>;
  /** Key format: "row,col" -> true if revealed via 1-letter hint */
  hintedCells: Record<string, boolean>;
  /** Word IDs whose full word was revealed via "Kelimeyi Göster" */
  revealedWordIds: string[];
  /** Word IDs already scored & locked as solved */
  solvedWordIds: string[];
  /** Word ID -> number of letter hints used on that word */
  hintsUsedByWord: Record<string, number>;
}

export interface ActivePuzzleRecord {
  id: number;
  level: VocabLevel;
  mode: PuzzleMode;
  puzzle: CrosswordPuzzle;
  userState: PuzzleUserState;
  updated_at: number;
}

export interface UserStats {
  id: number;
  streak_days: number;
  last_active_date: string | null;
  total_puzzles_solved: number;
}

export const LEVEL_LABELS: Record<VocabLevel, string> = {
  basic: 'Giriş',
  intermediate: 'Orta',
  advanced: 'İleri',
};

export const LEVEL_DESCRIPTIONS: Record<VocabLevel, string> = {
  basic: 'Temel YDS akademik kelimeleri',
  intermediate: 'Orta seviye YDS akademik kelimeleri',
  advanced: 'İleri seviye YDS akademik kelimeleri',
};

export const PUZZLE_MODE_LABELS: Record<PuzzleMode, string> = {
  tr_to_en: 'TR → EN',
  en_to_tr: 'EN → TR',
};

export const PUZZLE_MODE_DESCRIPTIONS: Record<PuzzleMode, string> = {
  tr_to_en: 'Türkçe ipucu verilir, İngilizce kelimeyi yazarsın',
  en_to_tr: 'İngilizce kelime verilir, Türkçe karşılığını yazarsın',
};

export const POS_TR: Record<string, string> = {
  verb: 'Fiil',
  noun: 'İsim',
  adjective: 'Sıfat',
  adverb: 'Zarf',
};
