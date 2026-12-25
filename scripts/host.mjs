// Start command for online hosting. Free hosts wipe the disk on every restart,
// so this rebuilds the demo hotel when the database is missing, then starts the site.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

if (!fs.existsSync(path.join(process.env.DATA_DIR ?? "data", "app.db"))) {
  const seed = spawnSync(process.execPath, ["scripts/seed.mjs"], { stdio: "inherit" });
  if (seed.status !== 0) process.exit(seed.status ?? 1);
}
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0", "-p", process.env.PORT ?? "3000"],
  { stdio: "inherit" },
);
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => server.kill(signal));
server.on("exit", (code) => process.exit(code ?? 0));