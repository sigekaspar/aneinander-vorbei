// Aneinander vorbei · Server für das Spielen im gleichen Raum
// Läuft gleich auf allen Systemen:
//   node server.js                      (Spieldatei «Aneinander vorbei.html» und Ordner «Druckvorlagen» daneben)
//   als Programmdatei (Windows, Mac, Linux): Spiel und Druckvorlagen sind eingebaut, der Browser öffnet sich selbst
//   in der Android-App (nodejs-mobile): die App setzt AV_DATA und AV_IP
// Keine weiteren Pakete, kein Internet. Spielstände liegen im Ordner «spielstaende».
const http = require("http"),
  fs = require("fs"),
  path = require("path"),
  os = require("os"),
  cp = require("child_process");

let sea = null;
try {
  sea = require("node:sea");
  if (!sea.isSea()) sea = null;
} catch (e) {
  sea = null;
}
const DIR = __dirname;
const DATA = process.env.AV_DATA || (sea ? path.dirname(process.execPath) : DIR);
const SAVES = path.join(DATA, "spielstaende");
const OPEN = process.env.AV_OPEN ? process.env.AV_OPEN === "1" : !!sea;
let PORT = +process.env.PORT || 8080;
const groups = { strasse: new Map(), hinueber: new Map(), welt: new Map(), waben: new Map(), bahn: new Map(), kanal: new Map(), flug: new Map(), auftrag: new Map(), bauen: new Map(), bauens: new Map(), bauenh: new Map(), bauena: new Map(), bauenw: new Map(), bauenwa: new Map(), wabena: new Map(), fussn: new Map(), fussk: new Map(), fussw: new Map(), bauenb: new Map(), bauenk: new Map(), bauenf: new Map(), bauenl: new Map() };

/* Spielleitung sperren: Nur das Gerät, auf dem der Server läuft, ist automatisch Spielleitung.
   Ein anderes Gerät braucht den 4-stelligen Leitungs-Code (steht im Fenster des Servers und bei der Spielleitung). */
const crypto = require("crypto");
const CODE = /^\d{4,8}$/.test(process.env.AV_CODE || "") ? process.env.AV_CODE : String(crypto.randomInt(1000, 10000));
const TOKENS = new Set(),
  FAILS = new Map();
