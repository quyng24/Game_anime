export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert' | 'master';

export type AppScreen = 'title' | 'playing' | 'paused' | 'gameover';

export type ActiveModal = 'none' | 'stats' | 'achievements' | 'shortcuts' | 'newGame';

export type HintTechnique =
  | 'naked_single'
  | 'hidden_single_row'
  | 'hidden_single_col'
  | 'hidden_single_box'
  | 'reveal';

export interface SmartHint {
  index: number;
  row: number;
  col: number;
  value: number;
  technique: HintTechnique;
  title: string;
  explanation: string;
  relatedIndices: number[];
}

export interface SudokuBoardState {
  puzzle: number[]; // 81 initial clues (0 = empty)
  solution: number[]; // 81 solved values
  values: number[]; // 81 current values (0 = empty)
  notes: number[][]; // 81 arrays of candidate digits (1..9)
  difficulty: Difficulty;
  isDaily: boolean;
  dailyKey?: string;
  seed: number;
  mistakes: number;
  maxMistakes: number;
  hintsUsed: number;
  score: number;
  combo: number;
  elapsedSeconds: number;
  notesUsedCount: number;
  createdAt: string;
}

export interface HistorySnapshot {
  values: number[];
  notes: number[][];
  mistakes: number;
  score: number;
  combo: number;
}

export interface SavedGameState {
  board: SudokuBoardState;
  history: HistorySnapshot[];
  future: HistorySnapshot[];
}

export interface DifficultyStats {
  played: number;
  won: number;
  bestTimeSeconds: number | null;
  totalWinTimeSeconds: number;
  perfectWins: number;
}

export interface MatchRecord {
  id: string;
  date: string;
  difficulty: Difficulty;
  isDaily: boolean;
  won: boolean;
  timeSeconds: number;
  mistakes: number;
  hintsUsed: number;
  score: number;
}

export interface GameStats {
  totalPlayed: number;
  totalWon: number;
  currentStreak: number;
  bestStreak: number;
  totalTimeSeconds: number;
  totalPerfectWins: number;
  totalHintsUsed: number;
  totalNotesPlaced: number;
  dailyCompletedKeys: string[];
  byDifficulty: Record<Difficulty, DifficultyStats>;
  recentMatches: MatchRecord[];
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: 'milestone' | 'skill' | 'speed' | 'daily';
  target: number;
  icon: 'star' | 'zap' | 'shield' | 'flame' | 'brain' | 'crown' | 'calendar' | 'pencil' | 'clock' | 'target' | 'award' | 'sparkles';
}

export interface UnlockedAchievement {
  id: string;
  unlockedAt: string;
}

export interface PlayerPreferences {
  muted: boolean;
  mistakeLimitEnabled: boolean;
  autoRemoveNotes: boolean;
  highlightSameDigits: boolean;
  fastInputMode: boolean;
}

export interface RunResult {
  won: boolean;
  difficulty: Difficulty;
  isDaily: boolean;
  timeSeconds: number;
  score: number;
  mistakes: number;
  hintsUsed: number;
  isNewBestTime: boolean;
  newlyUnlockedIds: string[];
}

export interface ToastMessage {
  id: string;
  title: string;
  subtitle?: string;
  tone: 'accent' | 'success' | 'warning' | 'info';
}

export interface DifficultyMeta {
  id: Difficulty;
  label: string;
  shortLabel: string;
  clues: number;
  scoreMultiplier: number;
  parTimeSeconds: number;
  accent: string;
}

export const DIFFICULTY_META: Record<Difficulty, DifficultyMeta> = {
  easy: {
    id: 'easy',
    label: 'Dễ',
    shortLabel: 'Dễ',
    clues: 42,
    scoreMultiplier: 1,
    parTimeSeconds: 300,
    accent: '#1F9D6E',
  },
  medium: {
    id: 'medium',
    label: 'Trung bình',
    shortLabel: 'Vừa',
    clues: 35,
    scoreMultiplier: 1.5,
    parTimeSeconds: 480,
    accent: '#2B3A67',
  },
  hard: {
    id: 'hard',
    label: 'Khó',
    shortLabel: 'Khó',
    clues: 30,
    scoreMultiplier: 2,
    parTimeSeconds: 720,
    accent: '#D97706',
  },
  expert: {
    id: 'expert',
    label: 'Chuyên gia',
    shortLabel: 'C.Gia',
    clues: 26,
    scoreMultiplier: 3,
    parTimeSeconds: 1080,
    accent: '#E63946',
  },
  master: {
    id: 'master',
    label: 'Siêu cấp',
    shortLabel: 'Siêu',
    clues: 23,
    scoreMultiplier: 4,
    parTimeSeconds: 1500,
    accent: '#14141F',
  },
};

export const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard', 'expert', 'master'];
