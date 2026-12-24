import { useState } from 'react';
import {
  BarChart3,
  Calendar,
  Keyboard,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GAMES_CATALOG, HERO_ARTWORK, type HubGameItem } from '../data/gamesCatalog';
import { formatTime, getDailyChallengeKey } from '../game/sudokuEngine';
import {
  DIFFICULTY_META,
  DIFFICULTY_ORDER,
  type Difficulty,
  type GameStats,
  type SavedGameState,
} from '../game/types';
import { MangaLogo } from './MangaLogo';

interface HubScreenProps {
  stats: GameStats;
  unlockedCount: number;
  totalAchievements: number;
  savedGame: SavedGameState | null;
  muted: boolean;
  onStartSudoku: (difficulty: Difficulty, isDaily?: boolean) => void;
  onResumeSudoku: () => void;
  onOpenStats: () => void;
  onOpenAchievements: () => void;
  onOpenShortcuts: () => void;
  onToggleMute: () => void;
  onSelectUpcoming: (game: HubGameItem) => void;
}

export function HubScreen({
  stats,
  unlockedCount,
  totalAchievements,
  savedGame,
  muted,
  onStartSudoku,
  onResumeSudoku,
  onOpenStats,
  onOpenAchievements,
  onOpenShortcuts,
  onToggleMute,
  onSelectUpcoming,
}: HubScreenProps) {
  const [selectedDiff, setSelectedDiff] = useState<Difficulty>('medium');
  const [heroLoaded, setHeroLoaded] = useState(true);
  const dailyKey = getDailyChallengeKey();
  const dailyDone = stats.dailyCompletedKeys.includes(dailyKey);

  return (
    <div className="min-h-screen manga-paper-bg text-[#14141F] flex flex-col">
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex-1 flex flex-col gap-5">
        {/* Compact Utility Bar (single-row comic strip, zero marketing clutter) */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <MangaLogo compact />

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenStats}
              className="comic-btn bg-[#FFFDF7] px-3 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              aria-label="Mở bảng thống kê"
            >
              <BarChart3 className="w-4 h-4 text-[#2B3A67]" />
              <span className="hidden sm:inline">Thống kê</span>
            </button>
            <button
              type="button"
              onClick={onOpenAchievements}
              className="comic-btn bg-[#FFFDF7] px-3 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              aria-label="Mở bảng thành tích"
            >
              <Trophy className="w-4 h-4 text-[#E63946]" />
              <span className="hidden sm:inline">Thành tích</span>
              <span className="font-num text-[11px] text-[#4B4F63]">
                {unlockedCount}/{totalAchievements}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenShortcuts}
              className="comic-btn bg-[#FFFDF7] px-3 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              aria-label="Mở bảng phím tắt"
            >
              <Keyboard className="w-4 h-4 text-[#14141F]" />
              <span className="hidden md:inline">Phím tắt</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="comic-btn bg-[#FFFDF7] p-2 rounded-lg text-[#14141F] shrink-0"
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              title={muted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Hero Stage: Illustrated Anime Manga Key-Art Backdrop with left negative space lockup */}
        <section className="comic-panel-lg rounded-2xl overflow-hidden relative bg-[#FBF7EE] min-h-[295px] sm:min-h-[325px] flex items-center">
          {/* Background key art aligned right so left 40% stays calm cream paper */}
          <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
            {heroLoaded ? (
              <img
                src={HERO_ARTWORK}
                alt="Minh họa anime góc bàn vẽ truyện tranh nhìn ra Tokyo"
                referrerPolicy="no-referrer"
                onError={() => setHeroLoaded(false)}
                className="w-full h-full object-cover object-right opacity-95"
              />
            ) : (
              <div className="w-full h-full manga-halftone-accent bg-[#FBF7EE]" />
            )}
            {/* Measured cream scrim on left so typography always keeps >= 4.5:1 contrast across viewports */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#FBF7EE] via-[#FBF7EE]/92 to-[#FBF7EE]/10 sm:to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#FBF7EE]/90 via-transparent to-transparent sm:hidden" />
          </div>

          {/* Left Focal Lockup & Primary Actions */}
          <div className="relative z-10 w-full lg:w-[58%] p-5 sm:p-7 flex flex-col items-start gap-3">
            <MangaLogo />

            <p className="text-sm sm:text-base font-medium text-[#2B3A67] max-w-md leading-relaxed">
              Kho game giải trí phong cách truyện tranh anime. Mở màn với{' '}
              <strong className="font-extrabold text-[#14141F]">Sudoku Manga</strong> — đầy đủ
              thống kê, thành tích, thử thách hằng ngày và phím tắt mượt mà trên cả máy tính lẫn
              điện thoại.
            </p>

            {/* Quick Difficulty Selector */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Chọn độ khó nhanh">
              {DIFFICULTY_ORDER.map((diff) => {
                const active = selectedDiff === diff;
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setSelectedDiff(diff)}
                    className={`px-3 py-1.5 text-xs font-extrabold rounded-lg border-2 border-[#14141F] cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#2B3A67] text-[#FFFDF7] shadow-[2px_2px_0px_#14141F]'
                        : 'bg-[#FFFDF7] text-[#14141F] hover:bg-[#FFF4CC]'
                    }`}
                  >
                    {DIFFICULTY_META[diff].label}
                  </button>
                );
              })}
            </div>

            {/* Primary CTA Cluster (<= 3 crisp actions) */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                data-start="true"
                onClick={() => onStartSudoku(selectedDiff, false)}
                className="comic-btn bg-[#E63946] text-[#FFFDF7] px-6 py-3 rounded-xl text-base font-extrabold inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-current" />
                Chơi Sudoku
              </button>

              {savedGame && (
                <button
                  type="button"
                  onClick={onResumeSudoku}
                  className="comic-btn bg-[#FFF4CC] text-[#14141F] px-4 py-3 rounded-xl text-sm font-extrabold inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  Tiếp tục ({DIFFICULTY_META[savedGame.board.difficulty].shortLabel} ·{' '}
                  <span className="font-num">{formatTime(savedGame.board.elapsedSeconds)}</span>)
                </button>
              )}

              <button
                type="button"
                onClick={() => onStartSudoku('hard', true)}
                className="comic-btn bg-[#FFFDF7] text-[#14141F] px-4 py-3 rounded-xl text-sm font-extrabold inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Calendar className="w-4 h-4 text-[#E63946]" />
                {dailyDone ? 'Hôm nay: Đã xong' : 'Thử thách hôm nay'}
              </button>
            </div>

            {/* Quiet unboxed summary line */}
            <p className="text-xs font-semibold text-[#4B4F63] pt-1">
              Enter Bắt đầu <span aria-hidden="true">·</span> WASD / Mũi tên Di chuyển{' '}
              <span aria-hidden="true">·</span> 1–9 Điền số <span aria-hidden="true">·</span> N Ghi
              chú <span aria-hidden="true">·</span> H Gợi ý
            </p>
          </div>
        </section>

        {/* Manga Game Library Grid */}
        <section className="space-y-3" aria-label="Danh sách trò chơi trong kho">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#14141F] tracking-tight">
                Kho Game Truyện Tranh
              </h2>
              <p className="text-xs sm:text-sm text-[#4B4F63]">
                Đã thắng{' '}
                <strong className="font-num text-[#14141F]">{stats.totalWon}</strong> ván · Chuỗi
                hiện tại{' '}
                <strong className="font-num text-[#E63946]">{stats.currentStreak}</strong> · Thành
                tích{' '}
                <strong className="font-num text-[#14141F]">
                  {unlockedCount}/{totalAchievements}
                </strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
            {GAMES_CATALOG.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => {
                  if (game.playable) {
                    onStartSudoku(selectedDiff, false);
                  } else {
                    onSelectUpcoming(game);
                  }
                }}
                className={`comic-btn group rounded-xl overflow-hidden text-left flex flex-col bg-[#FFFDF7] ${
                  game.playable ? 'ring-2 ring-[#E63946] ring-offset-2 ring-offset-[#FBF7EE]' : 'opacity-90'
                }`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden border-b-[2.5px] border-[#14141F] bg-[#F3ECDC]">
                  <img
                    src={game.coverImage}
                    alt={`Bìa truyện ${game.title}`}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover transition-transform duration-200 group-hover:scale-105 ${
                      game.playable ? '' : 'grayscale-[25%]'
                    }`}
                  />
                  {!game.playable && (
                    <div className="absolute inset-0 bg-[#14141F]/18" aria-hidden="true" />
                  )}
                </div>

                <div className="p-3.5 flex-1 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#4B4F63] font-semibold">
                    <span>
                      {game.issueLabel} · {game.genre}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-[#14141F] leading-snug">
                    {game.title}
                  </h3>
                  <p className="text-xs text-[#4B4F63] leading-relaxed flex-1">
                    {game.description}
                  </p>
                  <div className="pt-2 flex items-center justify-between">
                    <span
                      className={`text-xs font-extrabold ${
                        game.playable ? 'text-[#E63946]' : 'text-[#2B3A67]'
                      }`}
                    >
                      {game.statusText} →
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
