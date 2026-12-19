// Starts the local preview in the background and returns as soon as it answers.
// Safe for AI agents: this command always ends. Log: .next/preview.log. Stop: npm run preview:stop
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const port = process.env.PORT ?? "3000";
const url = `http://localhost:${port}`;
const pidFile = ".next/preview.pid";
const up = async () => { try { return (await fetch(url, { redirect: "manual" })).status > 0; } catch { return false; } };

if (process.argv[2] === "stop") {
  try {
    const pid = Number(fs.readFileSync(pidFile, "utf8").trim());
    if (process.platform === "win32") {
      execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      process.kill(-pid, "SIGTERM");
    }
    try { fs.unlinkSync(pidFile); } catch {}
    console.log("Preview stopped.");
  } catch {
    console.log("No preview running.");
  }
  process.exit(0);
}
if (await up()) { console.log(`Preview already running: ${url}`); process.exit(0); }
fs.mkdirSync(".next", { recursive: true });
const log = fs.openSync(".next/preview.log", "a");
const nextBin = path.resolve("node_modules/next/dist/bin/next");
const child = spawn(process.execPath, [nextBin, "dev", "-p", port], { detached: true, stdio: ["ignore", log, log], windowsHide: true });
fs.writeFileSync(pidFile, String(child.pid));
child.unref();
for (let i = 0; i < 120; i++) {
  if (await up()) { console.log(`Preview running: ${url}`); process.exit(0); }
  await new Promise((r) => setTimeout(r, 1000));
}
console.log("Preview did not start in 2 minutes. See .next/preview.log");
process.exit(1);
