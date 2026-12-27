import Link from "next/link";
import { HouseIcon } from "@phosphor-icons/react/ssr";

/** Thẻ 404, bố cục chuyển thể từ Fragma UI "Wrong Turn" (MIT, Fragma UI contributors). */
export function NotFoundCard() {
  return (
    <div className="card mx-auto w-full max-w-sm border-t-4 border-t-accent p-6 text-center">
      <p className="text-6xl font-bold text-accent">404</p>
      <h1 className="mt-2 text-lg font-bold">Không tìm thấy trang</h1>
      <p className="mt-1 text-muted">Đường dẫn này không tồn tại hoặc đã được đổi.</p>
      <Link href="/" className="btn btn-primary mt-5">
        <HouseIcon size={16} />
        Về trang chủ
      </Link>
    </div>
  );
}
