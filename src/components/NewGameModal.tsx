import { Calendar, Play, X } from 'lucide-react';
import { getDailyChallengeKey } from '../game/sudokuEngine';
import { DIFFICULTY_META, DIFFICULTY_ORDER, type Difficulty, type PlayerPreferences } from '../game/types';

interface NewGameModalProps {
  currentDifficulty: Difficulty;
  preferences: PlayerPreferences;
  dailyCompleted: boolean;
  onStartGame: (difficulty: Difficulty, isDaily?: boolean) => void;
  onTogglePreference: (key: keyof PlayerPreferences) => void;
  onClose: () => void;
}

export function NewGameModal({
  currentDifficulty,
  preferences,
  dailyCompleted,
  onStartGame,
  onTogglePreference,
  onClose,
}: NewGameModalProps) {
  const dailyKey = getDailyChallengeKey();

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#14141F]/60 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Chọn ván Sudoku mới"
    >
      <div
        className="anim-modal comic-panel-lg rounded-xl w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b-[2.5px] border-[#14141F] bg-[#FFF4CC]">
          <h2 className="font-display text-xl font-extrabold text-[#14141F]">Ván Sudoku Mới</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại ván mới"
            className="comic-btn bg-[#FFFDF7] p-2 rounded-lg text-[#14141F]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Daily Challenge Launch */}
          <button
            type="button"
            onClick={() => onStartGame('hard', true)}
            className="comic-btn w-full rounded-lg p-3.5 bg-[#E63946] text-[#FFFDF7] flex items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 shrink-0" />
              <div>
                <p className="text-sm font-extrabold">Thử thách hằng ngày · {dailyKey}</p>
                <p className="text-xs opacity-90">
                  {dailyCompleted ? 'Đã hoàn thành hôm nay — chơi lại để cải thiện kỷ lục' : 'Đề bài cố định mức Khó cho ngày hôm nay'}
                </p>
              </div>
            </div>
            <Play className="w-4 h-4 shrink-0 fill-current" />
          </button>

          {/* 5 Difficulty Levels */}
          <div>
            <p className="text-xs font-extrabold text-[#4B4F63] mb-2">Chọn độ khó</p>
            <div className="grid grid-cols-1 gap-2">
              {DIFFICULTY_ORDER.map((diff) => {
                const meta = DIFFICULTY_META[diff];
                const isCurrent = diff === currentDifficulty;
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => onStartGame(diff, false)}
                    className={`comic-btn rounded-lg px-4 py-2.5 flex items-center justify-between text-left ${
                      isCurrent ? 'bg-[#FFF4CC] text-[#14141F]' : 'bg-[#FFFDF7] text-[#14141F]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-sm border-[1.5px] border-[#14141F] shrink-0"
                        style={{ backgroundColor: meta.accent }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-extrabold">{meta.label}</span>
                      <span className="text-xs text-[#4B4F63] font-num">
                        {meta.clues} ô gợi ý
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[#2B3A67]">
                      x{meta.scoreMultiplier} điểm
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick gameplay toggles */}
          <div className="pt-2 border-t border-[#14141F]/15 space-y-2">
            <label className="flex items-center justify-between text-sm text-[#14141F] cursor-pointer">
              <span className="font-semibold">Giới hạn 3 lần sai</span>
              <input
                type="checkbox"
                checked={preferences.mistakeLimitEnabled}
                onChange={() => onTogglePreference('mistakeLimitEnabled')}
                className="w-4 h-4 accent-[#E63946] cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between text-sm text-[#14141F] cursor-pointer">
              <span className="font-semibold">Tự xóa ghi chú trùng lặp</span>
              <input
                type="checkbox"
                checked={preferences.autoRemoveNotes}
                onChange={() => onTogglePreference('autoRemoveNotes')}
                className="w-4 h-4 accent-[#E63946] cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between text-sm text-[#14141F] cursor-pointer">
              <span className="font-semibold">Tô sáng các ô cùng số</span>
              <input
                type="checkbox"
                checked={preferences.highlightSameDigits}
                onChange={() => onTogglePreference('highlightSameDigits')}
                className="w-4 h-4 accent-[#E63946] cursor-pointer"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
