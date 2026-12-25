// Starts the real backend on a dedicated, freshly seeded SQLite database so that
// end-to-end tests never touch the development data. Written in Node.js (not in
// shell) so that the tests run the same way on Windows, macOS and Linux.
import { execFileSync, spawn } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";

const backendDir = path.resolve(import.meta.dirname, "../../backend");
const prismaCli = path.join(backendDir, "node_modules/prisma/build/index.js");
const tsNodeCli = path.join(backendDir, "node_modules/ts-node/dist/bin.js");

const options = {
  cwd: backendDir,
  env: {
    ...process.env,
    DATABASE_URL: "file:./e2e.sqlite",
    PORT: process.env.E2E_BACKEND_PORT ?? "8010",
    NODE_ENV: "test",
    JWT_SECRET: process.env.JWT_SECRET ?? "e2e-secret-not-for-production",
  },
};

for (const file of ["e2e.sqlite", "e2e.sqlite-journal"]) {
  rmSync(path.join(backendDir, "prisma", file), { force: true });
}
const setupOptions = { ...options, stdio: ["ignore", "ignore", "inherit"] };
execFileSync(process.execPath, [prismaCli, "migrate", "deploy"], setupOptions);
execFileSync(process.execPath, [tsNodeCli, "scripts/seed.ts"], setupOptions);

const server = spawn(process.execPath, [tsNodeCli, "src/index.ts"], {
  ...options,
  stdio: "inherit",
});
server.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill(signal));
