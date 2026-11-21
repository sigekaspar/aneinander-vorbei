/* «Alle Karten»: eigene Karten gehen automatisch in die gemeinsame Online-Sammlung, alle sehen alle Karten.
   Ohne Internet bleibt alles auf dem Gerät und wird später hochgeladen.
   Ändern und löschen kann nur das Gerät, das die Karte gemacht hat (geheimer Schlüssel pro Gerät). */
const URL = "https://lnnxpkyzlhzrwubuojcs.supabase.co/rest/v1/karten";
const APIKEY = "sb_publishable_Xi0nudrre92CPCz_AvcHig__SfGfPvC";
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
const body = t => (t || "").replace(/^name:.*$/m, "").trim();
export const autor = { get: () => ls.get("av-autor", ""), set: v => ls.set("av-autor", String(v || "").slice(0, 40)) };
let OFF = false; /* für Tests: ?offline */
try {
  OFF = /[?&]offline\b/.test(location.search) || location.protocol === "about:";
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
async function rest(method, q, data, prefer) {
  if (OFF) throw new Error("offline");
  const h = { apikey: APIKEY, "x-schluessel": schluessel() };
  if (data) h["Content-Type"] = "application/json";
  if (prefer) h.Prefer = prefer;
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const tm = ctl ? setTimeout(() => ctl.abort(), 12000) : 0;
  try {
    const r = await fetch(URL + q, {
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
  /* Liste der eigenen Karten mit der Liste im Spiel abgleichen (es ändert sich immer nur eine Sache auf einmal) */
  function match() {
    const cur = api.customs(),
      used = new Set(),
      out = new Array(cur.length);
    cur.forEach((t, i) => {
      const j = idx.findIndex((e, k) => !used.has(k) && e.text === t);
      if (j >= 0) {
        used.add(j);
        out[i] = idx[j];
      }
    });
    cur.forEach((t, i) => {
      if (out[i]) return;
      const j = idx.findIndex((e, k) => !used.has(k) && nameOf(e.text) === nameOf(t));
      if (j >= 0) {
        used.add(j);
        out[i] = idx[j];
      }
    });
    const rest = idx.map((e, k) => k).filter(k => !used.has(k)),
      free = cur.map((t, i) => i).filter(i => !out[i]);
    if (rest.length === free.length)
      free.forEach((i, n) => {
        used.add(rest[n]);
        out[i] = idx[rest[n]];
      });
    idx.forEach((e, k) => {
      if (!used.has(k) && e.own && e.sent) gone.push(e.id);
    });
    idx = cur.map((t, i) => {
      let e = out[i];
      if (!e) e = { id: uuid(), own: true };
      if (e.text !== t && !e.own) e = { id: uuid(), own: true, from: e.id }; /* fremde Karte verändert: wird zur eigenen Kopie */
      return Object.assign({}, e, { text: t });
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
          row = { art: api.kind, name: nameOf(t).slice(0, 80), inhalt: t, autor: autor.get() || null };
        let ok = null;
        if (e.sent != null)
          ok = await rest("PATCH", "?id=eq." + e.id, row, "return=minimal")
            .then(() => 1)
            .catch(er => {
              if (er.status === 403 || er.status === 404) return 0;
              throw er;
            });
        if (!ok)
          await rest("POST", "", Object.assign({ id: e.id }, row), "return=minimal").catch(async er => {
            if (er.status !== 409) throw er;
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
    } catch (er) {
      state = "offline";
    }
    api.changed();
    flush();
  }
  async function play(id) {
    const have = idx.findIndex(e => e.id === id || e.from === id);
    if (have >= 0) {
      api.load(have);
      return true;
    }
    try {
      const r = await rest("GET", `?id=eq.${id}&select=inhalt,autor`);
      if (!r || !r[0]) return false;
      idx.push({ id, own: false, text: r[0].inhalt, sent: r[0].inhalt });
      save();
      const i = api.add(r[0].inhalt);
      match();
      api.load(i);
      return true;
    } catch (er) {
      state = "offline";
      api.changed();
      return false;
    }
  }
  function changed() {
    match();
    clearTimeout(tmr);
    tmr = setTimeout(flush, 1200);
  }
  /* Kopie beim gemeinsamen Bauen (Mitbau-Gerät): nicht hochladen, das macht das Server-Gerät. War sie schon oben, wieder entfernen. */
  function markCopy(i) {
    match();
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
  match();
  setTimeout(refresh, 400);
  try {
    window.addEventListener("online", () => refresh());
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
