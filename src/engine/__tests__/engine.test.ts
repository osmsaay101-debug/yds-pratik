/// <reference types="node" />
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { PuzzleMode, VocabLevel, VocabSeedItem, WordRecord } from '../../types';
import { buildClueForMode, generateCrossword } from '../crosswordGenerator';
import { selectWordsForPuzzle } from '../srsSelector';

function loadJson<T>(relativePath: string): T {
  const fullPath = path.resolve(process.cwd(), relativePath);
  return JSON.parse(fs.readFileSync(fullPath, 'utf-8')) as T;
}

const vocabBasic = loadJson<VocabSeedItem[]>('src/data/vocab_basic.json');
const vocabIntermediate = loadJson<VocabSeedItem[]>('src/data/vocab_intermediate.json');
const vocabAdvanced = loadJson<VocabSeedItem[]>('src/data/vocab_advanced.json');
const conjunctions = loadJson<
  {
    id: string;
    category: string;
    sentence: string;
    options: string[];
    correct_index: number;
    explanation_tr: string;
  }[]
>('src/data/conjunctions.json');
const translations = loadJson<
  {
    id: string;
    direction: string;
    topic: string;
    source: string;
    options: string[];
    correct_index: number;
    key_structure: string;
    explanation_tr: string;
  }[]
>('src/data/translations.json');

function toWordRecords(items: VocabSeedItem[]): WordRecord[] {
  return items.map((item) => ({
    ...item,
    word: item.word.toUpperCase(),
    answer_tr: item.answer_tr.toLocaleUpperCase('tr-TR'),
    mastery_score: 0,
    seen_count: 0,
    last_reviewed_at: 0,
  }));
}

function createSeededRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

test('vocabulary JSON packs contain zero duplicate English words and valid Turkish answers', () => {
  const all = [...vocabBasic, ...vocabIntermediate, ...vocabAdvanced];
  assert.ok(all.length >= 240, `Expected at least 240 total words, got ${all.length}`);

  const seenWords = new Set<string>();
  const seenIds = new Set<string>();

  for (const item of all) {
    const normEn = item.word.toUpperCase().trim();
    assert.ok(!seenWords.has(normEn), `Duplicate English word detected: ${normEn}`);
    seenWords.add(normEn);

    assert.ok(!seenIds.has(item.id), `Duplicate ID detected: ${item.id}`);
    seenIds.add(item.id);

    assert.match(normEn, /^[A-Z]{3,12}$/, `Invalid English word: ${normEn}`);
    const normTr = item.answer_tr.toLocaleUpperCase('tr-TR').trim();
    assert.match(
      normTr,
      /^[A-ZÇĞİÖŞÜ]{3,12}$/,
      `Invalid Turkish answer_tr for ${normEn}: "${item.answer_tr}"`
    );
  }
});

test('conjunctions JSON pack has 80 valid unique YDS questions across all 4 categories', () => {
  assert.ok(conjunctions.length >= 80, `Expected >= 80 conjunctions, got ${conjunctions.length}`);
  const validCategories = new Set(['Zıtlık', 'Sebep-Sonuç', 'Koşul', 'Ekleme']);
  const seenIds = new Set<string>();
  for (const q of conjunctions) {
    assert.ok(!seenIds.has(q.id), `Duplicate conjunction ID: ${q.id}`);
    seenIds.add(q.id);
    assert.ok(validCategories.has(q.category), `Invalid category: ${q.category}`);
    assert.equal(q.options.length, 4);
    assert.ok(q.correct_index >= 0 && q.correct_index < 4);
    assert.ok(q.explanation_tr.trim().length > 10);
  }
});

test('translations JSON pack has 50 valid unique YDS questions (25 EN→TR + 25 TR→EN)', () => {
  assert.ok(translations.length >= 50, `Expected >= 50 translations, got ${translations.length}`);
  const seenIds = new Set<string>();
  let enToTr = 0;
  let trToEn = 0;
  for (const q of translations) {
    assert.ok(!seenIds.has(q.id), `Duplicate translation ID: ${q.id}`);
    seenIds.add(q.id);
    if (q.direction === 'en_to_tr') enToTr++;
    else if (q.direction === 'tr_to_en') trToEn++;
    else assert.fail(`Invalid direction: ${q.direction}`);
    assert.equal(q.options.length, 4);
    assert.ok(q.correct_index >= 0 && q.correct_index < 4);
    assert.ok(q.key_structure.trim().length > 4);
    assert.ok(q.explanation_tr.trim().length > 10);
  }
  assert.ok(enToTr >= 25, `Expected >= 25 EN→TR, got ${enToTr}`);
  assert.ok(trToEn >= 25, `Expected >= 25 TR→EN, got ${trToEn}`);
});

