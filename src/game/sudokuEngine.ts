import {
  DIFFICULTY_META,
  type Difficulty,
  type HistorySnapshot,
  type SmartHint,
  type SudokuBoardState,
} from './types';

export const BOARD_SIZE = 9;
export const CELL_COUNT = 81;

/** Seeded PRNG (mulberry32) for deterministic puzzle generation and tests */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStringToSeed(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function getDailyChallengeKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getRow(index: number): number {
  return Math.floor(index / 9);
}

export function getCol(index: number): number {
  return index % 9;
}

export function getBox(index: number): number {
  return Math.floor(getRow(index) / 3) * 3 + Math.floor(getCol(index) / 3);
}

export function getPeerIndices(index: number): number[] {
  const r = getRow(index);
  const c = getCol(index);
  const boxR = Math.floor(r / 3) * 3;
  const boxC = Math.floor(c / 3) * 3;
  const peers = new Set<number>();

  for (let i = 0; i < 9; i++) {
    peers.add(r * 9 + i);
    peers.add(i * 9 + c);
  }
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      peers.add((boxR + dr) * 9 + (boxC + dc));
    }
  }
  peers.delete(index);
  return Array.from(peers);
}

export function isValidPlacement(grid: number[], index: number, value: number): boolean {
  if (value < 1 || value > 9) return false;
  const r = getRow(index);
  const c = getCol(index);
  const boxR = Math.floor(r / 3) * 3;
  const boxC = Math.floor(c / 3) * 3;

  for (let i = 0; i < 9; i++) {
    if (grid[r * 9 + i] === value && r * 9 + i !== index) return false;
    if (grid[i * 9 + c] === value && i * 9 + c !== index) return false;
  }
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      const idx = (boxR + dr) * 9 + (boxC + dc);
      if (grid[idx] === value && idx !== index) return false;
    }
  }
  return true;
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Finds best empty cell using Minimum Remaining Values (MRV) heuristic */
function findBestEmptyCell(grid: number[]): { index: number; candidates: number[] } | null {
  let bestIndex = -1;
  let bestCandidates: number[] = [];

  for (let i = 0; i < CELL_COUNT; i++) {
    if (grid[i] !== 0) continue;
    const candidates: number[] = [];
    for (let d = 1; d <= 9; d++) {
      if (isValidPlacement(grid, i, d)) {
        candidates.push(d);
      }
    }
    if (candidates.length === 0) {
      return { index: i, candidates: [] };
    }
    if (bestIndex === -1 || candidates.length < bestCandidates.length) {
      bestIndex = i;
      bestCandidates = candidates;
      if (candidates.length === 1) break;
    }
  }

  return bestIndex === -1 ? null : { index: bestIndex, candidates: bestCandidates };
}

/** Solves a Sudoku grid and returns the solved grid or null */
export function solveSudoku(puzzle: number[], rand?: () => number): number[] | null {
  const grid = [...puzzle];

  function backtrack(): boolean {
    const next = findBestEmptyCell(grid);
    if (!next) return true;
    if (next.candidates.length === 0) return false;

    const order = rand ? shuffle(next.candidates, rand) : next.candidates;
    for (const val of order) {
      grid[next.index] = val;
      if (backtrack()) return true;
      grid[next.index] = 0;
    }
    return false;
  }

  return backtrack() ? grid : null;
}

/** Counts solutions up to `limit` (default 2) to guarantee puzzle uniqueness */
export function countSolutions(puzzle: number[], limit = 2): number {
  const grid = [...puzzle];
  let count = 0;

  function backtrack(): void {
    if (count >= limit) return;
    const next = findBestEmptyCell(grid);
    if (!next) {
      count++;
      return;
    }
    if (next.candidates.length === 0) return;

    for (const val of next.candidates) {
      grid[next.index] = val;
      backtrack();
      if (count >= limit) {
        grid[next.index] = 0;
        return;
      }
      grid[next.index] = 0;
    }
  }

  backtrack();
  return count;
}

/** Generates a full valid solved Sudoku board deterministically from PRNG */
export function generateCompleteBoard(rand: () => number): number[] {
  const grid = new Array<number>(CELL_COUNT).fill(0);

  // Fill diagonal 3x3 boxes independently first for maximum speed and variety
  for (let box = 0; box < 3; box++) {
    const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rand);
    let k = 0;
    for (let r = box * 3; r < box * 3 + 3; r++) {
      for (let c = box * 3; c < box * 3 + 3; c++) {
        grid[r * 9 + c] = digits[k++];
      }
    }
  }

  const solved = solveSudoku(grid, rand);
  if (!solved) {
    throw new Error('Failed to generate a valid Sudoku board');
  }
  return solved;
}

