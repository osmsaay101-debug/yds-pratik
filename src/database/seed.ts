import vocabBasic from '../data/vocab_basic.json';
import vocabIntermediate from '../data/vocab_intermediate.json';
import vocabAdvanced from '../data/vocab_advanced.json';
import { VocabSeedItem } from '../types';
import { getDatabase } from './db';

/**
 * Deduplicates seed items by normalized English word so even if an external
 * open-source pack contains overlapping entries, duplicates are never inserted.
 */
export function deduplicateSeedWords(items: VocabSeedItem[]): VocabSeedItem[] {
  const seen = new Set<string>();
  const unique: VocabSeedItem[] = [];
  for (const item of items) {
    const normalized = item.word.toUpperCase().trim();
    if (!normalized || seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    unique.push({
      ...item,
      word: normalized,
      answer_tr: item.answer_tr.toLocaleUpperCase('tr-TR').trim(),
    });
  }
  return unique;
}

export async function seedDatabase(): Promise<void> {
  const db = await getDatabase();

  const allWords = deduplicateSeedWords([
    ...(vocabBasic as VocabSeedItem[]),
    ...(vocabIntermediate as VocabSeedItem[]),
    ...(vocabAdvanced as VocabSeedItem[]),
  ]);

  // Fetch existing English words so we never create duplicates under a different id
  const existingRows = await db.getAllAsync<{ id: string; word: string }>(
    'SELECT id, word FROM words'
  );
  const existingWordToId = new Map<string, string>();
  for (const row of existingRows) {
    existingWordToId.set(row.word.toUpperCase().trim(), row.id);
  }

  await db.withTransactionAsync(async () => {
    const insertStmt = await db.prepareAsync(
      `INSERT OR IGNORE INTO words
        (id, word, level, pos, meaning_tr, answer_tr, synonyms, example_sentence, mastery_score, seen_count, last_reviewed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0)`
    );
    const updateAnswerStmt = await db.prepareAsync(
      `UPDATE words SET answer_tr = ? WHERE id = ? AND (answer_tr IS NULL OR answer_tr = '')`
    );

    try {
      for (const item of allWords) {
        const existingId = existingWordToId.get(item.word);
        if (existingId) {
          // Word already exists: only backfill answer_tr without touching user mastery/progress
          await updateAnswerStmt.executeAsync([item.answer_tr, existingId]);
          continue;
        }
        await insertStmt.executeAsync([
          item.id,
          item.word,
          item.level,
          item.pos,
          item.meaning_tr,
          item.answer_tr,
          JSON.stringify(item.synonyms),
          item.example_sentence,
        ]);
        existingWordToId.set(item.word, item.id);
      }
    } finally {
      await insertStmt.finalizeAsync();
      await updateAnswerStmt.finalizeAsync();
    }
  });
}
