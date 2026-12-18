/**
 * One command: npm run demo
 *
 * Builds the app with the sample dataset compiled in, moves the output to
 * demo-out/ (never out/, which is what gets uploaded), and serves it on
 * http://localhost:3300.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const root = process.cwd();
const flag = path.join(root, ".demo-build-flag");
const outDir = path.join(root, "demo-out");

fs.writeFileSync(flag, "demo");
try {
  const build = spawnSync("npx", ["next", "build"], { stdio: "inherit", cwd: root, shell: process.platform === "win32" });
  if (build.status !== 0) {
    console.error("\nThe demo build failed. Nothing was moved or served.");
    process.exit(build.status ?? 1);
  }
} finally {
  fs.rmSync(flag, { force: true });
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.renameSync(path.join(root, "out"), outDir);

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
};

http
  .createServer((req, res) => {
    const url = decodeURIComponent((req.url ?? "/").split("?")[0]);
    let file = path.join(outDir, url);
    if (url.endsWith("/")) file = path.join(file, "index.html");
    if (!fs.existsSync(file) && fs.existsSync(`${file}.html`)) file = `${file}.html`;
    if (!fs.existsSync(file) && fs.existsSync(path.join(file, "index.html"))) file = path.join(file, "index.html");
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { "Content-Type": "text/html" });
      res.end(fs.existsSync(path.join(outDir, "404.html")) ? fs.readFileSync(path.join(outDir, "404.html")) : "Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] ?? "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  })
  .listen(3300, () => {
    console.log("\nDemo running at http://localhost:3300");
    console.log("Member view: http://localhost:3300/account/");
    console.log("Admin view:  http://localhost:3300/admin/approvals/");
    console.log("Switch between them with the buttons at the top of every page.");
    console.log("Sample data only. The real thing needs the database.\n");
  });
