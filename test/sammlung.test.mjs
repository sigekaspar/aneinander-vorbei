/* Abgleich der eigenen Karten («Alle Karten»): zwei Geräte gegen einen kleinen Ersatz-Server.
   Erstellen, Umbenennen, Ändern, Kopieren, Löschen – auf einem Gerät und über zwei Geräte. */
let bad = 0;
const ok = (name, cond, info) => {
  console.log((cond ? "ok    " : "FEHLER") + " " + name + (cond ? "" : " " + JSON.stringify(info)));
  if (!cond) bad++;
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* Ersatz-Server: Tabelle karten, ändern und löschen nur mit dem Schlüssel des Geräts, das die Karte gemacht hat */
const rows = new Map();
let bilderTab = null,
  bilderPosts = 0;
let clock = Date.parse("2026-11-21T08:00:00Z");
const now = () => new Date((clock += 1000)).toISOString();
globalThis.fetch = async (url, o = {}) => {
  const u = new URL(url),
    key = (o.headers || {})["x-schluessel"],
    q = u.searchParams,
    res = (st, body) => ({ ok: st < 300, status: st, text: async () => (body == null ? "" : JSON.stringify(body)) });
  if (u.pathname.endsWith("/bilder")) {
    if (!bilderTab) return res(404);
    if (o.method === "GET") {
      const hs = (/^in\.\((.*)\)$/.exec(q.get("hash") || "") || [, ""])[1].split(",");
      return res(200, [...bilderTab.values()].filter(b => hs.includes(b.hash)).map(b => (/data/.test(q.get("select")) ? b : { hash: b.hash })));
    }
    const d = JSON.parse(o.body);
    bilderPosts++;
    if (!bilderTab.has(d.hash)) bilderTab.set(d.hash, d);
    return res(201);
  }
  const idEq = (q.get("id") || "").replace(/^eq\./, ""),
    idIn = /^in\.\((.*)\)$/.exec(q.get("id") || "");
  if (o.method === "GET") {
    let l = [...rows.values()];
    if (q.get("art")) l = l.filter(r => r.art === q.get("art").replace(/^eq\./, ""));
    if (idIn) l = l.filter(r => idIn[1].split(",").includes(r.id));
    else if (idEq) l = l.filter(r => r.id === idEq);
    l.sort((a, b) => (a.geaendert < b.geaendert ? 1 : -1));
    return res(200, l.map(r => ({ id: r.id, name: r.name, autor: r.autor, geaendert: r.geaendert, inhalt: r.inhalt })));
  }
  if (o.method === "POST") {
    const d = JSON.parse(o.body);
    if (rows.has(d.id)) return res(409);
    rows.set(d.id, { ...d, key, geaendert: now() });
    return res(201);
  }
  const r = rows.get(idEq);
  if (o.method === "PATCH" && (!r || r.key !== key)) return res(200, []); /* wie PostgREST: nichts geändert */
  if (!r) return res(204);
  if (r.key !== key) return res(403);
  if (o.method === "PATCH") {
    Object.assign(r, JSON.parse(o.body), { geaendert: now() });
    return res(200, [{ id: r.id }]);
  }
  if (o.method === "DELETE") {
    rows.delete(idEq);
    return res(204);
  }
  return res(400);
};

/* Gerät = eigener Browser-Speicher + eigene Liste der eigenen Karten */
const store = () => {
  const M = new Map();
  return { getItem: k => (M.has(k) ? M.get(k) : null), setItem: (k, v) => M.set(k, String(v)), removeItem: k => M.delete(k), M };
};
const { sammlung, kidOf } = await import("../src/sammlung.js");
const TPL = "name: Meine Welt\nstart: 7:30";
function device(name) {
  const st = store(),
    customs = [];
  globalThis.localStorage = st;
  const api = {
    kind: "welt",
    template: TPL,
    customs: () => customs,
    add: t => (customs.push(t), customs.length - 1),
    load: () => {},
    fix: (k, t) => (customs[k] = t),
    remove: k => customs.splice(k, 1),
    changed: () => {}
  };
  const S = sammlung(api);
  return { name, st, customs, S, use: () => (globalThis.localStorage = st) };
}
const welt = (n, extra) => `name: ${n}\nstart: 7:30\nkarte: 2 1${extra ? "\n" + extra : ""}`;
const online = () => [...rows.values()].map(r => r.name).sort();

const A = device("A");
await sleep(600);
/* 1. Erstellen */
A.use();
A.customs.push(welt("Brücke"));
A.S.changed();
await sleep(1300);
await A.S.flush();
ok("Erstellen: online", online().join() === "Brücke", online());
const id = kidOf(A.customs[0]);
ok("Erstellen: Kennung im Text", !!id && rows.has(id), A.customs[0]);

/* 2. Umbenennen und gleichzeitig ändern: gleiche Karte (keine zweite) */
A.customs[0] = A.customs[0].replace("name: Brücke", "name: Grosse Brücke") + "\nort: X 0 0 N";
A.S.changed();
await sleep(1300);
await A.S.flush();
ok("Umbenennen + ändern: gleiche Karte", online().join() === "Grosse Brücke" && kidOf(A.customs[0]) === id, online());

/* 3. Reihenfolge ändern, eine neu, eine umbenennen (mehrere Sachen auf einmal) */
A.customs.unshift(welt("Neu"));
A.customs[1] = A.customs[1].replace("name: Grosse Brücke", "name: Brücke 2");
A.S.changed();
await sleep(1300);
await A.S.flush();
ok("mehrere Änderungen auf einmal: richtig zugeordnet", online().join() === "Brücke 2,Neu" && kidOf(A.customs[1]) === id, online());

/* 4. Kopie: eigene Kennung, zweite Karte online */
A.customs.push(A.customs[1].replace(/name: .*/, "name: Brücke 2 (Kopie)"));
A.S.changed();
await sleep(1300);
await A.S.flush();
ok("Kopie mit gleicher Kennung bekommt eine eigene", online().length === 3 && kidOf(A.customs[2]) !== id, online());

/* 5. Gerät B holt die Karte */
const B = device("B");
await sleep(600);
B.use();
await B.S.play(id);
ok("Gerät B: Karte geholt, mit Kennung", B.customs.length === 1 && kidOf(B.customs[0]) === id, B.customs);

/* 6. A benennt um → B folgt */
A.use();
A.customs[1] = A.customs[1].replace("name: Brücke 2", "name: Brücke drei");
A.S.changed();
await sleep(1300);
await A.S.flush();
B.use();
await B.S.refresh();
await sleep(50);
ok("Umbenennen auf A erscheint auf B", /name: Brücke drei/.test(B.customs[0] || ""), B.customs);

/* 7. B ändert seine Kopie → eigene Karte, folgt nicht mehr */
B.customs[0] = B.customs[0] + "\nort: Y 1 0 N";
B.S.changed();
await sleep(1300);
await B.S.flush();
ok("B verändert: eigene Kopie mit neuer Kennung", kidOf(B.customs[0]) !== id && online().length === 4, [kidOf(B.customs[0]), online()]);

/* 8. A löscht → unveränderte Kopie auf einem dritten Gerät verschwindet auch */
const C = device("C");
await sleep(600);
C.use();
await C.S.play(id);
A.use();
A.customs.splice(1, 1);
A.S.changed();
await sleep(1300);
await A.S.flush();
ok("Löschen auf A: online weg", !rows.has(id), online());
C.use();
await C.S.refresh();
await sleep(50);
ok("Löschen auf A: unveränderte Kopie auf C weg", C.customs.length === 0, C.customs);
B.use();
await B.S.refresh();
await sleep(50);
ok("Löschen auf A: veränderte Kopie auf B bleibt", B.customs.length === 1, B.customs);

/* 9. Schutz: leere Liste (Speicher nicht gelesen) löscht nicht alles online */
A.use();
const vorher = online().length;
A.customs.splice(0, A.customs.length);
A.S.changed();
await sleep(1300);
await A.S.flush();
ok("leere Liste löscht nicht alles online", online().length === vorher, online());

/* 9b. Liste auf dem Gerät verloren, Karten wieder da: keine doppelten online */
A.use();
const vor = online().length;
localStorage.removeItem("av-karten-welt");
const A2 = device("A2");
A2.st.M = A.st.M; /* gleiches Gerät, gleicher Schlüssel */
globalThis.localStorage = A.st;
const S2 = (await import("../src/sammlung.js")).sammlung({
  kind: "welt",
  template: TPL,
  customs: () => A.customs,
  add: t => (A.customs.push(t), A.customs.length - 1),
  load: () => {},
  fix: (k, t) => (A.customs[k] = t),
  remove: k => A.customs.splice(k, 1),
  changed: () => {}
});
await sleep(600);
A.customs.push(welt("Neu"));
S2.changed();
await sleep(1300);
await S2.flush();
ok("Liste verloren: Karten mit Kennung werden nicht doppelt", online().length === vor + 1, online());

/* 10. Karte online verschwunden (alter Fehler): wird einmal neu hochgeladen */
A.use();
A.customs.push(welt("Wieder da"));
A.S.changed();
await sleep(1300);
await A.S.flush();
const wid = kidOf(A.customs[A.customs.length - 1]);
rows.delete(wid); /* online weg, Gerät meint, sie sei oben */
await A.S.refresh();
await sleep(400);
await A.S.flush();
ok("fehlende eigene Karte wird wieder hochgeladen", rows.has(wid), online());
rows.delete(wid);
await A.S.refresh();
await sleep(400);
await A.S.flush();
ok("… aber nur einmal (danach in der Verwaltung gelöscht: bleibt weg)", !rows.has(wid), online());

/* 11. Zeichnungen getrennt: Bilder einzeln in «bilder», im Kartentext nur der Verweis */
{
  const BILD = "data:image/png;base64," + "QUJD".repeat(500);
  const mitBild = n => welt(n, `bilddaten: z1 ${BILD}\nbild: z1 1 1\nbilddaten: z2 ${BILD}\nbild: z2 2 1`);
  /* ohne Tabelle: wie früher, Bild im Text */
  A.use();
  A.customs.push(mitBild("Alt mit Bild"));
  A.S.changed();
  await sleep(1300);
  await A.S.flush();
  const alt = [...rows.values()].find(r => r.name === "Alt mit Bild");
  ok("ohne Tabelle «bilder»: Bild bleibt im Text", alt && alt.inhalt.includes(BILD));
  /* mit Tabelle: neues Gerät (lernt, dass es die Tabelle gibt) */
  bilderTab = new Map();
  (await import("../src/sammlung.js"))._bilderNeu();
  const C = device("C");
  await sleep(600);
  C.use();
  C.customs.push(mitBild("Neu mit Bild"));
  C.S.changed();
  await sleep(1300);
  await C.S.flush();
  const neu = [...rows.values()].find(r => r.name === "Neu mit Bild");
  ok("Bild getrennt hochgeladen (zweimal gebraucht, einmal gespeichert)", neu && !neu.inhalt.includes("data:image") && /@[0-9a-f]{64}/.test(neu.inhalt) && bilderTab.size === 1 && bilderPosts === 1, neu && neu.inhalt.slice(0, 200));
  C.customs.push(mitBild("Noch eine mit Bild"));
  C.S.changed();
  await sleep(1300);
  await C.S.flush();
  ok("gleiches Bild wird nicht nochmals geschickt", bilderPosts === 1, bilderPosts);
  /* anderes Gerät holt die Karte: Bild ist wieder ganz im Text */
  const D = device("D");
  await sleep(600);
  D.use();
  await D.S.play(neu.id);
  const geholt = D.customs[D.customs.length - 1] || "";
  ok("geholte Karte hat die Bilder wieder im Text", geholt.split(BILD).length === 3 && !geholt.includes("@"), geholt.slice(0, 200));
  const { mitBildern } = await import("../src/sammlung.js");
  ok("alte Karten (Bild im Text) gehen weiter", (await mitBildern(alt.inhalt)) === alt.inhalt);
}

console.log(bad ? `FEHLER: ${bad}` : "Abgleich ok");
process.exit(bad ? 1 : 0);
