interface ApiOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Màn đăng nhập tự xử lý 401 (sai mật khẩu) thay vì chuyển trang. */
  handleUnauthorized?: boolean;
}

/** Chuyển trang kiểu tải lại hoàn toàn, để không còn dữ liệu của phiên trước trong bộ nhớ trình duyệt. */
export function hardNavigate(path: string): void {
  window.location.assign(path);
}

/** Gọi API của ứng dụng; lỗi được ném ra với thông báo tiếng Việt từ server. */
export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = "GET", body, handleUnauthorized = false } = options;
  const response = await fetch(path, {
    method,
    cache: "no-store",
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new Error("Không kết nối được tới máy chủ.");
  });

  const data: unknown = await response.json().catch(() => null);
  if (response.ok) return data as T;

  const { error, code } = (data ?? {}) as { error?: string; code?: string };
  if (response.status === 401 && !handleUnauthorized) hardNavigate("/login");
  if (code === "PASSWORD_CHANGE_REQUIRED") hardNavigate("/change-password");
  throw new Error(error ?? "Đã có lỗi xảy ra.");
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Đã có lỗi xảy ra.";
}
