/* «Alle Karten»: eigene Karten gehen automatisch in die gemeinsame Online-Sammlung, alle sehen alle Karten.
   Ohne Internet bleibt alles auf dem Gerät und wird später hochgeladen.
   Ändern und löschen kann nur das Gerät, das die Karte gemacht hat (geheimer Schlüssel pro Gerät). */
import { trennen, zusammensetzen } from "./bildspeicher.js";
import { wo } from "./adresse.js";
const URL = "https://lnnxpkyzlhzrwubuojcs.supabase.co/rest/v1/karten";
const BURL = URL.replace(/\/karten$/, "/bilder");
const APIKEY = "sb_publishable_Xi0nudrre92CPCz_AvcHig__SfGfPvC";
export { URL as SAMMLUNG_URL, APIKEY as SAMMLUNG_KEY };
const ls = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
      /* voll */
    }
  }
};
const rnd = n => {
  const a = new Uint8Array(n);
  (globalThis.crypto || {}).getRandomValues
    ? crypto.getRandomValues(a)
    : a.forEach((x, i) => {
        a[i] = (Math.random() * 256) | 0;
      });
  return a;
};
const hex = a => Array.from(a, b => b.toString(16).padStart(2, "0")).join("");
const uuid = () => {
  const b = rnd(16);
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const h = hex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};
const schluessel = () => {
  let s = ls.get("av-schluessel", null);
  if (!s) {
    s = hex(rnd(24));
    ls.set("av-schluessel", s);
  }
  return s;
};
export const nameOf = t => ((t || "").match(/^name:\s*(.*)$/m) || [, "Karte"])[1].trim() || "Karte";
/* Feste Kennung einer eigenen Karte im Text («kennung: …»): bleibt bei Umbenennen und Ändern gleich, so findet der Abgleich die Karte sicher wieder */
const KID = /^kennung:\s*(\S+)\s*$/m;
export const kidOf = t => ((t || "").match(KID) || [])[1] || null;
export const mitKennung = (t, id) =>
  KID.test(t)
    ? t.replace(KID, "kennung: " + id)
    : /^name:.*$/m.test(t)
      ? t.replace(/^(name:.*)$/m, "$1\nkennung: " + id)
      : "kennung: " + id + "\n" + t;
/* Kopie einer Karte: ohne Kennung (bekommt eine eigene) */
export const ohneKennung = t => String(t || "").replace(/^kennung:.*(\r?\n|$)/m, "");
const body = t =>
  (t || "")
    .replace(/^name:.*$/m, "")
    .replace(/^kennung:.*$/m, "")
    .trim();
export const autor = { get: () => ls.get("av-autor", ""), set: v => ls.set("av-autor", String(v || "").slice(0, 40)) };
let OFF = false; /* für Tests: ?offline */
try {
  OFF = /[?&]offline\b/.test(wo.search) || wo.protocol === "about:";
} catch (e) {
  /* */
}
/* Datenbank-Funktion aufrufen (Melden, Verwaltung) */
export async function rpc(fn, args) {
  if (OFF) throw new Error("offline");
  const r = await fetch(URL.replace(/\/karten$/, "/rpc/") + fn, {
    method: "POST",
    headers: { apikey: APIKEY, "x-schluessel": schluessel(), "Content-Type": "application/json" },
    body: JSON.stringify(args || {})
  });
  const t = await r.text();
  if (!r.ok) {
    const e = new Error("HTTP " + r.status + " " + t.slice(0, 120));
    e.status = r.status;
    e.body = t;
    throw e;
  }
  return t ? JSON.parse(t) : null;
}
async function rest(method, q, data, prefer, base) {
  if (OFF) throw new Error("offline");
  const h = { apikey: APIKEY, "x-schluessel": schluessel() };
  if (data) h["Content-Type"] = "application/json";
  if (prefer) h.Prefer = prefer;
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const tm = ctl ? setTimeout(() => ctl.abort(), 12000) : 0;
  try {
    const r = await fetch((base || URL) + q, {
      method,
      headers: h,
      body: data ? JSON.stringify(data) : undefined,
      signal: ctl ? ctl.signal : undefined
    });
    if (!r.ok) {
      const e = new Error("HTTP " + r.status);
      e.status = r.status;
      throw e;
    }
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  } finally {
    clearTimeout(tm);
  }
}

/* Zeichnungen getrennt: Bilder einzeln in «bilder» (gleiche Bilder nur einmal), im Kartentext nur «@sha256».
   Gibt es die Tabelle (noch) nicht, geht die Karte wie früher mit den Bildern im Text. */