/** Generates a uniquely solvable Sudoku puzzle for the given difficulty and seed */
export function generatePuzzle(
  difficulty: Difficulty,
  seed: number = Math.floor(Math.random() * 1_000_000_000)
): { puzzle: number[]; solution: number[]; seed: number } {
  const rand = createSeededRandom(seed);
  const solution = generateCompleteBoard(rand);
  const puzzle = [...solution];
  const targetClues = DIFFICULTY_META[difficulty].clues;

  // Symmetric pair removal keeps puzzles aesthetically pleasing and comic-balanced
  const indices = shuffle(
    Array.from({ length: 41 }, (_, i) => i),
    rand
  );
  let remaining = CELL_COUNT;

  for (const idx of indices) {
    if (remaining <= targetClues) break;
    const mirror = CELL_COUNT - 1 - idx;
    const positions = idx === mirror ? [idx] : [idx, mirror];
    const saved = positions.map((p) => puzzle[p]);

    if (saved.every((v) => v === 0)) continue;
    positions.forEach((p) => {
      puzzle[p] = 0;
    });

    if (countSolutions(puzzle, 2) !== 1) {
      positions.forEach((p, i) => {
        puzzle[p] = saved[i];
      });
    } else {
      remaining -= positions.length;
    }
  }

  // Fallback single-cell removal pass if symmetric pass stayed slightly above target
  if (remaining > targetClues + 2) {
    const extras = shuffle(
      Array.from({ length: CELL_COUNT }, (_, i) => i).filter((i) => puzzle[i] !== 0),
      rand
    );
    for (const idx of extras) {
      if (remaining <= targetClues) break;
      const saved = puzzle[idx];
      puzzle[idx] = 0;
      if (countSolutions(puzzle, 2) !== 1) {
        puzzle[idx] = saved;
      } else {
        remaining--;
      }
    }
  }

  return { puzzle, solution, seed };
}

export function createEmptyNotes(): number[][] {
  return Array.from({ length: CELL_COUNT }, () => []);
}

export function createNewBoardState(
  difficulty: Difficulty,
  options?: { isDaily?: boolean; dailyKey?: string; seed?: number; mistakeLimitEnabled?: boolean }
): SudokuBoardState {
  const isDaily = options?.isDaily ?? false;
  const dailyKey = isDaily ? (options?.dailyKey ?? getDailyChallengeKey()) : undefined;
  const actualDifficulty: Difficulty = isDaily ? 'hard' : difficulty;
  const seed = isDaily
    ? hashStringToSeed(`koma-sudoku-daily-${dailyKey}`)
    : (options?.seed ?? Math.floor(Math.random() * 1_000_000_000));

  const { puzzle, solution } = generatePuzzle(actualDifficulty, seed);

  return {
    puzzle,
    solution,
    values: [...puzzle],
    notes: createEmptyNotes(),
    difficulty: actualDifficulty,
    isDaily,
    dailyKey,
    seed,
    mistakes: 0,
    maxMistakes: options?.mistakeLimitEnabled === false ? 999 : 3,
    hintsUsed: 0,
    score: 0,
    combo: 0,
    elapsedSeconds: 0,
    notesUsedCount: 0,
    createdAt: new Date().toISOString(),
  };
}

export function snapshotBoard(board: SudokuBoardState): HistorySnapshot {
  return {
    values: [...board.values],
    notes: board.notes.map((n) => [...n]),
    mistakes: board.mistakes,
    score: board.score,
    combo: board.combo,
  };
}

/** Returns valid candidate digits for every empty cell on the board */
export function computeAllCandidates(values: number[]): number[][] {
  return values.map((val, idx) => {
    if (val !== 0) return [];
    const candidates: number[] = [];
    for (let d = 1; d <= 9; d++) {
      if (isValidPlacement(values, idx, d)) {
        candidates.push(d);
      }
    }
    return candidates;
  });
}

/** Removes digit `value` from notes of all peer cells (same row, col, box) */
export function clearPeerNotes(notes: number[][], index: number, value: number): number[][] {
  const peers = new Set(getPeerIndices(index));
  return notes.map((cellNotes, idx) => {
    if (!peers.has(idx) && idx !== index) return cellNotes;
    if (idx === index) return [];
    return cellNotes.filter((n) => n !== value);
  });
}