const HOST_ONLY = new Set(["state", "move", "bau-state", "bau-bilder"]);
const ipOf = req => String(req.socket.remoteAddress || "").replace(/^::ffff:/, "");
function cookie(req, k) {
  const m = new RegExp("(?:^|;\\s*)" + k + "=([^;]+)").exec(req.headers.cookie || "");
  return m ? decodeURIComponent(m[1]) : "";
}
function isLeader(req) {
  const ip = ipOf(req);
  if (process.env.AV_NOLOCAL !== "1" && (ip === "127.0.0.1" || ip === "::1" || addresses().includes(ip))) return true; // AV_NOLOCAL=1 nur zum Testen
  return TOKENS.has(cookie(req, "av_leitung"));
}
function lockPage(res, back, msg) {
  res.writeHead(403, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
  res.end(`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Spielleitung</title>
<style>body{font-family:system-ui,sans-serif;max-width:420px;margin:12vh auto;padding:0 20px;color:#1d1d1d}h1{font-size:26px}input{font-size:28px;width:6em;letter-spacing:.2em;padding:8px;border:2px solid #1d1d1d;border-radius:12px;text-align:center}
button{font-size:20px;padding:10px 22px;border:2px solid #1d1d1d;border-radius:14px;background:#ffd23a;margin-left:8px}.m{color:#b3261e}a{color:#1d1d1d}</style>
<h1>Spielleitung</h1><p>Die Spielleitung ist auf dem Gerät, auf dem das Spiel gestartet wurde. Auf einem anderen Gerät braucht es den <b>Leitungs-Code</b>. Er steht bei der Spielleitung und im Fenster des Servers.</p>
${msg ? `<p class="m">${msg}</p>` : ""}<form method="post" action="/leitung-code"><input type="hidden" name="back" value="${String(back).replace(/[^\w\/-]/g, "")}">
<input name="code" inputmode="numeric" autocomplete="off" autofocus maxlength="8" aria-label="Leitungs-Code"><button>Weiter</button></form>
<p><a href="${
    String(back)
      .replace(/\/leitung\/?$/, "")
      .replace(/[^\w\/-]/g, "") || "/"
  }">Ohne Code mitspielen</a></p></html>`);
}

/* Dateien: eingebaut (Programmdatei) oder neben server.js */
const GAMEFILE = ["Aneinander vorbei.html", "index.html"].map(f => path.join(DIR, f)).find(f => fs.existsSync(f));
function readGame(cb) {
  if (sea) {
    try {
      return cb(null, Buffer.from(sea.getAsset("game.html")));
    } catch (e) {
      return cb(e);
    }
  }
  if (!GAMEFILE) return cb(new Error("Spieldatei fehlt neben server.js"));
  fs.readFile(GAMEFILE, cb);
}
/* Spiel einmal vorbereiten: gepackt (gzip, etwa halb so gross) und mit Fingerabdruck (ETag).
   So lädt ein Handy im WLAN die 6 MB nur einmal; beim nächsten Seitenwechsel antwortet der Server «unverändert» (304). */
const zlib = require("zlib");
let gameCache = null;
function readGamePacked(cb) {
  const key = sea ? "sea" : GAMEFILE && fs.existsSync(GAMEFILE) ? String(fs.statSync(GAMEFILE).mtimeMs) + ":" + fs.statSync(GAMEFILE).size : "";
  if (gameCache && gameCache.key === key) return cb(null, gameCache);
  readGame((e, b) => {
    if (e) return cb(e);
    zlib.gzip(b, { level: 6 }, (ze, gz) => {
      gameCache = { key, raw: b, gz: ze ? null : gz, etag: '"' + crypto.createHash("sha1").update(b).digest("hex").slice(0, 20) + '"' };
      cb(null, gameCache);
    });
  });
}
function sendGame(req, res) {
  readGamePacked((e, g) => {
    if (e) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(e.message);
      return;
    }
    /* «no-cache»: der Browser fragt jedes Mal nach, ob es eine neue Version gibt (Updates kommen sofort an) */
    const head = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache", ETag: g.etag, Vary: "Accept-Encoding" };
    if (String(req.headers["if-none-match"] || "").split(/\s*,\s*/).includes(g.etag)) {
      res.writeHead(304, head);
      res.end();
      return;
    }
    const gz = g.gz && /\bgzip\b/.test(String(req.headers["accept-encoding"] || ""));
    if (gz) head["Content-Encoding"] = "gzip";
    const body = gz ? g.gz : g.raw;
    head["Content-Length"] = body.length;
    res.writeHead(200, head);
    res.end(req.method === "HEAD" ? undefined : body);
  });
}
function readDruck(name, cb) {
  if (sea) {
    try {
      return cb(null, Buffer.from(sea.getAsset("Druckvorlagen/" + name)));
    } catch (e) {
      /* weiter auf der Festplatte suchen */
    }
  }
  fs.readFile(path.join(DIR, "Druckvorlagen", name), (e, b) => {
    if (!e || DATA === DIR) return cb(e, b);
    fs.readFile(path.join(DATA, "Druckvorlagen", name), cb);
  });
}