let bilderWeg = 0; /* Zeitpunkt, an dem die Tabelle fehlte: 10 Minuten nicht mehr fragen */
export const _bilderNeu = () => (bilderWeg = 0);
async function bilderHoch(t) {
  const r = trennen(t);
  if (!r.bilder.length || Date.now() - bilderWeg < 600000) return t;
  try {
    const da = await rest("GET", `?hash=in.(${r.bilder.map(b => b.hash).join(",")})&select=hash`, null, null, BURL);
    const have = new Set((da || []).map(x => x.hash));
    for (const b of r.bilder) if (!have.has(b.hash)) await rest("POST", "", b, "resolution=ignore-duplicates,return=minimal", BURL);
    return r.text;
  } catch (er) {
    if (er.status === 404 || er.status === 400 || er.status === 401 || er.status === 403) {
      bilderWeg = Date.now(); /* keine Tabelle: Bilder bleiben im Text */
      return t;
    }
    throw er;
  }
}
export const holeBilder = hs => rest("GET", `?hash=in.(${hs.join(",")})&select=hash,data`, null, null, BURL);
export const mitBildern = t => zusammensetzen(t, holeBilder);

/* Für den neuen Baukasten: alle geteilten Karten, der ganze Text einer Karte, hochladen, zurückziehen, melden */
export const geteilt = {
  liste: () => rest("GET", "?order=geaendert.desc&limit=300&select=id,art,name,autor,geaendert"),
  hole: async id => mitBildern((await rest("GET", `?id=eq.${id}&select=inhalt`))[0].inhalt),
  autor,
  /* Karte dieses Geräts hochladen: neu (ohne id) oder den neuen Stand. Liefert die Nummer. */
  async stelle({ id, art, name, text }) {
    const row = { art, name: name.slice(0, 80), inhalt: await bilderHoch(text), autor: autor.get() || null };
    if (id) {
      const r = await rest("PATCH", `?id=eq.${id}&select=id`, row, "return=representation");
      if (!Array.isArray(r) || r.length) return id;
    }
    const nr = id || uuid();
    await rest("POST", "", { id: nr, ...row }, "return=minimal"); /* 409: in der Verwaltung archiviert, bleibt weg */
    return nr;
  },
  weg: id => rest("DELETE", "?id=eq." + id),
  melden: id => rpc("karte_melden", { karte: id, grund: "" })
};

