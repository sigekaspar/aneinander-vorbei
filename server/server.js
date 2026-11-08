// Aneinander vorbei · Server für das Spielen im gleichen Raum
// Läuft gleich auf allen Systemen:
//   node server.js                      (Spieldatei «Aneinander vorbei.html» und Ordner «Druckvorlagen» daneben)
//   als Programmdatei (Windows, Mac, Linux): Spiel und Druckvorlagen sind eingebaut, der Browser öffnet sich selbst
//   in der Android-App (nodejs-mobile): die App setzt AV_DATA und AV_IP
// Keine weiteren Pakete, kein Internet. Spielstände liegen im Ordner «spielstaende».
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");

let sea = null; try { sea = require("node:sea"); if (!sea.isSea()) sea = null; } catch (e) { sea = null; }
const DIR = __dirname;
const DATA = process.env.AV_DATA || (sea ? path.dirname(process.execPath) : DIR);
const SAVES = path.join(DATA, "spielstaende");
const OPEN = process.env.AV_OPEN ? process.env.AV_OPEN === "1" : !!sea;
let PORT = +process.env.PORT || 8080;
const groups = { strasse: new Map(), welt: new Map(), bauen: new Map(), bauens: new Map() };

/* Dateien: eingebaut (Programmdatei) oder neben server.js */
const GAMEFILE = ["Aneinander vorbei.html", "index.html"].map(f => path.join(DIR, f)).find(f => fs.existsSync(f));
function readGame(cb) {
  if (sea) { try { return cb(null, Buffer.from(sea.getAsset("game.html"))); } catch (e) { return cb(e); } }
  if (!GAMEFILE) return cb(new Error("Spieldatei fehlt neben server.js"));
  fs.readFile(GAMEFILE, cb);
}
function readDruck(name, cb) {
  if (sea) { try { return cb(null, Buffer.from(sea.getAsset("Druckvorlagen/" + name))); } catch (e) { /* weiter auf der Festplatte suchen */ } }
  fs.readFile(path.join(DIR, "Druckvorlagen", name), (e, b) => {
    if (!e || DATA === DIR) return cb(e, b);
    fs.readFile(path.join(DATA, "Druckvorlagen", name), cb); });
}

function addresses() { const out = [];
  try { for (const l of Object.values(os.networkInterfaces())) for (const a of l || []) if ((a.family === "IPv4" || a.family === 4) && !a.internal) out.push(a.address); } catch (e) { /* Android verbietet das Auslesen: Adresse kommt dann von der App oder vom Startskript */ }
  let extra = process.env.AV_IP || ""; if (process.env.AV_IPFILE) try { extra += " " + fs.readFileSync(process.env.AV_IPFILE, "utf8"); } catch (e) { /* noch keine Datei */ }
  for (const a of extra.split(/[\s,]+/)) if (/^\d+\.\d+\.\d+\.\d+$/.test(a) && !a.startsWith("127.") && !out.includes(a)) out.push(a);
  return out; }
function groupOf(req, u) { const g = u.searchParams.get("g"); if (g === "strasse" || g === "welt" || g === "bauen" || g === "bauens") return g;
  const ref = req.headers.referer ? new URL(req.headers.referer).pathname : ""; return /bauen-strasse/.test(ref) ? "bauens" : /bauen/.test(ref) ? "bauen" : /strasse/.test(ref) ? "strasse" : "welt"; }
function broadcast(g, msg) { const d = "data: " + JSON.stringify(msg) + "\n\n"; for (const c of groups[g].values()) c.res.write(d); }
function clients(g) { broadcast(g, { type: "clients", list: [...groups[g].entries()].map(([id, c]) => ({ id, name: c.name, role: c.role })) }); }
function json(res, code, obj) { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); res.end(JSON.stringify(obj)); }
function body(req, max, cb) { let b = ""; req.on("data", d => { b += d; if (b.length > max) req.destroy(); }); req.on("end", () => cb(b)); }
const safe = s => String(s || "Spiel").replace(/[^\wäöüÄÖÜ -]/g, "").trim().slice(0, 40) || "Spiel";