function addresses() {
  const out = [];
  try {
    for (const l of Object.values(os.networkInterfaces()))
      for (const a of l || []) if ((a.family === "IPv4" || a.family === 4) && !a.internal) out.push(a.address);
  } catch (e) {
    /* Android verbietet das Auslesen: Adresse kommt dann von der App oder vom Startskript */
  }
  let extra = process.env.AV_IP || "";
  if (process.env.AV_IPFILE)
    try {
      extra += " " + fs.readFileSync(process.env.AV_IPFILE, "utf8");
    } catch (e) {
      /* noch keine Datei */
    }
  for (const a of extra.split(/[\s,]+/)) if (/^\d+\.\d+\.\d+\.\d+$/.test(a) && !a.startsWith("127.") && !out.includes(a)) out.push(a);
  return out;
}
const GRUPPEN = ["strasse", "hinueber", "welt", "waben", "bahn", "kanal", "flug", "auftrag", "bauen", "bauens", "bauenh", "bauena", "bauenw", "bauenwa", "wabena", "fussn", "fussk", "fussw", "bauenb", "bauenk", "bauenf", "bauenl"];
function groupOf(req, u) {
  const g = u.searchParams.get("g");
  if (GRUPPEN.includes(g)) return g;
  const ref = req.headers.referer ? new URL(req.headers.referer).pathname : "";
  if (/\/bahn(\/|$)/.test(ref)) return "bahn";
  if (/\/kanal(\/|$)/.test(ref)) return "kanal";
  if (/\/flug(\/|$)/.test(ref)) return "flug";
  return /bauen-strasse/.test(ref)
    ? "bauens"
    : /bauen-hinueber/.test(ref)
      ? "bauenh"
      : /bauen-auftrag/.test(ref)
        ? "bauena"
        : /bauen/.test(ref)
      ? "bauen"
      : /waben/.test(ref)
        ? "waben"
      : /hinueber/.test(ref)
        ? "hinueber"
        : /auftrag/.test(ref)
          ? "auftrag"
          : /strasse/.test(ref)
            ? "strasse"
            : "welt";
}
/* Stabil bleiben: Schreiben auf eine abgerissene Verbindung darf den Server nie beenden. */
function put(c, d) {
  try {
    if (!c.res.writableEnded && !c.res.destroyed) c.res.write(d);
  } catch (e) {
    /* Gerät weg */
  }
}
/* Der letzte Spielstand jeder Gruppe wird aufbewahrt: Wer (wieder) verbindet, bekommt ihn sofort, auch wenn die Spielleitung gerade im Hintergrund ist. */
const LAST = {};
const SEEN = new Map(); /* Geräte auf der Startseite: id → {name, t} */
function broadcast(g, msg) {
  const d = "data: " + JSON.stringify(msg) + "\n\n";
  if (msg.type === "state" || msg.type === "bau-state") LAST[g] = d;
  for (const c of groups[g].values()) put(c, d);
}
function clients(g) {
  broadcast(g, { type: "clients", list: [...groups[g].entries()].map(([id, c]) => ({ id, name: c.name, role: c.role })) });
}
function json(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
}
function body(req, max, cb) {
  let b = "";
  req.on("data", d => {
    b += d;
    if (b.length > max) req.destroy();
  });
  req.on("end", () => cb(b));
}
const safe = s =>
  String(s || "Spiel")
    .replace(/[^\wäöüÄÖÜ -]/g, "")
    .trim()
    .slice(0, 40) || "Spiel";

function openBrowser(url) {
  try {
    if (process.platform === "win32") cp.spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
    else if (process.platform === "darwin") cp.spawn("open", [url], { detached: true, stdio: "ignore" }).unref();
    else if (process.platform !== "android")
      cp.spawn("xdg-open", [url], { detached: true, stdio: "ignore" })
        .on("error", () => {})
        .unref();
  } catch (e) {
    /* dann öffnet man die Adresse selbst */
  }
}

