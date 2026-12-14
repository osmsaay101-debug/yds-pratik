import { VocabLevel, WordRecord } from '../types';

export interface SrsSelectionOptions {
  level: VocabLevel;
  count?: number;
  /** Optional deterministic RNG for unit tests */
  rng?: () => number;
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 40 / 40 / 20 Kümülatif Tekrarlı Kelime Seçim Motoru:
 * - %40 Yeni Kelimeler (seen_count === 0)
 * - %40 Zayıf Halkalar (seen_count > 0 && mastery_score < 60, en düşük puandan başla)
 * - %20 Pekiştirme / Unutma Eğrisi (seen_count > 0 && mastery_score >= 60, last_reviewed_at en eski)
 *
 * Herhangi bir kovada yeterli kelime yoksa kalan kontenjan diğer kovalardan
 * tekrar etmeyecek şekilde doldurulur.
 */
export function selectWordsForPuzzle(
  allWords: WordRecord[],
  options: SrsSelectionOptions
): WordRecord[] {
  const { level, count = 10, rng = Math.random } = options;

  const levelPool = allWords.filter((w) => w.level === level);
  if (levelPool.length <= count) {
    return shuffle(levelPool, rng);
  }

  const newQuota = Math.round(count * 0.4); // 4
  const weakQuota = Math.round(count * 0.4); // 4
  const reviewQuota = Math.max(0, count - newQuota - weakQuota); // 2

  const newPool = shuffle(
    levelPool.filter((w) => w.seen_count === 0),
    rng
  );

  // Weak links: seen before and mastery < 60, sorted by lowest mastery first (with slight tie randomization)
  const weakPool = levelPool
    .filter((w) => w.seen_count > 0 && w.mastery_score < 60)
    .sort((a, b) => {
      if (a.mastery_score !== b.mastery_score) {
        return a.mastery_score - b.mastery_score;
      }
      return a.last_reviewed_at - b.last_reviewed_at;
    });

  // Reinforcement: mastery >= 60, oldest last_reviewed_at first (forgetting curve)
  const reviewPool = levelPool
    .filter((w) => w.seen_count > 0 && w.mastery_score >= 60)
    .sort((a, b) => a.last_reviewed_at - b.last_reviewed_at);

  const selected: WordRecord[] = [];
  const usedIds = new Set<string>();

  const takeFrom = (pool: WordRecord[], limit: number) => {
    let taken = 0;
    for (const item of pool) {
      if (taken >= limit || selected.length >= count) {
        break;
      }
      if (!usedIds.has(item.id)) {
        usedIds.add(item.id);
        selected.push(item);
        taken++;
      }
    }
  };

  takeFrom(newPool, newQuota);
  takeFrom(weakPool, weakQuota);
  takeFrom(reviewPool, reviewQuota);

  // Backfill if any bucket was under-populated (e.g., fresh install where all words are new)
  if (selected.length < count) {
    takeFrom(weakPool, count - selected.length);
  }
  if (selected.length < count) {
    takeFrom(newPool, count - selected.length);
  }
  if (selected.length < count) {
    takeFrom(reviewPool, count - selected.length);
  }

  return selected;
}
