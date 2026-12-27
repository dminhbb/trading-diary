import { z } from "zod";
import { JOURNAL_FIELDS, type JournalInput } from "./fields";

// Chỉ kiểm tra hình dạng (đủ trường, đúng kiểu, không có trường lạ); ràng buộc nghiệp vụ nằm ở service.
const text = z.string().max(20_000).nullable();
const number = z.number().nullable();

export const journalInput = z.strictObject(
  Object.fromEntries(
    JOURNAL_FIELDS.map((field) => [field.key, ["date", "text", "textarea"].includes(field.kind) ? text : number]),
  ),
) as unknown as z.ZodType<JournalInput>;