process.on("uncaughtException", e => {
  console.error("Fehler (Server läuft weiter):", e && e.message);
});
process.on("unhandledRejection", e => {
  console.error("Fehler (Server läuft weiter):", e && e.message);
});
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"),
    p = decodeURIComponent(u.pathname);
  if (p === "/leitung-code" && req.method === "POST")
    return body(req, 2000, b => {
      const q = new URLSearchParams(b),
        back = (q.get("back") || "/").replace(/[^\w\/-]/g, "") || "/",
        ip = ipOf(req),
        f = FAILS.get(ip) || { n: 0, until: 0 };
      if (f.until > Date.now()) return lockPage(res, back, "Zu viele falsche Versuche. Bitte eine Minute warten.");
      if ((q.get("code") || "").trim() !== CODE) {
        f.n++;
        if (f.n >= 5) {
          f.until = Date.now() + 60000;
          f.n = 0;
        }
        FAILS.set(ip, f);
        return lockPage(res, back, "Der Code stimmt nicht.");
      }
      FAILS.delete(ip);
      const t = crypto.randomBytes(18).toString("hex");
      TOKENS.add(t);
      res.writeHead(303, { Location: back, "Set-Cookie": `av_leitung=${t}; Path=/; HttpOnly; SameSite=Lax` });
      res.end();
    });
  if (p === "/leitcode") return isLeader(req) ? json(res, 200, { code: CODE }) : json(res, 403, { ok: 0 });
  if (/\/leitung\/?$/.test(p) && !isLeader(req)) return lockPage(res, p, "");
  /* Für die Startseite der Mitspielenden: welche Spiele laufen gerade (mit Spielleitung)? */
  if (p === "/laufend") {
    /* Geräte auf der Startseite fragen alle paar Sekunden: so weiss die Spielleitung, wer da ist */
    const lead = isLeader(req),
      sid = (u.searchParams.get("id") || "").slice(0, 40);
    if (sid && !lead) SEEN.set(sid, { name: (u.searchParams.get("name") || "").slice(0, 30), t: Date.now() });
    for (const [k, v] of SEEN) if (Date.now() - v.t > 12000) SEEN.delete(k);
    const inGame = new Set();
    const geraete = [];
    if (lead) {
      for (const [g, m] of Object.entries(groups))
        for (const [id, c] of m)
          if (c.role !== "host") {
            inGame.add(id);
            geraete.push({ name: c.name || "Gerät", wo: g });
          }
      for (const [id, v] of SEEN) if (!inGame.has(id)) geraete.push({ name: v.name || "", wo: "start" });
    }
    return json(res, 200, {
      leader: lead,
      ...(lead ? { geraete } : {}),
      spiele: Object.entries(groups).map(([g, m]) => {
        const l = [...m.values()];
        let titel = "";
        try {
          const d = JSON.parse((LAST[g] || "").replace(/^data: /, ""));
          titel = (d.game && d.game.name) || d.title || (d.model && d.model.name) || "";
        } catch (e) {
          /* noch kein Stand */
        }
        return { g, host: l.some(c => c.role === "host"), n: l.filter(c => c.role !== "host").length, titel: String(titel).slice(0, 60) };
      })
    });
  }
  if (p === "/ping")
    return json(res, 200, {
      ok: 1,
      app: "aneinander-vorbei",
      platform: process.platform,
      arch: process.arch,
      port: PORT,
      addresses: addresses(),
      host: os.hostname().replace(/\.local$/, "") + ".local"
    });
  if (p === "/events") {
    const g = groupOf(req, u),
      id = u.searchParams.get("id") || Math.random().toString(36).slice(2);
    req.socket.setKeepAlive(true, 10000);
    req.socket.setTimeout(0);
    res.on("error", () => {});
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-store",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no"
    });
    res.write("retry: 1500\n: hallo\n\n");
    const old = groups[g].get(id);
    if (old)
      try {
        old.res.end();
      } catch (e) {
        /* schon zu */
      }
    let role = u.searchParams.get("role") || "player";
    if (role === "host" && !isLeader(req)) role = "player";
    groups[g].set(id, { res, ip: ipOf(req), name: u.searchParams.get("name") || "Gerät", role });
    clients(g);
    if (LAST[g] && role !== "host") put({ res }, LAST[g]);
    /* Lebenszeichen alle 8 Sekunden: hält WLAN und Hotspot wach, und die Geräte merken eine tote Verbindung */
    const ping = setInterval(() => put({ res }, 'data: {"type":"ping"}\n\n'), 8000);
    req.on("close", () => {
      clearInterval(ping);
      const c = groups[g].get(id);
      if (c && c.res === res) {
        groups[g].delete(id);
        clients(g);
      }
    });
    return;
  }
  if (p === "/send" && req.method === "POST")
    return body(req, 2e7, b => {
      try {
        const g = groupOf(req, u),
          m = JSON.parse(b),
          c = groups[g].get(m.from);
        const ok = c && c.ip === ipOf(req) && (!HOST_ONLY.has(m.type) || (c.role === "host" && isLeader(req)));
        if (ok) broadcast(g, m);
      } catch (e) {
        /* kaputte Nachricht */
      }
      res.writeHead(204);
      res.end();
    });
  if (p === "/save" && req.method === "POST" && !isLeader(req)) return json(res, 403, { ok: 0 });
  if (p === "/save" && req.method === "POST")
    return body(req, 3e7, b => {
      try {
        const { name, data } = JSON.parse(b);
        fs.mkdirSync(SAVES, { recursive: true });
        const d = new Date(),
          st = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`;
        const file = `${st} ${data.kind} ${safe(name)}.json`;
        fs.writeFileSync(path.join(SAVES, file), JSON.stringify(data, null, 1));
        json(res, 200, { ok: 1, file });
      } catch (e) {
        json(res, 400, { ok: 0 });
      }
    });
  if (p === "/saves") {
    let list = [];
    try {
      list = fs
        .readdirSync(SAVES)
        .filter(f => f.endsWith(".json"))
        .sort()
        .reverse()
        .map(f => {
          try {
            const d = JSON.parse(fs.readFileSync(path.join(SAVES, f), "utf8"));
            const m = (d.game.start || 0) + (d.game.round || 0);
            return {
              file: f,
              kind: d.kind,
              title:
                d.kind === "bau"
                  ? d.title || "Welt"
                  : `${d.game.name || "Spiel"} um ${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`,
              when: f.slice(0, 16)
            };
          } catch (e) {
            return null;
          }
        })
        .filter(s => s && (!u.searchParams.get("kind") || s.kind === u.searchParams.get("kind")));
    } catch (e) {
      /* noch keine */
    }
    return json(res, 200, list);
  }
  if (p.startsWith("/saves/")) {
    const f = path.join(SAVES, path.basename(p));
    return fs.readFile(f, (e, b) => {
      if (e) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(b);
    });
  }
  if (p.startsWith("/Druckvorlagen/")) {
    const n = path.basename(p);
    return readDruck(n, (e, b) => {
      if (e) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Druckvorlage nicht gefunden");
        return;
      }
      res.writeHead(200, {
        "Content-Type": n.endsWith(".pdf") ? "application/pdf" : "application/octet-stream",
        "Content-Disposition": "inline"
      });
      res.end(b);
    });
  }
  if (p === "/favicon.ico") {
    res.writeHead(204);
    res.end();
    return;
  }
  // alles andere: das Spiel (eine Datei, entscheidet selbst anhand der Adresse)
  sendGame(req, res);
});

let tries = 0;
server.on("error", e => {
  if (e.code !== "EADDRINUSE" || tries > 10) {
    console.error("Der Server konnte nicht starten:", e.message);
    return;
  }
  // Läuft das Spiel schon? Dann nur den Browser öffnen.
  http
    .get({ host: "127.0.0.1", port: PORT, path: "/ping", timeout: 1500 }, r => {
      let b = "";
      r.on("data", d => {
        b += d;
      });
      r.on("end", () => {
        if (/aneinander-vorbei/.test(b)) {
          console.log("Aneinander vorbei läuft schon: http://localhost:" + PORT);
          if (OPEN) openBrowser("http://localhost:" + PORT);
          setTimeout(() => process.exit(0), 3000);
        } else {
          tries++;
          PORT++;
          server.listen(PORT);
        }
      });
    })
    .on("error", () => {
      tries++;
      PORT++;
      server.listen(PORT);
    });
});
server.keepAliveTimeout = 65000;
server.headersTimeout = 70000;
server.requestTimeout = 0;
server.listen(PORT, () => {
  const pp = PORT === 80 ? "" : ":" + PORT,
    a = addresses()[0];
  console.log("\nAneinander vorbei läuft.");
  console.log("  Dieses Gerät:   http://localhost" + pp + "   (Einzelspiel oder Mehrspiel wählen)");
  console.log("  Andere Geräte:  QR-Code im Spiel scannen" + (a ? "  oder  http://" + a + pp : ""));
  console.log("  Spielstände:    " + SAVES);
  console.log("  Leitungs-Code:  " + CODE + "   (nur nötig, um die Spielleitung auf einem anderen Gerät zu öffnen)");
  console.log("Beenden: dieses Fenster schliessen oder Ctrl+C\n");
  if (OPEN) openBrowser("http://localhost" + pp);
});
