import type { AchievementDef, GameStats, RunResult, UnlockedAchievement } from './types';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_win',
    title: 'Chương Mở Đầu',
    description: 'Hoàn thành ván Sudoku đầu tiên của bạn.',
    category: 'milestone',
    target: 1,
    icon: 'star',
  },
  {
    id: 'five_wins',
    title: 'Chiến Binh Logic',
    description: 'Giành chiến thắng tổng cộng 5 ván Sudoku.',
    category: 'milestone',
    target: 5,
    icon: 'award',
  },
  {
    id: 'twenty_wins',
    title: 'Bậc Thầy Bàn Cờ',
    description: 'Chinh phục thành công 20 ván Sudoku.',
    category: 'milestone',
    target: 20,
    icon: 'crown',
  },
  {
    id: 'perfect_game',
    title: 'Không Tì Vết',
    description: 'Thắng 1 ván đấu mà không mắc bất kỳ lỗi nào.',
    category: 'skill',
    target: 1,
    icon: 'shield',
  },
  {
    id: 'no_hint_master',
    title: 'Độc Lập Tác Chiến',
    description: 'Hoàn thành ván đấu mà không sử dụng gợi ý.',
    category: 'skill',
    target: 1,
    icon: 'brain',
  },
  {
    id: 'streak_3',
    title: 'Chuỗi Bất Bại',
    description: 'Đạt chuỗi 3 trận thắng liên tiếp.',
    category: 'milestone',
    target: 3,
    icon: 'flame',
  },
  {
    id: 'speed_demon',
    title: 'Tia Chớp Sumi',
    description: 'Hoàn thành 1 ván mức Dễ dưới 3 phút.',
    category: 'speed',
    target: 1,
    icon: 'zap',
  },
  {
    id: 'medium_breaker',
    title: 'Phá Giải Trung Cấp',
    description: 'Hoàn thành ván mức Trung bình dưới 7 phút.',
    category: 'speed',
    target: 1,
    icon: 'clock',
  },
  {
    id: 'hard_conqueror',
    title: 'Ý Chí Thép',
    description: 'Giành chiến thắng ở mức độ Khó.',
    category: 'skill',
    target: 1,
    icon: 'target',
  },
  {
    id: 'expert_slayer',
    title: 'Huyền Thoại Manga',
    description: 'Chinh phục màn chơi Chuyên gia hoặc Siêu cấp.',
    category: 'skill',
    target: 1,
    icon: 'sparkles',
  },
  {
    id: 'note_tactician',
    title: 'Bút Chì Chiến Thuật',
    description: 'Ghi chú tổng cộng 25 lượt trong các ván đấu.',
    category: 'milestone',
    target: 25,
    icon: 'pencil',
  },
  {
    id: 'daily_hero',
    title: 'Nhiệm Vụ Hằng Ngày',
    description: 'Hoàn thành 1 thử thách Sudoku hằng ngày.',
    category: 'daily',
    target: 1,
    icon: 'calendar',
  },
];

export function getAchievementProgress(
  def: AchievementDef,
  stats: GameStats,
  unlockedMap: Record<string, UnlockedAchievement>
): number {
  if (unlockedMap[def.id]) return def.target;

  switch (def.id) {
    case 'first_win':
    case 'five_wins':
    case 'twenty_wins':
      return Math.min(def.target, stats.totalWon);
    case 'perfect_game':
      return Math.min(def.target, stats.totalPerfectWins);
    case 'streak_3':
      return Math.min(def.target, stats.bestStreak);
    case 'hard_conqueror':
      return Math.min(def.target, stats.byDifficulty.hard.won);
    case 'expert_slayer':
      return Math.min(def.target, stats.byDifficulty.expert.won + stats.byDifficulty.master.won);
    case 'note_tactician':
      return Math.min(def.target, stats.totalNotesPlaced);
    case 'daily_hero':
      return Math.min(def.target, stats.dailyCompletedKeys.length);
    case 'speed_demon':
      return stats.byDifficulty.easy.bestTimeSeconds !== null && stats.byDifficulty.easy.bestTimeSeconds <= 180
        ? 1
        : 0;
    case 'medium_breaker':
      return stats.byDifficulty.medium.bestTimeSeconds !== null &&
        stats.byDifficulty.medium.bestTimeSeconds <= 420
        ? 1
        : 0;
    case 'no_hint_master':
      return stats.recentMatches.some((m) => m.won && m.hintsUsed === 0) ? 1 : 0;
    default:
      return 0;
  }
}

/** Evaluates which achievements newly unlock after a completed run or note milestone */
export function evaluateNewUnlocks(
  stats: GameStats,
  existingUnlocked: UnlockedAchievement[],
  lastRun?: RunResult
): UnlockedAchievement[] {
  const unlockedIds = new Set(existingUnlocked.map((u) => u.id));
  const newlyUnlocked: UnlockedAchievement[] = [];
  const now = new Date().toISOString();

  const tryUnlock = (id: string, condition: boolean) => {
    if (condition && !unlockedIds.has(id)) {
      unlockedIds.add(id);
      newlyUnlocked.push({ id, unlockedAt: now });
    }
  };

  tryUnlock('first_win', stats.totalWon >= 1);
  tryUnlock('five_wins', stats.totalWon >= 5);
  tryUnlock('twenty_wins', stats.totalWon >= 20);
  tryUnlock('perfect_game', stats.totalPerfectWins >= 1 || (!!lastRun?.won && lastRun.mistakes === 0));
  tryUnlock(
    'no_hint_master',
    (!!lastRun?.won && lastRun.hintsUsed === 0) || stats.recentMatches.some((m) => m.won && m.hintsUsed === 0)
  );
  tryUnlock('streak_3', stats.bestStreak >= 3);
  tryUnlock(
    'speed_demon',
    (stats.byDifficulty.easy.bestTimeSeconds !== null && stats.byDifficulty.easy.bestTimeSeconds <= 180) ||
      (!!lastRun?.won && lastRun.difficulty === 'easy' && lastRun.timeSeconds <= 180)
  );
  tryUnlock(
    'medium_breaker',
    (stats.byDifficulty.medium.bestTimeSeconds !== null && stats.byDifficulty.medium.bestTimeSeconds <= 420) ||
      (!!lastRun?.won && lastRun.difficulty === 'medium' && lastRun.timeSeconds <= 420)
  );
  tryUnlock('hard_conqueror', stats.byDifficulty.hard.won >= 1);
  tryUnlock('expert_slayer', stats.byDifficulty.expert.won + stats.byDifficulty.master.won >= 1);
  tryUnlock('note_tactician', stats.totalNotesPlaced >= 25);
  tryUnlock('daily_hero', stats.dailyCompletedKeys.length >= 1);

  return newlyUnlocked;
}
