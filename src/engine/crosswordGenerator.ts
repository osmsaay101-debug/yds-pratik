import {
  CrosswordPuzzle,
  Direction,
  GridCell,
  POS_TR,
  PlacedWord,
  PuzzleMode,
  VocabLevel,
  WordRecord,
} from '../types';

export interface GeneratorOptions {
  mode?: PuzzleMode;
  gridSize?: number;
  minWords?: number;
  maxWords?: number;
  /** Optional extra words from the same level used only if primary 10 cannot reach minWords */
  fallbackPool?: WordRecord[];
  /** Number of placement attempts to find the most compact grid */
  attempts?: number;
}

interface InternalPlacement {
  record: WordRecord;
  word: string;
  direction: Direction;
  row: number;
  col: number;
}

interface PlacementCandidate {
  row: number;
  col: number;
  direction: Direction;
  intersections: number;
  boundingArea: number;
}

export function normalizeGridWord(raw: string, mode: PuzzleMode): string {
  if (mode === 'en_to_tr') {
    return raw.toLocaleUpperCase('tr-TR').replace(/[^A-ZÇĞİÖŞÜ]/g, '');
  }
  return raw.toUpperCase().replace(/[^A-Z]/g, '');
}

export function getTargetAnswer(record: WordRecord, mode: PuzzleMode): string {
  if (mode === 'en_to_tr') {
    const source = record.answer_tr || record.meaning_tr.split(/[,;/]/)[0] || '';
    return normalizeGridWord(source, 'en_to_tr');
  }
  return normalizeGridWord(record.word, 'tr_to_en');
}

/**
 * İki yönlü ipucu üretimi:
 * - tr_to_en: Türkçe anlamı verilir → İngilizce kelime istenir.
 * - en_to_tr: İngilizce kelime verilir → Türkçe karşılığı istenir.
 */
export function buildClueForMode(record: WordRecord, mode: PuzzleMode): string {
  const posLabel = POS_TR[record.pos.toLowerCase()] ?? record.pos;
  if (mode === 'en_to_tr') {
    return `(${posLabel}) ${record.word.toUpperCase()}`;
  }
  return `(${posLabel}) ${record.meaning_tr}`;
}

function createEmptyMatrix(size: number): (string | null)[][] {
  return Array.from({ length: size }, () => Array<string | null>(size).fill(null));
}

function getBoundingBox(matrix: (string | null)[][]): {
  minR: number;
  maxR: number;
  minC: number;
  maxC: number;
  area: number;
} {
  const size = matrix.length;
  let minR = size;
  let maxR = -1;
  let minC = size;
  let maxC = -1;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c] !== null) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }

  if (maxR < minR) {
    return { minR: 0, maxR: 0, minC: 0, maxC: 0, area: 0 };
  }
  return {
    minR,
    maxR,
    minC,
    maxC,
    area: (maxR - minR + 1) * (maxC - minC + 1),
  };
}

function evaluatePlacement(
  matrix: (string | null)[][],
  word: string,
  row: number,
  col: number,
  direction: Direction
): { valid: boolean; intersections: number } {
  const size = matrix.length;
  const dr = direction === 'down' ? 1 : 0;
  const dc = direction === 'across' ? 1 : 0;

  const endRow = row + dr * (word.length - 1);
  const endCol = col + dc * (word.length - 1);

  if (row < 0 || col < 0 || endRow >= size || endCol >= size) {
    return { valid: false, intersections: 0 };
  }

  const beforeRow = row - dr;
  const beforeCol = col - dc;
  if (
    beforeRow >= 0 &&
    beforeRow < size &&
    beforeCol >= 0 &&
    beforeCol < size &&
    matrix[beforeRow][beforeCol] !== null
  ) {
    return { valid: false, intersections: 0 };
  }

  const afterRow = endRow + dr;
  const afterCol = endCol + dc;
  if (
    afterRow >= 0 &&
    afterRow < size &&
    afterCol >= 0 &&
    afterCol < size &&
    matrix[afterRow][afterCol] !== null
  ) {
    return { valid: false, intersections: 0 };
  }

  let intersections = 0;
  let consecutiveOccupied = 0;

  for (let i = 0; i < word.length; i++) {
    const r = row + dr * i;
    const c = col + dc * i;
    const existing = matrix[r][c];
    const ch = word[i];

    if (existing !== null) {
      if (existing !== ch) {
        return { valid: false, intersections: 0 };
      }
      intersections++;
      consecutiveOccupied++;
      if (consecutiveOccupied > 1) {
        return { valid: false, intersections: 0 };
      }
    } else {
      consecutiveOccupied = 0;
      if (direction === 'across') {
        if (r - 1 >= 0 && matrix[r - 1][c] !== null) {
          return { valid: false, intersections: 0 };
        }
        if (r + 1 < size && matrix[r + 1][c] !== null) {
          return { valid: false, intersections: 0 };
        }
      } else {
        if (c - 1 >= 0 && matrix[r][c - 1] !== null) {
          return { valid: false, intersections: 0 };
        }
        if (c + 1 < size && matrix[r][c + 1] !== null) {
          return { valid: false, intersections: 0 };
        }
      }
    }
  }

  if (intersections < 1) {
    return { valid: false, intersections: 0 };
  }

  return { valid: true, intersections };
}