/* api: kind ("strasse"|"welt"), template, customs() → Texte, add(text) → Index, load(i), changed() (Liste neu zeichnen) */
export function sammlung(api) {
  const IDX = "av-karten-" + api.kind,
    ALL = "av-alle-" + api.kind;
  let idx = ls.get(IDX, null),
    all = ls.get(ALL, []),
    busy = false,
    again = false,
    tmr = 0,
    state = "";
  const tb = body(api.template);
  const skip = t => body(t) === tb || /^Zufall/.test(nameOf(t));
  if (!Array.isArray(idx)) idx = [];
  let gone = ls.get(IDX + "-weg", []);
  const save = () => {
    ls.set(IDX, idx);
    ls.set(IDX + "-weg", gone);
  };
  /* Liste der eigenen Karten mit der Liste im Spiel abgleichen.
     Zuerst über die Kennung im Text (sicher), sonst wie früher über gleichen Text, gleichen Namen oder die Stelle.
     gone: nur bei einer Änderung durch das Kind (nicht beim Start), und nie alles auf einmal (leere Liste = Speicher nicht gelesen) */
  function match(allowGone) {
    const cur = api.customs(),
      used = new Set(),
      out = new Array(cur.length);
    cur.forEach((t, i) => {
      const k = kidOf(t),
        j = k ? idx.findIndex((e, n) => !used.has(n) && e.id === k) : -1;
      if (j >= 0) {
        used.add(j);
        out[i] = idx[j];
      }
    });
    cur.forEach((t, i) => {
      if (out[i] || kidOf(t)) return;
      const j = idx.findIndex((e, k) => !used.has(k) && e.text === t);
      if (j >= 0) {
        used.add(j);
        out[i] = idx[j];
      }
    });
    cur.forEach((t, i) => {
      if (out[i] || kidOf(t)) return;
      const j = idx.findIndex((e, k) => !used.has(k) && nameOf(e.text) === nameOf(t));
      if (j >= 0) {
        used.add(j);
        out[i] = idx[j];
      }
    });
    const rest = idx.map((e, k) => k).filter(k => !used.has(k)),
      free = cur.map((t, i) => i).filter(i => !out[i] && !kidOf(cur[i]));
    if (rest.length && rest.length === free.length)
      free.forEach((i, n) => {
        used.add(rest[n]);
        out[i] = idx[rest[n]];
      });
    const lost = idx.filter((e, k) => !used.has(k) && e.own && e.sent);
    if (allowGone && !(cur.length === 0 && lost.length > 1)) lost.forEach(e => gone.push(e.id));
    const ids = new Set(),
      fixes = [];
    idx = cur.map((t, i) => {
      let e = out[i];
      if (!e) {
        const k = kidOf(t);
        const neu = !(k && !ids.has(k) && !idx.some(x => x.id === k));
        e = { id: neu ? uuid() : k, own: true };
        if (!neu) e.sent = ""; /* Karte hat schon eine Kennung: zuerst online ändern versuchen (sonst gäbe es sie doppelt) */
      }
      if (e.text !== t && !e.own && e.text != null)
        e = { id: uuid(), own: true, from: e.id }; /* fremde Karte verändert: wird zur eigenen Kopie */
      if (ids.has(e.id)) e = { id: uuid(), own: true }; /* doppelte Kennung (Kopie): eigene Kennung */
      ids.add(e.id);
      const n = Object.assign({}, e, { text: t });
      if (kidOf(t) !== n.id) fixes.push([i, n]);
      return n;
    });
    /* Kennung in den Text schreiben (einmal pro Karte) */
    fixes.forEach(([i, e]) => {
      const t2 = mitKennung(e.text, e.id);
      if (api.fix) {
        api.fix(i, t2);
        if (e.sent === e.text) e.sent = t2; /* nur die Kennung kam dazu: nicht «verändert» */
        e.text = t2;
      }
    });
    save();
  }
  async function flush() {
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    try {
      while (gone.length) {
        const id = gone[0];
        await rest("DELETE", "?id=eq." + id);
        gone.shift();
        save();
        all = all.filter(a => a.id !== id);
      }
      for (const e of idx.slice()) {
        if (!e.own || e.copy || e.sent === e.text || skip(e.text)) continue;
        const t = e.text,
          row = { art: api.kind, name: nameOf(t).slice(0, 80), inhalt: await bilderHoch(t), autor: autor.get() || null };
        let ok = null;
        if (e.sent != null)
          ok = await rest("PATCH", "?id=eq." + e.id + "&select=id", row, "return=representation")
            .then(r => (Array.isArray(r) && !r.length ? 0 : 1)) /* 0 geändert = gibt es online nicht (mehr): neu hochladen */
            .catch(er => {
              if (er.status === 403 || er.status === 404) return 0;
              throw er;
            });
        if (!ok)
          await rest("POST", "", Object.assign({ id: e.id }, row), "return=minimal").catch(async er => {
            if (er.status !== 409) throw er;
            if (e.reup) return; /* gibt es noch (in der Verwaltung archiviert): nicht nochmals als Kopie */
            e.id = uuid();
            await rest("POST", "", Object.assign({ id: e.id }, row), "return=minimal");
          });
        e.sent = t;
        save();
        const a = all.find(x => x.id === e.id),
          meta = { id: e.id, name: row.name, autor: row.autor, geaendert: new Date().toISOString(), mine: true };
        if (a) Object.assign(a, meta);
        else all.unshift(meta);
      }
      state = "ok";
    } catch (er) {
      state = "offline";
    }
    busy = false;
    ls.set(ALL, all);
    api.changed();
    if (again) {
      again = false;
      flush();
    }
  }
  async function refresh() {
    try {
      const q = `?art=eq.${api.kind}&order=geaendert.desc&limit=300&select=id,name,autor,geaendert`;
      const r0 = await rest("GET", q + ",empfohlen").catch(er => {
        if (er.status === 400) return rest("GET", q);
        throw er;
      }); /* «empfohlen» gibt es erst mit der Verwaltung */
      const r = r0.slice().sort((a, b) => (b.empfohlen ? 1 : 0) - (a.empfohlen ? 1 : 0));
      const mine = new Set(idx.filter(e => e.own).map(e => e.id));
      all = r.map(a => Object.assign(a, { mine: mine.has(a.id) }));
      ls.set(ALL, all);
      state = state === "offline" ? "ok" : state || "ok";
      await follow(r);
      await heal(r);
    } catch (er) {
      state = "offline";
    }
    api.changed();
    flush();
  }
  /* Heruntergeladene fremde Karten, die das Kind nicht verändert hat, folgen dem Original:
     umbenannt oder geändert → neuer Text, gelöscht → auch hier weg. */
  async function follow(rows) {
    if (!api.fix) return;
    const foreign = idx.filter(e => !e.own && e.sent === e.text);
    if (!foreign.length) return;
    const by = new Map(rows.map(a => [a.id, a])),
      missing = foreign.filter(e => !by.has(e.id)).map(e => e.id);
    let weg = new Set();
    if (missing.length) {
      /* nicht in der Liste (nur die neusten 300): nachfragen, ob es sie noch gibt */
      const da = await rest("GET", `?id=in.(${missing.join(",")})&select=id,geaendert`).catch(() => null);
      if (da) {
        const set = new Set(da.map(x => x.id));
        da.forEach(x => by.set(x.id, x));
        weg = new Set(missing.filter(id => !set.has(id)));
      }
    }
    for (const e of foreign) {
      const i = idx.indexOf(e);
      if (weg.has(e.id)) {
        if (api.remove) {
          idx.splice(i, 1);
          save();
          api.remove(i);
        }
        continue;
      }
      const a = by.get(e.id);
      if (!a || !a.geaendert || (e.at && a.geaendert <= e.at)) continue;
      if (!e.at) {
        e.at = a.geaendert; /* zum ersten Mal gesehen: Stand merken */
        save();
        continue;
      }
      const r = await rest("GET", `?id=eq.${e.id}&select=inhalt,geaendert`).catch(() => null);
      if (!r || !r[0]) continue;
      const t = mitKennung(await mitBildern(r[0].inhalt), e.id),
        k = idx.indexOf(e);
      if (k < 0 || e.text !== e.sent) continue; /* inzwischen selber verändert */
      e.text = e.sent = t;
      e.at = r[0].geaendert;
      save();
      api.fix(k, t);
    }
  }
  /* Eigene Karten, die online fehlen (z. B. vom Fehler «Strasse/Hinüber», der Karten online löschte), nochmals hochladen.
     Einmal pro Karte: Hat sie jemand in der Verwaltung gelöscht und sie fehlt wieder, bleibt sie weg. */
  async function heal(rows) {
    const da = new Set(rows.map(a => a.id)),
      miss = idx.filter(e => e.own && e.sent && !e.reup && !da.has(e.id) && !gone.includes(e.id));
    if (!miss.length) return;
    const r = await rest("GET", `?id=in.(${miss.map(e => e.id).join(",")})&select=id`).catch(() => null);
    if (!r) return;
    const ok = new Set(r.map(x => x.id));
    let n = 0;
    miss.forEach(e => {
      if (ok.has(e.id)) return;
      e.sent = null;
      e.reup = true;
      n++;
    });
    if (n) {
      save();
      setTimeout(flush, 200);
    }
  }
  async function play(id) {
    const have = idx.findIndex(e => e.id === id || e.from === id);
    if (have >= 0) {
      api.load(have);
      return true;
    }
    try {
      const r = await rest("GET", `?id=eq.${id}&select=inhalt,autor,geaendert`);
      if (!r || !r[0]) return false;
      const t = mitKennung(await mitBildern(r[0].inhalt), id);
      idx.push({ id, own: false, text: t, sent: t, at: r[0].geaendert });
      save();
      const i = api.add(t);
      match(false);
      api.load(i);
      return true;
    } catch (er) {
      state = "offline";
      api.changed();
      return false;
    }
  }
  function changed() {
    match(true);
    clearTimeout(tmr);
    tmr = setTimeout(flush, 1200);
  }
  /* Kopie beim gemeinsamen Bauen (Mitbau-Gerät): nicht hochladen, das macht das Server-Gerät. War sie schon oben, wieder entfernen. */
  function markCopy(i) {
    match(false);
    const e = idx[i];
    if (!e || e.copy) return;
    e.copy = true;
    if (e.own && e.sent != null) {
      gone.push(e.id);
      e.sent = null;
    }
    save();
    clearTimeout(tmr);
    tmr = setTimeout(flush, 1200);
  }
  match(false);
  setTimeout(refresh, 400);
  try {
    window.addEventListener("online", () => refresh());
    /* andere Fenster auf diesem Gerät: deren Stand übernehmen */
    window.addEventListener("storage", ev => {
      if (ev.key === IDX) idx = ls.get(IDX, idx) || idx;
      if (ev.key === IDX + "-weg") gone = ls.get(IDX + "-weg", gone) || gone;
    });
    /* regelmässig nachsehen (Umbenennen und Löschen auf anderen Geräten), nur wenn die Seite sichtbar ist */
    const tick = () => {
      if (document.visibilityState === "visible" && !OFF) refresh();
    };
    setInterval(tick, 60000);
    document.addEventListener("visibilitychange", tick);
  } catch (e) {
    /* */
  }
  return {
    changed,
    refresh,
    play,
    flush,
    markCopy,
    melden: (id, grund) => rpc("karte_melden", { karte: id, grund: grund || "" }),
    state: () => state,
    list: () => all,
    mine: () => idx.filter(e => e.own && !skip(e.text)).length,
    pending: () => idx.filter(e => e.own && !skip(e.text) && e.sent !== e.text).length + gone.length,
    isMine: id => idx.some(e => e.id === id && e.own),
    here: id => idx.some(e => e.id === id || e.from === id)
  };
}
