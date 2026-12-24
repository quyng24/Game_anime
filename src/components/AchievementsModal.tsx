import { useState } from 'react';
import {
  Award,
  Brain,
  Calendar,
  Clock,
  Crown,
  Flame,
  Pencil,
  Shield,
  Sparkles,
  Star,
  Target,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { ACHIEVEMENTS, getAchievementProgress } from '../game/achievements';
import type { AchievementDef, GameStats, UnlockedAchievement } from '../game/types';

interface AchievementsModalProps {
  stats: GameStats;
  unlocked: UnlockedAchievement[];
  onClose: () => void;
}

function renderIcon(icon: AchievementDef['icon']) {
  const cls = 'w-5 h-5';
  switch (icon) {
    case 'star':
      return <Star className={cls} />;
    case 'zap':
      return <Zap className={cls} />;
    case 'shield':
      return <Shield className={cls} />;
    case 'flame':
      return <Flame className={cls} />;
    case 'brain':
      return <Brain className={cls} />;
    case 'crown':
      return <Crown className={cls} />;
    case 'calendar':
      return <Calendar className={cls} />;
    case 'pencil':
      return <Pencil className={cls} />;
    case 'clock':
      return <Clock className={cls} />;
    case 'target':
      return <Target className={cls} />;
    case 'award':
      return <Award className={cls} />;
    case 'sparkles':
      return <Sparkles className={cls} />;
  }
}

export function AchievementsModal({ stats, unlocked, onClose }: AchievementsModalProps) {
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');

  const unlockedMap: Record<string, UnlockedAchievement> = {};
  for (const item of unlocked) {
    unlockedMap[item.id] = item;
  }

  const totalCount = ACHIEVEMENTS.length;
  const unlockedCount = unlocked.length;
  const overallPct = Math.round((unlockedCount / totalCount) * 100);

  const items = ACHIEVEMENTS.filter((def) => {
    const isUnlocked = Boolean(unlockedMap[def.id]);
    if (filter === 'unlocked') return isUnlocked;
    if (filter === 'locked') return !isUnlocked;
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#14141F]/60 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Thành tích"
    >
      <div
        className="anim-modal comic-panel-lg rounded-xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b-[2.5px] border-[#14141F] bg-[#FDE8EA]">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-[#E63946]" />
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#14141F] leading-tight">
                Bảng Thành Tích
              </h2>
              <p className="text-xs font-semibold text-[#4B4F63] font-num">
                Đã mở khóa {unlockedCount}/{totalCount} · {overallPct}%
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng thành tích"
            className="comic-btn bg-[#FFFDF7] p-2 rounded-lg text-[#14141F]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Overall progress bar */}
          <div className="h-3 bg-[#F3ECDC] border-2 border-[#14141F] rounded-sm overflow-hidden">
            <div
              className="h-full bg-[#E63946] transition-all duration-300"
              style={{ width: `${overallPct}%` }}
            />
          </div>

          {/* Filter buttons */}
          <div className="flex items-center gap-1.5">
            {(
              [
                ['all', `Tất cả (${totalCount})`],
                ['unlocked', `Đã mở (${unlockedCount})`],
                ['locked', `Chưa mở (${totalCount - unlockedCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-[#14141F] cursor-pointer whitespace-nowrap shrink-0 ${
                  filter === key
                    ? 'bg-[#14141F] text-[#FFFDF7]'
                    : 'bg-[#FFFDF7] text-[#14141F] hover:bg-[#F3ECDC]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Achievement grid */}
          {items.length === 0 ? (
            <div className="border-2 border-dashed border-[#14141F]/25 rounded-lg p-6 text-center text-sm text-[#4B4F63]">
              Chưa có thành tích nào trong danh mục này.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {items.map((def) => {
                const unlockInfo = unlockedMap[def.id];
                const isUnlocked = Boolean(unlockInfo);
                const progress = getAchievementProgress(def, stats, unlockedMap);
                const pct = Math.min(100, Math.round((progress / def.target) * 100));

                return (
                  <div
                    key={def.id}
                    className={`rounded-lg border-2 border-[#14141F] p-3.5 flex gap-3 ${
                      isUnlocked
                        ? 'bg-[#FFF4CC] shadow-[3px_3px_0px_#14141F]'
                        : 'bg-[#F3ECDC]/75 opacity-85'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-lg border-2 border-[#14141F] flex items-center justify-center shrink-0 ${
                        isUnlocked ? 'bg-[#E63946] text-[#FFFDF7]' : 'bg-[#FFFDF7] text-[#4B4F63]'
                      }`}
                    >
                      {renderIcon(def.icon)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-[#14141F] leading-snug">
                          {def.title}
                        </h3>
                        <span
                          className={`font-num text-[11px] font-bold shrink-0 ${
                            isUnlocked ? 'text-[#1F9D6E]' : 'text-[#4B4F63]'
                          }`}
                        >
                          {isUnlocked ? 'ĐÃ MỞ' : `${progress}/${def.target}`}
                        </span>
                      </div>
                      <p className="text-xs text-[#4B4F63] mt-0.5 leading-snug">
                        {def.description}
                      </p>
                      <div className="mt-2 h-1.5 bg-[#FFFDF7] border border-[#14141F] rounded-sm overflow-hidden">
                        <div
                          className={`h-full ${isUnlocked ? 'bg-[#1F9D6E]' : 'bg-[#2B3A67]'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      {unlockInfo && (
                        <p className="text-[11px] text-[#4B4F63] mt-1 font-num">
                          Đạt ngày {new Date(unlockInfo.unlockedAt).toLocaleDateString('vi-VN')}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
