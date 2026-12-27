import { describe, expect, it } from "vitest";
import { createFailureLimiter } from "@/lib/auth/limiter";
import { generateTemporaryPassword, hashPassword, verifyPassword } from "@/lib/auth/password";
import { validatePassword, validateUsername } from "@/lib/auth/rules";

describe("validateUsername", () => {
  it.each(["abc", "Minh01", "a".repeat(32)])("chấp nhận %s", (value) => {
    expect(validateUsername(value)).toBe(true);
  });

  it.each(["ab", "a".repeat(33), "minh.nd", "minh nd", "minh_1", "a@b.com", "đức123", ""])(
    "từ chối %j",
    (value) => {
      expect(validateUsername(value)).toBe(false);
    },
  );
});

describe("validatePassword", () => {
  it("chấp nhận từ 8 đến 72 byte", () => {
    expect(validatePassword("12345678")).toBe(true);
    expect(validatePassword("a".repeat(72))).toBe(true);
  });

  it("từ chối ngắn hơn 8 hoặc dài hơn 72 byte (bcrypt cắt phần thừa)", () => {
    expect(validatePassword("1234567")).toBe(false);
    expect(validatePassword("a".repeat(73))).toBe(false);
    expect(validatePassword("ậ".repeat(25))).toBe(false); // 25 ký tự nhưng 75 byte
  });
});

describe("password", () => {
  it("hash bcrypt và kiểm tra được", async () => {
    const hash = await hashPassword("mat-khau-123");
    expect(hash).toMatch(/^\$2[aby]\$12\$/);
    expect(await verifyPassword("mat-khau-123", hash)).toBe(true);
    expect(await verifyPassword("mat-khau-124", hash)).toBe(false);
  });

  it("sinh mật khẩu tạm hợp lệ và khác nhau mỗi lần", () => {
    const first = generateTemporaryPassword();
    expect(validatePassword(first)).toBe(true);
    expect(first).not.toBe(generateTemporaryPassword());
  });
});

describe("createFailureLimiter", () => {
  it("chặn sau số lần sai tối đa và mở lại khi hết cửa sổ", () => {
    let time = 0;
    const limiter = createFailureLimiter({ max: 2, windowMs: 1000, now: () => time });

    limiter.recordFailure("a");
    expect(limiter.isBlocked("a")).toBe(false);
    limiter.recordFailure("a");
    expect(limiter.isBlocked("a")).toBe(true);
    expect(limiter.isBlocked("b")).toBe(false);

    time = 1001;
    expect(limiter.isBlocked("a")).toBe(false);
  });
});
