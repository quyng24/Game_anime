import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMoveScore,
  calculateVictoryBonus,
  clearPeerNotes,
  computeAllCandidates,
  countEmptyCells,
  countRemainingDigits,
  countSolutions,
  createEmptyNotes,
  findConflicts,
  findSmartHint,
  formatTime,
  generatePuzzle,
  getCompletedUnitsForMove,
  hashStringToSeed,
  isBoardSolved,
  isValidPlacement,
  solveSudoku,
} from './sudokuEngine';
import { createEmptyStats, recordMatchResult } from './storage';
import { evaluateNewUnlocks, getAchievementProgress, ACHIEVEMENTS } from './achievements';
import { DIFFICULTY_META } from './types';

test('generatePuzzle produces valid uniquely solvable boards', () => {
  for (const diff of ['easy', 'medium', 'hard'] as const) {
    const { puzzle, solution } = generatePuzzle(diff, 123456);
    assert.equal(puzzle.length, 81);
    assert.equal(solution.length, 81);

    // Every given clue matches solution
    for (let i = 0; i < 81; i++) {
      if (puzzle[i] !== 0) {
        assert.equal(puzzle[i], solution[i]);
      }
      assert.ok(solution[i] >= 1 && solution[i] <= 9);
      assert.equal(isValidPlacement(solution, i, solution[i]), true);
    }

    assert.equal(countSolutions(puzzle, 2), 1, `Expected unique solution for ${diff}`);
    const solved = solveSudoku(puzzle);
    assert.deepEqual(solved, solution);
    const clues = 81 - countEmptyCells(puzzle);
    assert.ok(clues >= DIFFICULTY_META[diff].clues - 2 && clues <= DIFFICULTY_META[diff].clues + 6);
  }
});

test('daily challenge seed is deterministic for same date string', () => {
  const seedA = hashStringToSeed('koma-sudoku-daily-2026-12-23');
  const seedB = hashStringToSeed('koma-sudoku-daily-2026-12-23');
  const seedC = hashStringToSeed('koma-sudoku-daily-2026-12-24');

  assert.equal(seedA, seedB);
  assert.notEqual(seedA, seedC);

  const pA = generatePuzzle('hard', seedA);
  const pB = generatePuzzle('hard', seedB);
  assert.deepEqual(pA.puzzle, pB.puzzle);
  assert.deepEqual(pA.solution, pB.solution);
});

test('findConflicts highlights row, column, box duplicates and wrong entries', () => {
  const { puzzle, solution } = generatePuzzle('easy', 42);
  const values = [...puzzle];
  assert.equal(findConflicts(values, solution).size, 0);

  const emptyIdx = values.findIndex((v) => v === 0);
  const wrongVal = (solution[emptyIdx] % 9) + 1;
  values[emptyIdx] = wrongVal;
  const conflicts = findConflicts(values, solution);
  assert.ok(conflicts.has(emptyIdx));
});

test('clearPeerNotes removes placed value from same row, col, and 3x3 box', () => {
  const notes = createEmptyNotes();
  notes[0] = [1, 2, 5]; // target cell
  notes[4] = [2, 5, 8]; // same row
  notes[27] = [3, 5, 9]; // same col
  notes[10] = [5, 7]; // same box
  notes[80] = [5, 6]; // unrelated cell

  const next = clearPeerNotes(notes, 0, 5);
  assert.deepEqual(next[0], []);
  assert.deepEqual(next[4], [2, 8]);
  assert.deepEqual(next[27], [3, 9]);
  assert.deepEqual(next[10], [7]);
  assert.deepEqual(next[80], [5, 6]);
});

test('findSmartHint returns a legal move that matches the solution', () => {
  const { puzzle, solution } = generatePuzzle('medium', 999);
  const candidates = computeAllCandidates(puzzle);
  assert.equal(candidates.length, 81);

  const hint = findSmartHint(puzzle, solution);
  assert.ok(hint !== null);
  assert.equal(hint.value, solution[hint.index]);
  assert.ok(hint.title.length > 0);
  assert.ok(hint.explanation.length > 0);
});

test('countRemainingDigits and completed units work accurately', () => {
  const { puzzle, solution } = generatePuzzle('easy', 777);
  const remaining = countRemainingDigits(puzzle, solution);
  const totalRemaining = Object.values(remaining).reduce((a, b) => a + b, 0);
  assert.equal(totalRemaining, countEmptyCells(puzzle));

  // Complete a full row except one cell
  const values = [...solution];
  const lastIdx = 8; // row 0 col 8
  values[lastIdx] = 0;
  assert.equal(isBoardSolved(values, solution), false);
  values[lastIdx] = solution[lastIdx];
  const units = getCompletedUnitsForMove(values, solution, lastIdx);
  assert.equal(units.row, true);
  assert.equal(units.col, true);
  assert.equal(units.box, true);
  assert.equal(isBoardSolved(values, solution), true);
});

test('scoring and time formatting behave deterministically', () => {
  assert.ok(calculateMoveScore('expert', 3, false) > calculateMoveScore('easy', 1, false));
  assert.ok(calculateMoveScore('hard', 2, true) < calculateMoveScore('hard', 2, false));
  assert.ok(calculateVictoryBonus('easy', 120, 0, 0) > calculateVictoryBonus('easy', 900, 2, 3));

  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(125), '02:05');
  assert.equal(formatTime(3661), '1:01:01');
});

test('stats recording and achievement unlocking trigger properly', () => {
  let stats = createEmptyStats();
  stats.totalNotesPlaced = 25;

  const res1 = recordMatchResult(stats, {
    difficulty: 'easy',
    isDaily: true,
    dailyKey: '2026-12-23',
    won: true,
    timeSeconds: 140,
    mistakes: 0,
    hintsUsed: 0,
    score: 1200,
  });

  stats = res1.stats;
  assert.equal(stats.totalWon, 1);
  assert.equal(stats.totalPerfectWins, 1);
  assert.equal(stats.currentStreak, 1);
  assert.equal(res1.isNewBestTime, true);
  assert.deepEqual(stats.dailyCompletedKeys, ['2026-12-23']);

  const unlocks = evaluateNewUnlocks(stats, [], {
    won: true,
    difficulty: 'easy',
    isDaily: true,
    timeSeconds: 140,
    score: 1200,
    mistakes: 0,
    hintsUsed: 0,
    isNewBestTime: true,
    newlyUnlockedIds: [],
  });
  const ids = unlocks.map((u) => u.id);
  assert.ok(ids.includes('first_win'));
  assert.ok(ids.includes('perfect_game'));
  assert.ok(ids.includes('no_hint_master'));
  assert.ok(ids.includes('speed_demon'));
  assert.ok(ids.includes('note_tactician'));
  assert.ok(ids.includes('daily_hero'));

  const firstDef = ACHIEVEMENTS.find((a) => a.id === 'first_win')!;
  assert.equal(getAchievementProgress(firstDef, stats, {}), 1);
});
