/** Lỗi nghiệp vụ: `message` được hiển thị cho người dùng, `status` là mã HTTP. */
export class AppError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
  }
}
