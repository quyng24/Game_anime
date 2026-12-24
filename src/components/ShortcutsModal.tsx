import { Keyboard, Smartphone, X } from 'lucide-react';

interface ShortcutsModalProps {
  onClose: () => void;
}

const SHORTCUT_GROUPS = [
  {
    title: 'Di chuyển & Chọn ô',
    items: [
      { keys: ['↑', '↓', '←', '→'], label: 'Di chuyển giữa các ô trên bảng 9×9' },
      { keys: ['W', 'A', 'S', 'D'], label: 'Điều hướng bằng tay trái thuận tiện' },
      { keys: ['Click / Chạm'], label: 'Chọn ô trực tiếp hoặc bật tô sáng cùng số' },
    ],
  },
  {
    title: 'Nhập số & Ghi chú',
    items: [
      { keys: ['1 – 9'], label: 'Điền số (hoặc ghi chú khi đang bật Ghi chú)' },
      { keys: ['Shift + 1–9'], label: 'Ghi chú nhanh ngay cả ở chế độ điền thường' },
      { keys: ['0', 'Backspace'], label: 'Xóa số hoặc ghi chú trong ô đang chọn' },
      { keys: ['N'], label: 'Bật / tắt chế độ Ghi chú (bút chì)' },
      { keys: ['F'], label: 'Bật / tắt Nhập nhanh (chọn số trước, chạm ô sau)' },
    ],
  },
  {
    title: 'Công cụ & Điều khiển',
    items: [
      { keys: ['Z / Ctrl+Z'], label: 'Hoàn tác bước vừa đi' },
      { keys: ['Y / Ctrl+Y'], label: 'Làm lại bước đã hoàn tác' },
      { keys: ['H'], label: 'Gợi ý thông minh (phân tích logic)' },
      { keys: ['P / Esc'], label: 'Tạm dừng hoặc tiếp tục ván đấu' },
      { keys: ['M'], label: 'Bật / tắt hiệu ứng âm thanh' },
      { keys: ['R'], label: 'Mở hộp thoại tạo ván mới' },
      { keys: ['? / K'], label: 'Mở bảng phím tắt này' },
    ],
  },
];

export function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  return (
    <div
      className="fixed inset-0 z-[80] bg-[#14141F]/60 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Phím tắt bàn phím"
    >
      <div
        className="anim-modal comic-panel-lg rounded-xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b-[2.5px] border-[#14141F] bg-[#FFF4CC]">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-5 h-5 text-[#14141F]" />
            <h2 className="font-display text-xl font-extrabold text-[#14141F]">
              Phím Tắt & Điều Khiển
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng phím tắt"
            className="comic-btn bg-[#FFFDF7] p-2 rounded-lg text-[#14141F]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {SHORTCUT_GROUPS.map((group) => (
            <section key={group.title}>
              <h3 className="text-sm font-extrabold text-[#2B3A67] mb-2.5 pb-1 border-b border-[#14141F]/20">
                {group.title}
              </h3>
              <div className="divide-y divide-[#14141F]/10">
                {group.items.map((item) => (
                  <div
                    key={item.label}
                    className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                  >
                    <span className="text-sm text-[#14141F]">{item.label}</span>
                    <div className="flex items-center flex-wrap gap-1.5 shrink-0">
                      {item.keys.map((k) => (
                        <kbd
                          key={k}
                          className="font-num text-xs font-bold bg-[#F3ECDC] border-2 border-[#14141F] px-2 py-0.5 rounded shadow-[1.5px_1.5px_0px_#14141F]"
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}

          <div className="bg-[#E6EBF7] border-2 border-[#14141F] rounded-lg p-3.5 flex items-start gap-3">
            <Smartphone className="w-5 h-5 text-[#2B3A67] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-[#14141F] leading-relaxed">
              <strong className="font-bold">Mẹo cho điện thoại:</strong> Bật nút{' '}
              <strong>Nhập nhanh</strong> để chọn một con số trước rồi chạm liên tiếp vào các ô trống — nhanh và cực kỳ thoải mái khi dùng một tay.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