function openBrowser(url) {
  try {
    if (process.platform === "win32") cp.spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
    else if (process.platform === "darwin") cp.spawn("open", [url], { detached: true, stdio: "ignore" }).unref();
    else if (process.platform !== "android") cp.spawn("xdg-open", [url], { detached: true, stdio: "ignore" }).on("error", () => {}).unref();
  } catch (e) { /* dann öffnet man die Adresse selbst */ }
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"), p = decodeURIComponent(u.pathname);
  if (p === "/ping") return json(res, 200, { ok: 1, app: "aneinander-vorbei", port: PORT, addresses: addresses(), host: os.hostname().replace(/\.local$/, "") + ".local" });
  if (p === "/events") {
    const g = groupOf(req, u), id = u.searchParams.get("id") || Math.random().toString(36).slice(2);
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" }); res.write(": hallo\n\n");
    const old = groups[g].get(id); if (old) try { old.res.end(); } catch (e) { /* schon zu */ }
    groups[g].set(id, { res, name: u.searchParams.get("name") || "Gerät", role: u.searchParams.get("role") || "player" }); clients(g);
    const ping = setInterval(() => res.write(": .\n\n"), 20000);
    req.on("close", () => { clearInterval(ping); const c = groups[g].get(id); if (c && c.res === res) { groups[g].delete(id); clients(g); } });
    return; }
  if (p === "/send" && req.method === "POST") return body(req, 2e7, b => { try { broadcast(groupOf(req, u), JSON.parse(b)); } catch (e) { /* kaputte Nachricht */ } res.writeHead(204); res.end(); });
  if (p === "/save" && req.method === "POST") return body(req, 3e7, b => {
    try { const { name, data } = JSON.parse(b); fs.mkdirSync(SAVES, { recursive: true });
      const d = new Date(), st = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`;
      const file = `${st} ${data.kind} ${safe(name)}.json`; fs.writeFileSync(path.join(SAVES, file), JSON.stringify(data, null, 1)); json(res, 200, { ok: 1, file }); }
    catch (e) { json(res, 400, { ok: 0 }); } });
  if (p === "/saves") { let list = []; try { list = fs.readdirSync(SAVES).filter(f => f.endsWith(".json")).sort().reverse().map(f => { try { const d = JSON.parse(fs.readFileSync(path.join(SAVES, f), "utf8")); const m = (d.game.start || 0) + (d.game.round || 0);
      return { file: f, kind: d.kind, title: d.kind === "bau" ? (d.title || "Welt") : `${d.game.name || "Spiel"} um ${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`, when: f.slice(0, 16) }; } catch (e) { return null; } }).filter(s => s && (!u.searchParams.get("kind") || s.kind === u.searchParams.get("kind"))); } catch (e) { /* noch keine */ }
    return json(res, 200, list); }
  if (p.startsWith("/saves/")) { const f = path.join(SAVES, path.basename(p)); return fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { "Content-Type": "application/json" }); res.end(b); }); }
  if (p.startsWith("/Druckvorlagen/")) { const n = path.basename(p); return readDruck(n, (e, b) => { if (e) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); res.end("Druckvorlage nicht gefunden"); return; } res.writeHead(200, { "Content-Type": n.endsWith(".pdf") ? "application/pdf" : "application/octet-stream", "Content-Disposition": "inline" }); res.end(b); }); }
  if (p === "/favicon.ico") { res.writeHead(204); res.end(); return; }
  // alles andere: das Spiel (eine Datei, entscheidet selbst anhand der Adresse)
  readGame((e, b) => { if (e) { res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" }); res.end(e.message); return; } res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }); res.end(b); });
});

let tries = 0;
server.on("error", e => {
  if (e.code !== "EADDRINUSE" || tries > 10) { console.error("Der Server konnte nicht starten:", e.message); return; }
  // Läuft das Spiel schon? Dann nur den Browser öffnen.
  http.get({ host: "127.0.0.1", port: PORT, path: "/ping", timeout: 1500 }, r => { let b = ""; r.on("data", d => { b += d; }); r.on("end", () => {
    if (/aneinander-vorbei/.test(b)) { console.log("Aneinander vorbei läuft schon: http://localhost:" + PORT); if (OPEN) openBrowser("http://localhost:" + PORT); setTimeout(() => process.exit(0), 3000); }
    else { tries++; PORT++; server.listen(PORT); } }); })
    .on("error", () => { tries++; PORT++; server.listen(PORT); });
});
server.listen(PORT, () => {
  const pp = PORT === 80 ? "" : ":" + PORT, a = addresses()[0];
  console.log("\nAneinander vorbei läuft.");
  console.log("  Dieses Gerät:   http://localhost" + pp + "   (Einzelspiel oder Mehrspiel wählen)");
  console.log("  Andere Geräte:  QR-Code im Spiel scannen" + (a ? "  oder  http://" + a + pp : ""));
  console.log("  Spielstände:    " + SAVES);
  console.log("Beenden: dieses Fenster schliessen oder Ctrl+C\n");
  if (OPEN) openBrowser("http://localhost" + pp);
});