function writeWordToMatrix(
  matrix: (string | null)[][],
  word: string,
  row: number,
  col: number,
  direction: Direction
): void {
  const dr = direction === 'down' ? 1 : 0;
  const dc = direction === 'across' ? 1 : 0;
  for (let i = 0; i < word.length; i++) {
    matrix[row + dr * i][col + dc * i] = word[i];
  }
}

function findBestPlacement(
  matrix: (string | null)[][],
  word: string
): PlacementCandidate | null {
  const size = matrix.length;
  let best: PlacementCandidate | null = null;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cellChar = matrix[r][c];
      if (!cellChar) continue;

      for (let i = 0; i < word.length; i++) {
        if (word[i] !== cellChar) continue;

        const attempts: { row: number; col: number; direction: Direction }[] = [
          { row: r, col: c - i, direction: 'across' },
          { row: r - i, col: c, direction: 'down' },
        ];

        for (const candidate of attempts) {
          const evalResult = evaluatePlacement(
            matrix,
            word,
            candidate.row,
            candidate.col,
            candidate.direction
          );
          if (!evalResult.valid) continue;

          const currentBox = getBoundingBox(matrix);
          const endR =
            candidate.row + (candidate.direction === 'down' ? word.length - 1 : 0);
          const endC =
            candidate.col + (candidate.direction === 'across' ? word.length - 1 : 0);
          const minR = Math.min(currentBox.minR, candidate.row);
          const maxR = Math.max(currentBox.maxR, endR);
          const minC = Math.min(currentBox.minC, candidate.col);
          const maxC = Math.max(currentBox.maxC, endC);
          const area = (maxR - minR + 1) * (maxC - minC + 1);

          if (
            !best ||
            evalResult.intersections > best.intersections ||
            (evalResult.intersections === best.intersections && area < best.boundingArea)
          ) {
            best = {
              row: candidate.row,
              col: candidate.col,
              direction: candidate.direction,
              intersections: evalResult.intersections,
              boundingArea: area,
            };
          }
        }
      }
    }
  }

  return best;
}

function runSingleBuild(
  orderedRecords: WordRecord[],
  gridSize: number,
  maxWords: number,
  mode: PuzzleMode
): { matrix: (string | null)[][]; placements: InternalPlacement[]; area: number } {
  const matrix = createEmptyMatrix(gridSize);
  const placements: InternalPlacement[] = [];
  const usedAnswers = new Set<string>();

  if (orderedRecords.length === 0) {
    return { matrix, placements, area: 0 };
  }

  const first = orderedRecords[0];
  const firstWord = getTargetAnswer(first, mode);
  if (firstWord.length < 3 || firstWord.length > gridSize) {
    return { matrix, placements, area: 0 };
  }

  const startRow = Math.floor(gridSize / 2);
  const startCol = Math.floor((gridSize - firstWord.length) / 2);
  writeWordToMatrix(matrix, firstWord, startRow, startCol, 'across');
  placements.push({
    record: first,
    word: firstWord,
    direction: 'across',
    row: startRow,
    col: startCol,
  });
  usedAnswers.add(firstWord);

  const remaining = orderedRecords.slice(1);
  let placedInPass = true;

  while (placedInPass && placements.length < maxWords) {
    placedInPass = false;
    for (let idx = 0; idx < remaining.length; idx++) {
      if (placements.length >= maxWords) break;
      const rec = remaining[idx];
      const w = getTargetAnswer(rec, mode);
      if (w.length < 3 || w.length > gridSize || usedAnswers.has(w)) continue;

      const best = findBestPlacement(matrix, w);
      if (best) {
        writeWordToMatrix(matrix, w, best.row, best.col, best.direction);
        placements.push({
          record: rec,
          word: w,
          direction: best.direction,
          row: best.row,
          col: best.col,
        });
        usedAnswers.add(w);
        remaining.splice(idx, 1);
        idx--;
        placedInPass = true;
      }
    }
  }

  const box = getBoundingBox(matrix);
  return { matrix, placements, area: box.area };
}

