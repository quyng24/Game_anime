import { useState } from 'react';
import { BarChart3, RotateCcw, X } from 'lucide-react';
import { formatTime } from '../game/sudokuEngine';
import { DIFFICULTY_META, DIFFICULTY_ORDER, type Difficulty, type GameStats } from '../game/types';

interface StatsModalProps {
  stats: GameStats;
  onResetStats: () => void;
  onClose: () => void;
}

export function StatsModal({ stats, onResetStats, onClose }: StatsModalProps) {
  const [selectedDiff, setSelectedDiff] = useState<'all' | Difficulty>('all');
  const [confirmReset, setConfirmReset] = useState(false);

  const activePlayed =
    selectedDiff === 'all' ? stats.totalPlayed : stats.byDifficulty[selectedDiff].played;
  const activeWon = selectedDiff === 'all' ? stats.totalWon : stats.byDifficulty[selectedDiff].won;
  const activePerfect =
    selectedDiff === 'all' ? stats.totalPerfectWins : stats.byDifficulty[selectedDiff].perfectWins;
  const activeWinRate = activePlayed > 0 ? Math.round((activeWon / activePlayed) * 100) : 0;

  const activeBestTime =
    selectedDiff === 'all'
      ? (() => {
          const times = DIFFICULTY_ORDER.map((d) => stats.byDifficulty[d].bestTimeSeconds).filter(
            (v): v is number => v !== null
          );
          return times.length > 0 ? Math.min(...times) : null;
        })()
      : stats.byDifficulty[selectedDiff].bestTimeSeconds;

  const activeAvgTime =
    selectedDiff === 'all'
      ? stats.totalWon > 0
        ? Math.round(stats.totalTimeSeconds / stats.totalWon)
        : null
      : activeWon > 0
        ? Math.round(stats.byDifficulty[selectedDiff].totalWinTimeSeconds / activeWon)
        : null;

  const filteredMatches =
    selectedDiff === 'all'
      ? stats.recentMatches
      : stats.recentMatches.filter((m) => m.difficulty === selectedDiff);

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#14141F]/60 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Thống kê Sudoku"
    >
      <div
        className="anim-modal comic-panel-lg rounded-xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b-[2.5px] border-[#14141F] bg-[#E6EBF7]">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-5 h-5 text-[#2B3A67]" />
            <h2 className="font-display text-xl font-extrabold text-[#14141F]">
              Thống Kê Sudoku
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng thống kê"
            className="comic-btn bg-[#FFFDF7] p-2 rounded-lg text-[#14141F]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Interactive Difficulty Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedDiff('all')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-[#14141F] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedDiff === 'all'
                  ? 'bg-[#14141F] text-[#FFFDF7]'
                  : 'bg-[#FFFDF7] text-[#14141F] hover:bg-[#F3ECDC]'
              }`}
            >
              Tất cả
            </button>
            {DIFFICULTY_ORDER.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDiff(d)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-[#14141F] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selectedDiff === d
                    ? 'bg-[#14141F] text-[#FFFDF7]'
                    : 'bg-[#FFFDF7] text-[#14141F] hover:bg-[#F3ECDC]'
                }`}
              >
                {DIFFICULTY_META[d].label}
              </button>
            ))}
          </div>

          {/* Primary KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="comic-panel-sm rounded-lg p-3 bg-[#FFFDF7]">
              <p className="text-xs font-semibold text-[#4B4F63]">Đã chơi / Thắng</p>
              <p className="font-num text-xl font-bold text-[#14141F] mt-1">
                {activePlayed} / {activeWon}
              </p>
            </div>
            <div className="comic-panel-sm rounded-lg p-3 bg-[#FFFDF7]">
              <p className="text-xs font-semibold text-[#4B4F63]">Tỉ lệ thắng</p>
              <p className="font-num text-xl font-bold text-[#1F9D6E] mt-1">{activeWinRate}%</p>
            </div>
            <div className="comic-panel-sm rounded-lg p-3 bg-[#FFFDF7]">
              <p className="text-xs font-semibold text-[#4B4F63]">Kỷ lục nhanh nhất</p>
              <p className="font-num text-xl font-bold text-[#2B3A67] mt-1">
                {activeBestTime !== null ? formatTime(activeBestTime) : '--:--'}
              </p>
            </div>
            <div className="comic-panel-sm rounded-lg p-3 bg-[#FFFDF7]">
              <p className="text-xs font-semibold text-[#4B4F63]">Thời gian TB</p>
              <p className="font-num text-xl font-bold text-[#14141F] mt-1">
                {activeAvgTime !== null ? formatTime(activeAvgTime) : '--:--'}
              </p>
            </div>
          </div>

          {/* Streaks & Totals inline bar */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-[#4B4F63] py-2 border-y border-[#14141F]/15">
            <span>
              Chuỗi hiện tại:{' '}
              <strong className="font-num text-[#14141F]">{stats.currentStreak}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Chuỗi cao nhất:{' '}
              <strong className="font-num text-[#E63946]">{stats.bestStreak}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Ván hoàn hảo:{' '}
              <strong className="font-num text-[#14141F]">{activePerfect}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Ngày đã chinh phục:{' '}
              <strong className="font-num text-[#14141F]">{stats.dailyCompletedKeys.length}</strong>
            </span>
          </div>

          {/* Breakdown by difficulty */}
          <section>
            <h3 className="text-sm font-extrabold text-[#14141F] mb-2.5">
              Tiến độ theo độ khó
            </h3>
            <div className="space-y-2.5">
              {DIFFICULTY_ORDER.map((d) => {
                const ds = stats.byDifficulty[d];
                const pct = ds.played > 0 ? Math.round((ds.won / ds.played) * 100) : 0;
                return (
                  <div key={d} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#14141F]">{DIFFICULTY_META[d].label}</span>
                      <span className="text-[#4B4F63] font-num">
                        {ds.won}/{ds.played} thắng · {pct}% · Kỷ lục:{' '}
                        {ds.bestTimeSeconds !== null ? formatTime(ds.bestTimeSeconds) : '--:--'}
                      </span>
                    </div>
                    <div className="h-2.5 bg-[#F3ECDC] border-[1.5px] border-[#14141F] rounded-sm overflow-hidden">
                      <div
                        className="h-full transition-transform duration-300 origin-left"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: DIFFICULTY_META[d].accent,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recent Match History */}
          <section>
            <h3 className="text-sm font-extrabold text-[#14141F] mb-2.5">Lịch sử gần đây</h3>
            {filteredMatches.length === 0 ? (
              <div className="border-2 border-dashed border-[#14141F]/25 rounded-lg p-5 text-center text-sm text-[#4B4F63]">
                Chưa có trận đấu nào được ghi nhận ở mục này. Hoàn thành ván Sudoku đầu tiên để xem bảng thành tích!
              </div>
            ) : (
              <div className="border-2 border-[#14141F] rounded-lg overflow-hidden bg-[#FFFDF7]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#F3ECDC] border-b-2 border-[#14141F]">
                    <tr>
                      <th className="py-2 px-3 font-bold">Mức độ</th>
                      <th className="py-2 px-3 font-bold">Kết quả</th>
                      <th className="py-2 px-3 font-bold">Thời gian</th>
                      <th className="py-2 px-3 font-bold text-right">Điểm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#14141F]/10">
                    {filteredMatches.slice(0, 6).map((m) => (
                      <tr key={m.id}>
                        <td className="py-2 px-3 font-semibold text-[#14141F]">
                          {DIFFICULTY_META[m.difficulty].label}
                          {m.isDaily ? ' · Hằng ngày' : ''}
                        </td>
                        <td
                          className={`py-2 px-3 font-bold ${
                            m.won ? 'text-[#1F9D6E]' : 'text-[#E63946]'
                          }`}
                        >
                          {m.won ? 'Thắng' : 'Thua'}
                        </td>
                        <td className="py-2 px-3 font-num text-[#4B4F63]">
                          {formatTime(m.timeSeconds)}
                        </td>
                        <td className="py-2 px-3 font-num font-bold text-right text-[#14141F]">
                          {m.score.toLocaleString('vi-VN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Reset stats action with inline confirm */}
          <div className="pt-2 flex items-center justify-end gap-2">
            {confirmReset ? (
              <>
                <span className="text-xs font-semibold text-[#E63946]">
                  Xóa toàn bộ thống kê?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetStats();
                    setConfirmReset(false);
                  }}
                  className="comic-btn px-3 py-1.5 text-xs font-bold bg-[#E63946] text-[#FFFDF7] rounded-lg"
                >
                  Xác nhận xóa
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="comic-btn px-3 py-1.5 text-xs font-bold bg-[#FFFDF7] text-[#14141F] rounded-lg"
                >
                  Hủy
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4B4F63] hover:text-[#E63946] cursor-pointer py-1 px-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Đặt lại thống kê
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
