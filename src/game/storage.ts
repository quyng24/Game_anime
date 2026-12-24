import {
  DIFFICULTY_ORDER,
  type Difficulty,
  type DifficultyStats,
  type GameStats,
  type MatchRecord,
  type PlayerPreferences,
  type SavedGameState,
  type UnlockedAchievement,
} from './types';

const STORAGE_KEYS = {
  savedGame: 'koma_arcade_sudoku_save_v1',
  stats: 'koma_arcade_sudoku_stats_v1',
  achievements: 'koma_arcade_sudoku_achievements_v1',
  preferences: 'koma_arcade_sudoku_prefs_v1',
} as const;

function createEmptyDifficultyStats(): DifficultyStats {
  return {
    played: 0,
    won: 0,
    bestTimeSeconds: null,
    totalWinTimeSeconds: 0,
    perfectWins: 0,
  };
}

export function createEmptyStats(): GameStats {
  const byDifficulty = {} as Record<Difficulty, DifficultyStats>;
  for (const d of DIFFICULTY_ORDER) {
    byDifficulty[d] = createEmptyDifficultyStats();
  }
  return {
    totalPlayed: 0,
    totalWon: 0,
    currentStreak: 0,
    bestStreak: 0,
    totalTimeSeconds: 0,
    totalPerfectWins: 0,
    totalHintsUsed: 0,
    totalNotesPlaced: 0,
    dailyCompletedKeys: [],
    byDifficulty,
    recentMatches: [],
  };
}

export const DEFAULT_PREFERENCES: PlayerPreferences = {
  muted: false,
  mistakeLimitEnabled: true,
  autoRemoveNotes: true,
  highlightSameDigits: true,
  fastInputMode: false,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors silently
  }
}

function safeRemove(key: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export function loadSavedGame(): SavedGameState | null {
  const saved = safeRead<SavedGameState | null>(STORAGE_KEYS.savedGame, null);
  if (
    !saved ||
    !saved.board ||
    !Array.isArray(saved.board.puzzle) ||
    saved.board.puzzle.length !== 81 ||
    !Array.isArray(saved.board.solution) ||
    saved.board.solution.length !== 81
  ) {
    return null;
  }
  return saved;
}

export function saveGameState(state: SavedGameState): void {
  safeWrite(STORAGE_KEYS.savedGame, state);
}

export function clearSavedGame(): void {
  safeRemove(STORAGE_KEYS.savedGame);
}

export function loadStats(): GameStats {
  const base = createEmptyStats();
  const parsed = safeRead<Partial<GameStats> | null>(STORAGE_KEYS.stats, null);
  if (!parsed) return base;

  const byDifficulty = { ...base.byDifficulty };
  if (parsed.byDifficulty) {
    for (const d of DIFFICULTY_ORDER) {
      byDifficulty[d] = {
        ...createEmptyDifficultyStats(),
        ...(parsed.byDifficulty[d] ?? {}),
      };
    }
  }

  return {
    ...base,
    ...parsed,
    byDifficulty,
    dailyCompletedKeys: Array.isArray(parsed.dailyCompletedKeys) ? parsed.dailyCompletedKeys : [],
    recentMatches: Array.isArray(parsed.recentMatches) ? parsed.recentMatches : [],
  };
}

export function saveStats(stats: GameStats): void {
  safeWrite(STORAGE_KEYS.stats, stats);
}

export function resetStats(): GameStats {
  const fresh = createEmptyStats();
  saveStats(fresh);
  return fresh;
}

export function recordMatchResult(
  prev: GameStats,
  record: {
    difficulty: Difficulty;
    isDaily: boolean;
    dailyKey?: string;
    won: boolean;
    timeSeconds: number;
    mistakes: number;
    hintsUsed: number;
    score: number;
  }
): { stats: GameStats; isNewBestTime: boolean } {
  const next: GameStats = {
    ...prev,
    byDifficulty: { ...prev.byDifficulty },
    dailyCompletedKeys: [...prev.dailyCompletedKeys],
    recentMatches: [...prev.recentMatches],
  };

  const diffStats = { ...next.byDifficulty[record.difficulty] };
  diffStats.played += 1;
  next.totalPlayed += 1;
  next.totalTimeSeconds += Math.max(0, Math.round(record.timeSeconds));
  next.totalHintsUsed += record.hintsUsed;

  let isNewBestTime = false;

  if (record.won) {
    diffStats.won += 1;
    diffStats.totalWinTimeSeconds += Math.max(0, Math.round(record.timeSeconds));
    next.totalWon += 1;
    next.currentStreak += 1;
    next.bestStreak = Math.max(next.bestStreak, next.currentStreak);

    if (record.mistakes === 0) {
      diffStats.perfectWins += 1;
      next.totalPerfectWins += 1;
    }

    if (diffStats.bestTimeSeconds === null || record.timeSeconds < diffStats.bestTimeSeconds) {
      diffStats.bestTimeSeconds = Math.max(1, Math.round(record.timeSeconds));
      isNewBestTime = true;
    }

    if (record.isDaily && record.dailyKey && !next.dailyCompletedKeys.includes(record.dailyKey)) {
      next.dailyCompletedKeys.push(record.dailyKey);
    }
  } else {
    next.currentStreak = 0;
  }

  next.byDifficulty[record.difficulty] = diffStats;

  const entry: MatchRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: new Date().toISOString(),
    difficulty: record.difficulty,
    isDaily: record.isDaily,
    won: record.won,
    timeSeconds: Math.max(0, Math.round(record.timeSeconds)),
    mistakes: record.mistakes,
    hintsUsed: record.hintsUsed,
    score: record.score,
  };

  next.recentMatches = [entry, ...next.recentMatches].slice(0, 15);
  return { stats: next, isNewBestTime };
}

export function loadAchievements(): UnlockedAchievement[] {
  const data = safeRead<UnlockedAchievement[]>(STORAGE_KEYS.achievements, []);
  return Array.isArray(data) ? data : [];
}

export function saveAchievements(items: UnlockedAchievement[]): void {
  safeWrite(STORAGE_KEYS.achievements, items);
}

export function resetAchievements(): UnlockedAchievement[] {
  saveAchievements([]);
  return [];
}

export function loadPreferences(): PlayerPreferences {
  const saved = safeRead<Partial<PlayerPreferences> | null>(STORAGE_KEYS.preferences, null);
  return {
    ...DEFAULT_PREFERENCES,
    ...(saved ?? {}),
  };
}

export function savePreferences(prefs: PlayerPreferences): void {
  safeWrite(STORAGE_KEYS.preferences, prefs);
}
