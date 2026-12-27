import type { Pool } from "pg";
import { AppError } from "@/lib/errors";
import { type Feedback, FEEDBACK_MAX_LENGTH, FEEDBACK_STATUSES, type FeedbackStatus } from "./fields";

const COLUMNS = `id, content, status, created_at AS "createdAt"`;

type Row = Omit<Feedback, "createdAt"> & { createdAt: Date };

const toFeedback = ({ createdAt, ...row }: Row): Feedback => ({ ...row, createdAt: createdAt.toISOString() });

function checkContent(value: string): string {
  // Trình duyệt đếm xuống dòng là một ký tự; đổi CRLF để server đếm giống vậy.
  const content = value.replace(/\r\n/g, "\n").trim();
  if (content.length === 0 || content.length > FEEDBACK_MAX_LENGTH) {
    throw new AppError("INVALID_CONTENT", 400, `Ý kiến dài 1–${FEEDBACK_MAX_LENGTH} ký tự.`);
  }
  return content;
}

function checkStatus(value: string): FeedbackStatus {
  const status = FEEDBACK_STATUSES.find((item) => item === value);
  if (!status) throw new AppError("INVALID_STATUS", 400, "Trạng thái không hợp lệ.");
  return status;
}

function notFound(): AppError {
  return new AppError("NOT_FOUND", 404, "Không tìm thấy ý kiến.");
}

export async function createFeedback(db: Pool, content: string): Promise<{ id: number }> {
  const { rows } = await db.query<{ id: number }>("INSERT INTO feedback (content) VALUES ($1) RETURNING id", [
    checkContent(content),
  ]);
  return rows[0];
}

export async function listFeedback(db: Pool): Promise<Feedback[]> {
  const { rows } = await db.query<Row>(`SELECT ${COLUMNS} FROM feedback ORDER BY created_at DESC, id DESC`);
  return rows.map(toFeedback);
}

export async function updateFeedback(
  db: Pool,
  id: number,
  changes: { content?: string; status?: string },
): Promise<Feedback> {
  const content = changes.content === undefined ? null : checkContent(changes.content);
  const status = changes.status === undefined ? null : checkStatus(changes.status);
  const { rows } = await db.query<Row>(
    `UPDATE feedback SET content = COALESCE($2, content), status = COALESCE($3, status), updated_at = now()
     WHERE id = $1 RETURNING ${COLUMNS}`,
    [id, content, status],
  );
  if (rows.length === 0) throw notFound();
  return toFeedback(rows[0]);
}

export async function deleteFeedback(db: Pool, id: number): Promise<void> {
  const { rowCount } = await db.query("DELETE FROM feedback WHERE id = $1", [id]);
  if (!rowCount) throw notFound();
}
