/* Zufall für «Eine Strasse»: würfelt ein Level und prüft mit dem Löser, dass es sicher lösbar ist. */
import { parseLevel, solve, fmtTime } from "./engine/strasse.js";

const R = a => a[Math.floor(Math.random() * a.length)],
  N = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const NAMES = ["Mira", "Jonas", "Lea", "Nico", "Sara", "Tim", "Ayla", "Luca", "Noah", "Elin", "Frau Keller", "Herr Brunner"];
const ORTE = ["Bäckerei", "Bahnhof", "Schule", "Post", "Kiosk", "Spital", "Sportplatz", "Markt", "Garage", "Zuhause", "Grosi", "Tierarzt"];
const WHY = ["Will pünktlich sein.", "Hat es ein bisschen eilig.", "Holt etwas ab.", "Bringt etwas vorbei.", "Hat Zeit, aber nicht ewig."];
const TYPES = ["Auto", "Auto", "Auto", "Velo", "Töff", "Lastwagen", "Kleinbus"];
const hm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;

function roll() {
  const segs = [],
    L = N(20, 34) * 30;
  let x = 0;
  while (x < L) {
    const k = segs.length % 2 ? R(["Gasse", "Gasse", "Quartierstrasse", "Kiesweg"]) : R(["Dorfstrasse", "Dorfstrasse", "Hauptstrasse"]);
    const len = Math.min(L - x, N(5, 12) * 30);
    segs.push([k, len]);
    x += len;
  }
  const extra = [];
  const gasse = segs.reduce((a, [k, l], i) => {
    const x0 = segs.slice(0, i).reduce((s, q) => s + q[1], 0);
    if (k === "Gasse" && l >= 240) a.push([x0, l]);
    return a;
  }, []);
  if (gasse.length && Math.random() < 0.7) {
    const [x0, l] = R(gasse),
      a = x0 + 60 + N(0, Math.floor((l - 180) / 30)) * 30;
    extra.push(`ausweichstelle: ${a} ${a + 90} ${R(["oben", "unten"])}`);
  }
  if (Math.random() < 0.3) extra.push(`einengung: ${N(4, Math.floor(L / 30) - 4) * 30} ${R(["oben", "unten"])}`);
  const n = N(2, 3),
    names = [...NAMES].sort(() => Math.random() - 0.5),
    orte = [...ORTE].sort(() => Math.random() - 0.5),
    car = [];
  for (let i = 0; i < n; i++) {
    const dir = i === 0 ? "rechts" : i === 1 ? "links" : R(["rechts", "links"]),
      pos = dir === "rechts" ? N(1, Math.floor(L / 90)) * 30 + 40 : L - N(1, Math.floor(L / 90)) * 30 - 40;
    car.push({ t: R(TYPES), p: names[i], from: orte[2 * i], to: orte[2 * i + 1], dir, pos, why: R(WHY) });
  }
  return { L, segs, extra, car };
}
const text = (g, dl) =>
  [
    "name: Zufallsstrasse",
    "stufe: mittel",
    "start: 7:30",
    "geschichte: Gewürfelt. Sprecht euch ab: Wer wartet, wer fährt zuerst?",
    "ende: Geschafft – alle sind rechtzeitig da.",
    ...g.segs.map(([k, l]) => `strasse: ${k} ${l}`),
    ...g.extra,
    ...g.car.map((c, i) => `fahrzeug: ${c.t} | ${c.p} | ${c.from} → ${c.to} | ${c.dir} | ${c.pos} | ${dl ? hm(dl[i]) : ""} | ${c.why}`)
  ].join("\n");

/* Ergebnis: Leveltext, der sicher lösbar ist (oder null nach vielen Versuchen) */
export function randomStreet(maxMs = 4000) {
  const T0 = performance.now();
  while (performance.now() - T0 < maxMs) {
    const g = roll(),
      L0 = parseLevel(text(g));
    if (L0.errors.length) continue;
    // allein: wie lange braucht jedes Fahrzeug? Frist = allein + 2 bis 4 Minuten
    const alone = g.car.map((c, i) => {
      const t = text({ ...g, car: [c] }),
        P = parseLevel(t);
      return P.errors.length ? null : solve(P, 40, 2e4, [0], { until: performance.now() + 400 });
    });
    if (alone.some(a => a == null)) continue;
    const dl = alone.map(a => L0.start + a + N(2, 4)),
      t = text(g, dl),
      P = parseLevel(t);
    if (P.errors.length) continue;
    const r = solve(P, 40, 6e4, [], { until: performance.now() + 1500 });
    if (r == null) continue;
    return t.replace("geschichte: Gewürfelt.", `geschichte: Gewürfelt und geprüft: lösbar in ${r} Runden.`);
  }
  return null;
}
export { fmtTime };
