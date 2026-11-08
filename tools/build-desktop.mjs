// Baut eine Programmdatei für das aktuelle System (Windows, Mac oder Linux):
// Node.js + server.js + Spiel + Druckvorlagen in einer Datei (Node «Single Executable Application»).
// Aufruf: npm run build && node tools/build-desktop.mjs [Ausgabename]
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const B = path.join(root, "build");
fs.mkdirSync(B, { recursive: true });
const win = process.platform === "win32", mac = process.platform === "darwin";
const out = path.join(B, process.argv[2] || (win ? "Aneinander vorbei.exe" : "Aneinander vorbei"));
const run = (cmd, args) => { console.log(">", cmd, args.join(" ")); execFileSync(cmd, args, { stdio: "inherit" }); };

const game = path.join(root, "dist", "index.html");
if (!fs.existsSync(game)) throw new Error("dist/index.html fehlt: zuerst npm run build");
const assets = { "game.html": game };
const dv = path.join(root, "Druckvorlagen");
if (fs.existsSync(dv)) for (const f of fs.readdirSync(dv)) if (f.endsWith(".pdf")) assets["Druckvorlagen/" + f] = path.join(dv, f);

const cfg = { main: path.join(root, "server", "server.js"), output: path.join(B, "sea-prep.blob"), disableExperimentalSEAWarning: true, useCodeCache: false, assets };
fs.writeFileSync(path.join(B, "sea-config.json"), JSON.stringify(cfg, null, 1));
run(process.execPath, ["--experimental-sea-config", path.join(B, "sea-config.json")]);

fs.copyFileSync(process.env.AV_NODE_BIN || process.execPath, out); // AV_NODE_BIN: anderes Node.js als Grundlage (z. B. Mac Intel)
fs.chmodSync(out, 0o755);
if (mac) run("codesign", ["--remove-signature", out]);
if (win && process.env.AV_ICON) {
  const { default: rcedit } = await import("rcedit");
  await rcedit(out, { icon: process.env.AV_ICON, "version-string": { ProductName: "Aneinander vorbei", FileDescription: "Aneinander vorbei", CompanyName: "Aneinander vorbei" } });
}
const { inject } = await import("postject");
await inject(out, "NODE_SEA_BLOB", fs.readFileSync(path.join(B, "sea-prep.blob")), { sentinelFuse: "NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2", machoSegmentName: mac ? "NODE_SEA" : undefined });
if (mac) run("codesign", ["--sign", "-", out]);
console.log("fertig:", out, (fs.statSync(out).size / 1e6).toFixed(1), "MB");
