import { ArrowUUpLeftIcon, XIcon } from "@phosphor-icons/react";

interface UndoNoticeProps {
  /** null = không có gì để hoàn tác. */
  message: string | null;
  onUndo: () => void;
  onClose: () => void;
  busy?: boolean;
}

/**
 * Thông báo sau một thao tác xoá còn lấy lại được. Không tự biến mất để người dùng không bị ép giờ.
 * Ý tưởng từ Fragma UI "Bin Undo" (MIT, Fragma UI contributors).
 */
export function UndoNotice({ message, onUndo, onClose, busy }: UndoNoticeProps) {
  return (
    <div role="status">
      {message && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-line bg-elevated py-2 pr-2 pl-3">
          <span className="min-w-0 flex-1">{message}</span>
          <button type="button" className="btn btn-secondary shrink-0" onClick={onUndo} disabled={busy}>
            <ArrowUUpLeftIcon size={16} />
            Hoàn tác
          </button>
          <button
            type="button"
            className="btn w-[38px] shrink-0 px-0 text-muted hover:text-ink pointer-coarse:w-11"
            aria-label="Đóng thông báo"
            onClick={onClose}
          >
            <XIcon size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