/** Returns set of cell indices that violate row/col/box uniqueness or differ from solution */
export function findConflicts(values: number[], solution?: number[]): Set<number> {
  const conflicts = new Set<number>();

  for (let i = 0; i < CELL_COUNT; i++) {
    const val = values[i];
    if (val === 0) continue;

    if (solution && solution[i] !== val) {
      conflicts.add(i);
    }

    const r = getRow(i);
    const c = getCol(i);
    const boxR = Math.floor(r / 3) * 3;
    const boxC = Math.floor(c / 3) * 3;

    for (let k = 0; k < 9; k++) {
      const ri = r * 9 + k;
      if (ri !== i && values[ri] === val) {
        conflicts.add(i);
        conflicts.add(ri);
      }
      const ci = k * 9 + c;
      if (ci !== i && values[ci] === val) {
        conflicts.add(i);
        conflicts.add(ci);
      }
    }

    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        const bi = (boxR + dr) * 9 + (boxC + dc);
        if (bi !== i && values[bi] === val) {
          conflicts.add(i);
          conflicts.add(bi);
        }
      }
    }
  }

  return conflicts;
}

/** Returns remaining count (0..9) for each digit 1..9 relative to the solution */
export function countRemainingDigits(values: number[], solution: number[]): Record<number, number> {
  const remaining: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  for (let i = 0; i < CELL_COUNT; i++) {
    const target = solution[i];
    if (values[i] !== target) {
      remaining[target]++;
    }
  }
  return remaining;
}

export function countEmptyCells(values: number[]): number {
  return values.filter((v) => v === 0).length;
}

export function isBoardSolved(values: number[], solution: number[]): boolean {
  for (let i = 0; i < CELL_COUNT; i++) {
    if (values[i] !== solution[i]) return false;
  }
  return true;
}

/** Checks if placing a digit completes its row, col, or 3x3 box */
export function getCompletedUnitsForMove(
  values: number[],
  solution: number[],
  index: number
): { row: boolean; col: boolean; box: boolean; completedIndices: number[] } {
  const r = getRow(index);
  const c = getCol(index);
  const boxR = Math.floor(r / 3) * 3;
  const boxC = Math.floor(c / 3) * 3;

  const rowIdx = Array.from({ length: 9 }, (_, i) => r * 9 + i);
  const colIdx = Array.from({ length: 9 }, (_, i) => i * 9 + c);
  const boxIdx: number[] = [];
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      boxIdx.push((boxR + dr) * 9 + (boxC + dc));
    }
  }

  const rowDone = rowIdx.every((i) => values[i] === solution[i]);
  const colDone = colIdx.every((i) => values[i] === solution[i]);
  const boxDone = boxIdx.every((i) => values[i] === solution[i]);

  const completed = new Set<number>();
  if (rowDone) rowIdx.forEach((i) => completed.add(i));
  if (colDone) colIdx.forEach((i) => completed.add(i));
  if (boxDone) boxIdx.forEach((i) => completed.add(i));

  return { row: rowDone, col: colDone, box: boxDone, completedIndices: Array.from(completed) };
}

