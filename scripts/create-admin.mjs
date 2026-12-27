// Tạo admin đầu tiên: npm run admin:create
// Mật khẩu được gõ ẩn, không truyền qua tham số dòng lệnh để không nằm lại trong lịch sử shell.
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import pg from "pg";
import { createAdmin } from "./create-admin-lib.mjs";
import { databaseConfig } from "./db-config.mjs";

let hidden = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const input = createInterface({ input: process.stdin, output, terminal: true });

function ask(question, { secret = false } = {}) {
  return new Promise((resolve) => {
    input.question(question, (answer) => {
      if (secret) process.stdout.write("\n");
      hidden = false;
      resolve(answer);
    });
    hidden = secret; // câu hỏi đã in ra, từ đây không hiện ký tự gõ vào
  });
}

let target;
try {
  target = databaseConfig();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
const { mode, ...connection } = target;
console.log(`Tạo admin trên database ${mode} (${new URL(connection.connectionString).host}).`);

const db = new pg.Client(connection);
try {
  const username = (await ask("Username: ")).trim();
  const password = await ask("Mật khẩu (không hiện khi gõ): ", { secret: true });
  const confirmation = await ask("Nhập lại mật khẩu: ", { secret: true });
  if (password !== confirmation) throw new Error("Hai lần nhập mật khẩu không khớp.");

  await db.connect();
  await createAdmin(db, { username, password });
  console.log(`Đã tạo admin "${username}".`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  input.close();
  await db.end();
}
