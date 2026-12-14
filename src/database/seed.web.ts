import vocabBasic from '../data/vocab_basic.json';
import vocabIntermediate from '../data/vocab_intermediate.json';
import vocabAdvanced from '../data/vocab_advanced.json';
import { VocabSeedItem, WordRecord } from '../types';
import { readStoredWordsSync, writeStoredWordsSync } from './db.web';

export function deduplicateSeedWords(items: VocabSeedItem[]): VocabSeedItem[] {
  const seen = new Set<string>();
  const unique: VocabSeedItem[] = [];
  for (const item of items) {
    const normalized = item.word.toUpperCase().trim();
    if (!normalized || seen.has(normalized)) continue;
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
  const allSeed = deduplicateSeedWords([
    ...(vocabBasic as VocabSeedItem[]),
    ...(vocabIntermediate as VocabSeedItem[]),
    ...(vocabAdvanced as VocabSeedItem[]),
  ]);

  const existing = readStoredWordsSync();
  const byWord = new Map<string, WordRecord>();
  for (const w of existing) {
    byWord.set(w.word.toUpperCase().trim(), w);
  }

  let changed = false;
  for (const item of allSeed) {
    const found = byWord.get(item.word);
    if (found) {
      if (!found.answer_tr && item.answer_tr) {
        found.answer_tr = item.answer_tr;
        changed = true;
      }
      continue;
    }
    byWord.set(item.word, {
      id: item.id,
      word: item.word,
      level: item.level,
      pos: item.pos,
      meaning_tr: item.meaning_tr,
      answer_tr: item.answer_tr,
      synonyms: item.synonyms,
      example_sentence: item.example_sentence,
      mastery_score: 0,
      seen_count: 0,
      last_reviewed_at: 0,
    });
    changed = true;
  }

  if (changed || existing.length === 0) {
    writeStoredWordsSync(Array.from(byWord.values()));
  }
}
