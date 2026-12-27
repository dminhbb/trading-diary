interface CardsSkeletonProps {
  cards: number;
  /** Số dòng giả trong mỗi thẻ. */
  rows: number;
  /** Cách xếp các thẻ. */
  className?: string;
  /** Cách xếp các dòng trong một thẻ. */
  rowsClassName?: string;
}

/**
 * Khung chờ dạng thẻ, có hình gần giống nội dung sắp hiện.
 * Vệt sáng (`.skeleton` trong globals.css) chuyển thể từ Fragma UI "Story Skeleton" (MIT, Fragma UI contributors).
 */
export function CardsSkeleton({
  cards,
  rows,
  className = "space-y-4",
  rowsClassName = "grid-cols-2 sm:grid-cols-3",
}: CardsSkeletonProps) {
  return (
    <div role="status" aria-label="Đang tải" className={className}>
      {Array.from({ length: cards }, (_, card) => (
        <div key={card} data-skeleton-card className="card">
          <div className="border-b border-line p-3">
            <div className="skeleton h-4 w-40" />
          </div>
          <div className={`grid gap-4 p-3 ${rowsClassName}`}>
            {Array.from({ length: rows }, (_, row) => (
              <div key={row} data-skeleton-row className="space-y-2">
                <div className="skeleton h-3 w-1/3" />
                <div className="skeleton h-4" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
