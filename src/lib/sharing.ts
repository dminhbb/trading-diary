/** Chia sẻ toàn bộ dữ liệu của một người cho người khác xem; mỗi chức năng một bảng `*_shares`. */
import type { Pool } from "pg";
import { AppError } from "@/lib/errors";

export interface ShareUser {
  id: number;
  username: string;
  fullName: string;
}

export function sharingOf(table: "journal_shares" | "scorecard_shares") {
  return {
    async canView(db: Pool, ownerId: number, viewerId: number): Promise<boolean> {
      const { rows } = await db.query(`SELECT 1 FROM ${table} WHERE owner_id = $1 AND viewer_id = $2`, [
        ownerId,
        viewerId,
      ]);
      return rows.length > 0;
    },

    /** `viewers`: người đang được xem của `ownerId`; `users`: những người có thể chọn để chia sẻ. */
    async listShares(db: Pool, ownerId: number): Promise<{ viewers: ShareUser[]; users: ShareUser[] }> {
      const fields = `u.id, u.username, u.full_name AS "fullName"`;
      const viewers = await db.query<ShareUser>(
        `SELECT ${fields} FROM ${table} s JOIN users u ON u.id = s.viewer_id
         WHERE s.owner_id = $1 ORDER BY lower(u.username)`,
        [ownerId],
      );
      const users = await db.query<ShareUser>(
        `SELECT ${fields} FROM users u WHERE u.id <> $1 AND u.is_active ORDER BY lower(u.username)`,
        [ownerId],
      );
      return { viewers: viewers.rows, users: users.rows };
    },

    async addShare(db: Pool, ownerId: number, viewerId: number): Promise<void> {
      const viewer = await db.query("SELECT 1 FROM users WHERE id = $1 AND id <> $2 AND is_active", [viewerId, ownerId]);
      if (viewer.rows.length === 0) throw new AppError("INVALID_VIEWER", 400, "Không chia sẻ được cho user này.");

      await db.query(`INSERT INTO ${table} (owner_id, viewer_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [
        ownerId,
        viewerId,
      ]);
    },

    async removeShare(db: Pool, ownerId: number, viewerId: number): Promise<void> {
      await db.query(`DELETE FROM ${table} WHERE owner_id = $1 AND viewer_id = $2`, [ownerId, viewerId]);
    },

    /** Những người đã chia sẻ cho `viewerId`; mỗi người là một tab. */
    async listSharedOwners(db: Pool, viewerId: number): Promise<{ id: number; username: string }[]> {
      const { rows } = await db.query<{ id: number; username: string }>(
        `SELECT u.id, u.username FROM ${table} s JOIN users u ON u.id = s.owner_id
         WHERE s.viewer_id = $1 ORDER BY lower(u.username)`,
        [viewerId],
      );
      return rows;
    },
  };
}