/** Multi-tier smart hint analyzer: finds Naked Singles, Hidden Singles, or logical reveal */
export function findSmartHint(values: number[], solution: number[]): SmartHint | null {
  const emptyIndices: number[] = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    if (values[i] === 0 || values[i] !== solution[i]) {
      emptyIndices.push(i);
    }
  }
  if (emptyIndices.length === 0) return null;

  const candidates = computeAllCandidates(values);

  // Tier 1: Naked Single (cell with only 1 legal candidate)
  for (const idx of emptyIndices) {
    if (values[idx] === 0 && candidates[idx].length === 1) {
      const val = candidates[idx][0];
      const r = getRow(idx);
      const c = getCol(idx);
      return {
        index: idx,
        row: r,
        col: c,
        value: val,
        technique: 'naked_single',
        title: 'Ô duy nhất (Naked Single)',
        explanation: `Tại hàng ${r + 1}, cột ${c + 1}, chỉ còn duy nhất số ${val} không bị trùng với hàng, cột hay khối 3×3.`,
        relatedIndices: getPeerIndices(idx),
      };
    }
  }

  // Tier 2: Hidden Single in Row
  for (let r = 0; r < 9; r++) {
    const rowIndices = Array.from({ length: 9 }, (_, c) => r * 9 + c);
    for (let d = 1; d <= 9; d++) {
      if (rowIndices.some((i) => values[i] === d)) continue;
      const spots = rowIndices.filter((i) => values[i] === 0 && candidates[i].includes(d));
      if (spots.length === 1) {
        const idx = spots[0];
        return {
          index: idx,
          row: r,
          col: getCol(idx),
          value: d,
          technique: 'hidden_single_row',
          title: 'Vị trí ẩn theo hàng',
          explanation: `Trong hàng ${r + 1}, số ${d} chỉ có thể đứng ở cột ${getCol(idx) + 1}.`,
          relatedIndices: rowIndices,
        };
      }
    }
  }

  // Tier 3: Hidden Single in Column
  for (let c = 0; c < 9; c++) {
    const colIndices = Array.from({ length: 9 }, (_, r) => r * 9 + c);
    for (let d = 1; d <= 9; d++) {
      if (colIndices.some((i) => values[i] === d)) continue;
      const spots = colIndices.filter((i) => values[i] === 0 && candidates[i].includes(d));
      if (spots.length === 1) {
        const idx = spots[0];
        return {
          index: idx,
          row: getRow(idx),
          col: c,
          value: d,
          technique: 'hidden_single_col',
          title: 'Vị trí ẩn theo cột',
          explanation: `Trong cột ${c + 1}, số ${d} chỉ có thể đứng ở hàng ${getRow(idx) + 1}.`,
          relatedIndices: colIndices,
        };
      }
    }
  }

  // Tier 4: Hidden Single in 3x3 Box
  for (let box = 0; box < 9; box++) {
    const boxR = Math.floor(box / 3) * 3;
    const boxC = (box % 3) * 3;
    const boxIndices: number[] = [];
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        boxIndices.push((boxR + dr) * 9 + (boxC + dc));
      }
    }
    for (let d = 1; d <= 9; d++) {
      if (boxIndices.some((i) => values[i] === d)) continue;
      const spots = boxIndices.filter((i) => values[i] === 0 && candidates[i].includes(d));
      if (spots.length === 1) {
        const idx = spots[0];
        return {
          index: idx,
          row: getRow(idx),
          col: getCol(idx),
          value: d,
          technique: 'hidden_single_box',
          title: 'Vị trí ẩn theo khối 3×3',
          explanation: `Trong khối 3×3 số ${box + 1}, số ${d} chỉ còn một vị trí hợp lệ tại hàng ${getRow(idx) + 1}, cột ${getCol(idx) + 1}.`,
          relatedIndices: boxIndices,
        };
      }
    }
  }

  // Tier 5: Direct logical reveal (cell with fewest candidates, preferring empty cells)
  const sorted = [...emptyIndices].sort((a, b) => {
    const lenA = candidates[a].length || 10;
    const lenB = candidates[b].length || 10;
    return lenA - lenB;
  });
  const target = sorted[0];
  const r = getRow(target);
  const c = getCol(target);
  const val = solution[target];
  return {
    index: target,
    row: r,
    col: c,
    value: val,
    technique: 'reveal',
    title: 'Nước đi gợi ý',
    explanation: `Điền số ${val} vào hàng ${r + 1}, cột ${c + 1} để mở ra bước suy luận tiếp theo.`,
    relatedIndices: getPeerIndices(target),
  };
}

export function calculateMoveScore(difficulty: Difficulty, combo: number, usedHint: boolean): number {
  const base = 50 * DIFFICULTY_META[difficulty].scoreMultiplier;
  const comboBonus = Math.min(combo, 8) * 15;
  const raw = Math.round(base + comboBonus);
  return usedHint ? Math.max(10, Math.round(raw * 0.25)) : raw;
}

export function calculateVictoryBonus(
  difficulty: Difficulty,
  elapsedSeconds: number,
  mistakes: number,
  hintsUsed: number
): number {
  const meta = DIFFICULTY_META[difficulty];
  const speedRatio = Math.max(0, 1 - elapsedSeconds / (meta.parTimeSeconds * 1.5));
  const speedBonus = Math.round(speedRatio * 500 * meta.scoreMultiplier);
  const perfectBonus = mistakes === 0 ? Math.round(300 * meta.scoreMultiplier) : 0;
  const noHintBonus = hintsUsed === 0 ? Math.round(200 * meta.scoreMultiplier) : 0;
  return speedBonus + perfectBonus + noHintBonus;
}

export function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}