test('srsSelector enforces 40/40/20 distribution when all buckets are populated', () => {
  const pool: WordRecord[] = Array.from({ length: 30 }, (_, idx) => {
    const isNew = idx < 10;
    const isWeak = idx >= 10 && idx < 20;
    return {
      id: `w_${idx}`,
      word: `WORD${idx}`,
      level: 'advanced',
      pos: 'verb',
      meaning_tr: 'anlam',
      answer_tr: 'ANLAM',
      synonyms: ['syn'],
      example_sentence: 'Sentence _____.',
      seen_count: isNew ? 0 : 2,
      mastery_score: isNew ? 0 : isWeak ? 20 + (idx - 10) * 3 : 80,
      last_reviewed_at: isNew ? 0 : 1000 + idx * 100,
    };
  });

  const selected = selectWordsForPuzzle(pool, {
    level: 'advanced',
    count: 10,
    rng: createSeededRng(42),
  });

  assert.equal(selected.length, 10);
  const newCount = selected.filter((w) => w.seen_count === 0).length;
  const weakCount = selected.filter((w) => w.seen_count > 0 && w.mastery_score < 60).length;
  const reviewCount = selected.filter((w) => w.seen_count > 0 && w.mastery_score >= 60).length;

  assert.equal(newCount, 4);
  assert.equal(weakCount, 4);
  assert.equal(reviewCount, 2);
});

test('buildClueForMode formats TR→EN and EN→TR clues cleanly', () => {
  const sample: WordRecord = {
    id: 'adv_001',
    word: 'MITIGATE',
    level: 'advanced',
    pos: 'verb',
    meaning_tr: 'hafifletmek, etkisini azaltmak',
    answer_tr: 'HAFİFLETMEK',
    synonyms: ['alleviate', 'lessen', 'diminish'],
    example_sentence: 'Strict measures were taken to _____ the crisis.',
    mastery_score: 0,
    seen_count: 0,
    last_reviewed_at: 0,
  };

  assert.equal(
    buildClueForMode(sample, 'tr_to_en'),
    '(Fiil) hafifletmek, etkisini azaltmak'
  );
  assert.equal(buildClueForMode(sample, 'en_to_tr'), '(Fiil) MITIGATE');
});

const LEVEL_DATASETS: { level: VocabLevel; data: VocabSeedItem[] }[] = [
  { level: 'basic', data: vocabBasic },
  { level: 'intermediate', data: vocabIntermediate },
  { level: 'advanced', data: vocabAdvanced },
];

const MODES: PuzzleMode[] = ['tr_to_en', 'en_to_tr'];

for (const mode of MODES) {
  for (const { level, data } of LEVEL_DATASETS) {
    test(`crosswordGenerator [${mode}] produces valid, collision-free grids (>=7 words) for ${level} across 20 runs`, () => {
      const records = toWordRecords(data);
      assert.ok(records.length >= 60, `${level} must have at least 60 words`);

      for (let run = 1; run <= 20; run++) {
        const selected = selectWordsForPuzzle(records, {
          level,
          count: 10,
          rng: createSeededRng(run * 97 + level.length + mode.length),
        });

        const puzzle = generateCrossword(selected, level, {
          mode,
          gridSize: 12,
          minWords: 7,
          maxWords: 10,
          fallbackPool: records,
        });

        assert.equal(puzzle.size, 12);
        assert.equal(puzzle.mode, mode);
        assert.ok(
          puzzle.words.length >= 7,
          `Run ${run} (${level}/${mode}): expected >= 7 placed words, got ${puzzle.words.length}`
        );

        for (const pw of puzzle.words) {
          const dr = pw.direction === 'down' ? 1 : 0;
          const dc = pw.direction === 'across' ? 1 : 0;

          const br = pw.row - dr;
          const bc = pw.col - dc;
          if (br >= 0 && br < puzzle.size && bc >= 0 && bc < puzzle.size) {
            assert.equal(puzzle.grid[br][bc].letter, null);
          }

          const ar = pw.row + dr * pw.length;
          const ac = pw.col + dc * pw.length;
          if (ar >= 0 && ar < puzzle.size && ac >= 0 && ac < puzzle.size) {
            assert.equal(puzzle.grid[ar][ac].letter, null);
          }

          let intersectionCount = 0;
          for (let i = 0; i < pw.length; i++) {
            const r = pw.row + dr * i;
            const c = pw.col + dc * i;
            const cell = puzzle.grid[r][c];
            assert.equal(cell.letter, pw.word[i]);
            if (cell.acrossWordId && cell.downWordId) {
              intersectionCount++;
            }
          }
          assert.ok(intersectionCount >= 1);
        }

        const acrossKeySet = new Set(
          puzzle.words
            .filter((w) => w.direction === 'across')
            .map((w) => `${w.row},${w.col},${w.length}`)
        );
        const downKeySet = new Set(
          puzzle.words
            .filter((w) => w.direction === 'down')
            .map((w) => `${w.row},${w.col},${w.length}`)
        );

        for (let r = 0; r < puzzle.size; r++) {
          let c = 0;
          while (c < puzzle.size) {
            if (puzzle.grid[r][c].letter !== null) {
              const start = c;
              while (c < puzzle.size && puzzle.grid[r][c].letter !== null) c++;
              const len = c - start;
              if (len >= 2) {
                assert.ok(acrossKeySet.has(`${r},${start},${len}`));
              }
            } else {
              c++;
            }
          }
        }

        for (let c = 0; c < puzzle.size; c++) {
          let r = 0;
          while (r < puzzle.size) {
            if (puzzle.grid[r][c].letter !== null) {
              const start = r;
              while (r < puzzle.size && puzzle.grid[r][c].letter !== null) r++;
              const len = r - start;
              if (len >= 2) {
                assert.ok(downKeySet.has(`${start},${c},${len}`));
              }
            } else {
              r++;
            }
          }
        }
      }
    });
  }
}
