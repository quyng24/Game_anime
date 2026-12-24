import { Award, CheckCircle2, Info, Lightbulb, X } from 'lucide-react';
import type { ToastMessage } from '../game/types';

interface ToastBannerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastBanner({ toasts, onDismiss }: ToastBannerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-4 right-4 z-[90] flex flex-col gap-2.5 max-w-[calc(100vw-2rem)] sm:max-w-sm pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const bgClass =
          toast.tone === 'success'
            ? 'bg-[#E3F6EE]'
            : toast.tone === 'warning'
              ? 'bg-[#FFF4CC]'
              : toast.tone === 'accent'
                ? 'bg-[#FDE8EA]'
                : 'bg-[#FFFDF7]';

        const iconColor =
          toast.tone === 'success'
            ? 'text-[#1F9D6E]'
            : toast.tone === 'warning'
              ? 'text-[#B45309]'
              : toast.tone === 'accent'
                ? 'text-[#E63946]'
                : 'text-[#2B3A67]';

        return (
          <div
            key={toast.id}
            className={`anim-toast pointer-events-auto comic-panel-sm ${bgClass} px-3.5 py-2.5 rounded-lg flex items-start gap-2.5`}
          >
            <div className={`mt-0.5 shrink-0 ${iconColor}`}>
              {toast.tone === 'success' ? (
                <Award className="w-5 h-5" />
              ) : toast.tone === 'warning' ? (
                <Lightbulb className="w-5 h-5" />
              ) : toast.tone === 'accent' ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <Info className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#14141F] leading-snug">{toast.title}</p>
              {toast.subtitle && (
                <p className="text-xs text-[#4B4F63] mt-0.5 leading-snug">{toast.subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Đóng thông báo"
              className="p-1 text-[#4B4F63] hover:text-[#14141F] rounded cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