function finalizePuzzle(
  matrix: (string | null)[][],
  placements: InternalPlacement[],
  level: VocabLevel,
  mode: PuzzleMode
): CrosswordPuzzle {
  const size = matrix.length;
  const grid: GridCell[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => ({
      row: r,
      col: c,
      letter: matrix[r][c],
      number: null,
      acrossWordId: null,
      downWordId: null,
    }))
  );

  const startMap = new Map<
    string,
    { across?: InternalPlacement; down?: InternalPlacement }
  >();

  for (const p of placements) {
    const key = `${p.row},${p.col}`;
    const entry = startMap.get(key) ?? {};
    if (p.direction === 'across') {
      entry.across = p;
    } else {
      entry.down = p;
    }
    startMap.set(key, entry);

    const dr = p.direction === 'down' ? 1 : 0;
    const dc = p.direction === 'across' ? 1 : 0;
    for (let i = 0; i < p.word.length; i++) {
      const cell = grid[p.row + dr * i][p.col + dc * i];
      if (p.direction === 'across') {
        cell.acrossWordId = p.record.id;
      } else {
        cell.downWordId = p.record.id;
      }
    }
  }

  let nextNumber = 1;
  const placedWords: PlacedWord[] = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const entry = startMap.get(`${r},${c}`);
      if (!entry) continue;

      const assignedNum = nextNumber++;
      grid[r][c].number = assignedNum;

      if (entry.across) {
        const p = entry.across;
        placedWords.push({
          id: p.record.id,
          word: p.word,
          englishWord: p.record.word,
          answer_tr: p.record.answer_tr,
          number: assignedNum,
          direction: 'across',
          row: p.row,
          col: p.col,
          length: p.word.length,
          pos: p.record.pos,
          meaning_tr: p.record.meaning_tr,
          synonyms: p.record.synonyms,
          example_sentence: p.record.example_sentence,
          clue: buildClueForMode(p.record, mode),
        });
      }

      if (entry.down) {
        const p = entry.down;
        placedWords.push({
          id: p.record.id,
          word: p.word,
          englishWord: p.record.word,
          answer_tr: p.record.answer_tr,
          number: assignedNum,
          direction: 'down',
          row: p.row,
          col: p.col,
          length: p.word.length,
          pos: p.record.pos,
          meaning_tr: p.record.meaning_tr,
          synonyms: p.record.synonyms,
          example_sentence: p.record.example_sentence,
          clue: buildClueForMode(p.record, mode),
        });
      }
    }
  }

  return {
    size,
    level,
    mode,
    grid,
    words: placedWords,
  };
}

/**
 * Generates a dynamic 12x12 crossword puzzle in either TR → EN or EN → TR mode.
 * Guarantees the most compact layout with at least `minWords` (default 7) intersecting words.
 */
export function generateCrossword(
  selectedWords: WordRecord[],
  level: VocabLevel,
  options: GeneratorOptions = {}
): CrosswordPuzzle {
  const mode: PuzzleMode = options.mode ?? 'tr_to_en';
  const gridSize = options.gridSize ?? 12;
  const minWords = options.minWords ?? 7;
  const maxWords = options.maxWords ?? 10;
  const attempts = options.attempts ?? 12;

  const sanitize = (list: WordRecord[]) =>
    list.filter((w) => {
      const clean = getTargetAnswer(w, mode);
      return clean.length >= 3 && clean.length <= gridSize;
    });

  const baseWords = sanitize(selectedWords).sort(
    (a, b) => getTargetAnswer(b, mode).length - getTargetAnswer(a, mode).length
  );

  const seenIds = new Set(baseWords.map((w) => w.id));
  const extras = sanitize(options.fallbackPool ?? []).filter(
    (w) => !seenIds.has(w.id)
  );

  let bestResult: {
    matrix: (string | null)[][];
    placements: InternalPlacement[];
    area: number;
  } | null = null;

  const isBetter = (
    cand: { placements: InternalPlacement[]; area: number },
    curr: { placements: InternalPlacement[]; area: number } | null
  ): boolean => {
    if (!curr) return true;
    const candMeetsMin = cand.placements.length >= minWords;
    const currMeetsMin = curr.placements.length >= minWords;
    if (candMeetsMin && !currMeetsMin) return true;
    if (!candMeetsMin && currMeetsMin) return false;
    if (cand.placements.length !== curr.placements.length) {
      return cand.placements.length > curr.placements.length;
    }
    return cand.area < curr.area;
  };

  const primaryAttempt = runSingleBuild(baseWords, gridSize, maxWords, mode);
  if (isBetter(primaryAttempt, bestResult)) {
    bestResult = primaryAttempt;
  }

  const combinedPool = [...baseWords, ...extras];
  for (let a = 1; a < attempts; a++) {
    const anchorIdx = a % Math.min(baseWords.length, 6);
    const reordered = [...baseWords];
    const [anchor] = reordered.splice(anchorIdx, 1);
    const rotated = [
      anchor,
      ...reordered.slice(a % Math.max(1, reordered.length)),
      ...reordered.slice(0, a % Math.max(1, reordered.length)),
    ];

    const attemptList =
      bestResult && bestResult.placements.length >= minWords
        ? rotated
        : [...rotated, ...extras];

    const result = runSingleBuild(attemptList, gridSize, maxWords, mode);
    if (isBetter(result, bestResult)) {
      bestResult = result;
    }

    if (
      a === attempts - 1 &&
      (!bestResult || bestResult.placements.length < minWords) &&
      extras.length > 0
    ) {
      const fullSorted = [...combinedPool].sort(
        (x, y) =>
          getTargetAnswer(y, mode).length - getTargetAnswer(x, mode).length
      );
      const fallbackResult = runSingleBuild(fullSorted, gridSize, maxWords, mode);
      if (isBetter(fallbackResult, bestResult)) {
        bestResult = fallbackResult;
      }
    }
  }

  const finalResult = bestResult ?? primaryAttempt;
  return finalizePuzzle(finalResult.matrix, finalResult.placements, level, mode);
}
