/* Zufallswelt für die Kachelwelt: würfeln, bis der Löser sagt, dass man sich absprechen muss und alle ankommen */
import { parseWorld, solve, fmtTime, STREETS, VT, DIR, OPP } from "./engine/welt.js";
import { rnd, chance, PLACE_CHOICES, kindOf, NAMES, WHY, STATIONS, HALTS, naiveOk } from "./modes/welt-hilfen.js";
let M = null; /* die Welt, die gerade entsteht */
const inside = (x, y) => x >= 0 && y >= 0 && x < M.cols && y < M.rows;
const isRoad = (x, y) => {
  const t = M.tiles[x + "," + y];
  return !!t && t.type === "strasse";
};
function fixTile(x, y) {
  const t = M.tiles[x + "," + y];
  if (!t || t.type !== "strasse") return;
  let arms = ["N", "E", "S", "W"].filter(
    d => isRoad(x + DIR[d][0], y + DIR[d][1]) || (!inside(x + DIR[d][0], y + DIR[d][1]) && (t.arms || []).includes(d))
  );
  if (arms.length === 0) arms = t.arms && t.arms.length ? t.arms : ["W", "E"];
  else if (arms.length === 1) arms = [arms[0], OPP[arms[0]]];
  t.arms = arms;
  t.stops = (t.stops || []).filter(d => arms.includes(d));
  t.prio = (t.prio || []).filter(d => arms.includes(d));
  const straight = arms.length === 2 && OPP[arms[0]] === arms[1];
  if (!straight) {
    t.bay = null;
    t.to = null;
    t.rail = null;
    t.insel = false;
    t.eng = null;
    t.tunnel = false;
  } else if (t.rail && arms.join("").replace(/[^NS]/g, "").length === (t.rail === "NS" ? 2 : 0)) t.rail = null;
  if (arms.length < 3) t.regel = "rechts";
}
function toTextW(M) {
  const o = [`name: ${M.name}`];
  if (M.kid) o.push(`kennung: ${M.kid}`);
  o.push(`start: ${fmtTime(M.start)}`);
  if (M.story) o.push(`geschichte: ${M.story}`);
  if (M.outro) o.push(`ende: ${M.outro}`);
  if (M.hint) o.push(`hinweis: ${M.hint}`);
  o.push(`karte: ${M.cols} ${M.rows}`);
  Object.values(M.tiles)
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .forEach(t => {
      if (t.x >= M.cols || t.y >= M.rows) return;
      if (t.type === "strasse") {
        const opt = [];
        if (t.stops && t.stops.length) opt.push("stop=" + t.stops.join(","));
        if (t.prio && t.prio.length) opt.push("vortritt=" + t.prio.join(""));
        if (t.regel === "frei") opt.push("regel=frei");
        if (t.bay) opt.push("ausweichstelle=" + t.bay);
        if (t.to) opt.push("bis=" + STREETS[t.to].n);
        if (t.quer && t.arms.length >= 3) opt.push("quer=" + STREETS[t.quer].n);
        if (t.rail) opt.push((t.piste ? "piste=" : "bahn=") + t.rail);
        if (t.insel) opt.push("insel");
        if (t.eng) opt.push("engstelle=" + t.eng);
        if (t.zwei && STREETS[t.kind] && STREETS[t.kind].drei) opt.push("zwei=" + t.zwei);
        if (t.kreisel) opt.push("kreisel");
        if (t.tunnel) opt.push("tunnel");
        if (t.bus) opt.push((t.velo ? "veloweg=" : "busspur=") + t.bus);
        o.push(`kachel: ${t.x} ${t.y} ${STREETS[t.kind].n} ${t.arms.join("")}${opt.length ? " " + opt.join(" ") : ""}`);
      } else if (t.type === "wasser" && t.schleuse)
        o.push(
          `kachel: ${t.x} ${t.y} Schleuse ${t.axis} oben=${t.oben} stand=${t.stand}${t.schleuse !== "Schleuse" ? " name=" + t.schleuse.replace(/\s+/g, "_") : ""}`
        );
      else if (t.type === "wasser") o.push(`kachel: ${t.x} ${t.y} Wasser ${t.axis}`);
      else if (t.type === "gleis" && t.weiche)
        o.push(`kachel: ${t.x} ${t.y} Gleis ${t.spitze}${OPP[t.spitze]} weiche=${t.weiche} abzweig=${t.spitze}${t.ast}`);
      else if (t.type === "gleis" && t.piste)
        o.push(`kachel: ${t.x} ${t.y} Piste ${t.arms.join("")}${t.station ? " flughafen=" + t.station.replace(/\s+/g, "_") : ""}`);
      else if (t.type === "gleis")
        o.push(
          `kachel: ${t.x} ${t.y} Gleis ${t.arms.join("")}${t.station ? " bahnhof=" + t.station.replace(/\s+/g, "_") : ""}${t.bridge ? " brücke" : ""}`
        );
      else
        o.push(
          `kachel: ${t.x} ${t.y} ${t.type[0].toUpperCase() + t.type.slice(1)}${(t.type === "parkplatz" || t.type === "busbahnhof") && t.zuf ? " " + t.zuf : ""}`
        );
    });
  M.places.forEach(p => o.push(`ort: ${p.name} ${p.x} ${p.y} ${p.side}`));
  M.halts.forEach(p => o.push(`haltestelle: ${p.name} ${p.line} ${p.x} ${p.y}`));
  Object.entries(M.lines).forEach(([k, l]) => o.push(`linie: ${k} | ${l.join(", ")}`));
  (M.dyn || []).forEach(d =>
    o.push(
      d.art === "fuss"
        ? `fussgänger: ${d.x} ${d.y} ${fmtTime(d.t0)} schritte=${d.n} pause=${d.p}`
        : d.art === "fels"
          ? `fels: ${d.x} ${d.y} ${fmtTime(d.t0)} alle=${d.every}${d.von ? " von=" + d.von : ""}`
          : `schiff: ${d.a[0]} ${d.a[1]} → ${d.b[0]} ${d.b[1]} ${fmtTime(d.t0)} pause=${d.p || 5}`
    )
  );
  (M.blocks || []).forEach(b =>
    o.push(
      `sperrung: ${b.x} ${b.y} ${fmtTime(b.from)} ${b.to == null ? "-" : fmtTime(b.to)}${b.side ? " seite=" + b.side : ""}${b.art !== "baustelle" ? " " + b.art : ""}${b.need ? " räumt=" + b.need : ""}${b.bild ? " bild=" + b.bild : ""}`
    )
  );
  if (M.wall) o.push(`sichtwand: ${M.wall.axis} ${M.wall.at}`);
  (M.trains || []).forEach(z =>
    o.push(
      `${z.flug ? "flugzeug" : "zug"}: ${z.name} | ${fmtTime(z.dep)} | ${z.a[0]} ${z.a[1]} → ${z.b[0]} ${z.b[1]}${z.takt ? ` | alle ${z.takt}` : ""}`
    )
  );
  (M.verkehr || []).forEach(t => o.push(`verkehr: ${t}`));
  M.vehicles.forEach(v => {
    const nm = VT[v.key].n;
    o.push(
      `fahrzeug: ${nm}${v.line ? " " + v.line : ""} | ${v.person} | ${[v.from, ...(v.via || []), v.to].join(" → ")} | ${v.deadline != null ? fmtTime(v.deadline) : ""} | ${v.intent || ""}`
    );
  });
  if (M.feierabend) o.push(`feierabend: ${M.feierabend}`);
  (M.jobs || []).forEach(j => o.push(`auftrag: ${j[0]} | ${j[1]} | ${j[2]} → ${j[3]} | ${j[4]} | ${(j[5] || "").replace(/\n/g, " ")}`));
  return o.join("\n");
}
function soloRounds(M2, i) {
  const keep = M2.vehicles;
  M2.vehicles = [keep[i]];
  const P = parseWorld(toTextW(M2));
  M2.vehicles = keep;
  return P.errors.length ? null : solve(P, 25, 2e4);
}
function genWorld(cols, rows, start, opts) {
  opts = opts || {};
  let best = null;
  const T0 = performance.now();
  for (let attempt = 0; attempt < 80; attempt++) {
    const el_ = performance.now() - T0;
    if (el_ > 9000 || (best && el_ > 3500)) return best;
    const W2 = {
      name: "Zufallswelt",
      start: start || 450,
      story: "",
      outro: "",
      hint: "",
      cols,
      rows,
      tiles: {},
      places: [],
      halts: [],
      lines: {},
      vehicles: [],
      trains: [],
      blocks: [],
      wall: null
    };
    const oldM = M;
    M = W2;
    const kr = Math.random(),
      kind = kr < 0.55 ? "dorfstrasse" : kr < 0.88 ? "quartierstrasse" : "kiesweg";
    const rowsSel = [],
      colsSel = [];
    const nr = rows >= 4 && chance(0.5) ? 2 : 1,
      nc = cols >= 5 && chance(0.5) ? 2 : 1;
    for (let g = 0; g < 30 && rowsSel.length < nr; g++) {
      const r = Math.floor(Math.random() * rows);
      if (!rowsSel.some(q => Math.abs(q - r) < 2)) rowsSel.push(r);
    }
    for (let g = 0; g < 30 && colsSel.length < nc; g++) {
      const c = Math.floor(Math.random() * cols);
      if (!colsSel.some(q => Math.abs(q - c) < 2)) colsSel.push(c);
    }
    const road = (x, y) => {
      M.tiles[x + "," + y] = {
        x,
        y,
        type: "strasse",
        kind,
        arms: [],
        stops: [],
        prio: [],
        regel: "rechts",
        bay: null,
        to: null,
        rail: null
      };
    };
    rowsSel.forEach(r => {
      const cut = Math.random();
      const a = cut < 0.2 && Math.min(...colsSel) > 0 ? Math.min(...colsSel) : 0,
        b = cut > 0.8 && Math.max(...colsSel) < cols - 1 ? Math.max(...colsSel) : cols - 1;
      for (let x = a; x <= b; x++) road(x, r);
    });
    colsSel.forEach(c => {
      const cut = Math.random();
      const a = cut < 0.25 && Math.min(...rowsSel) > 0 ? Math.min(...rowsSel) : 0,
        b = cut > 0.75 && Math.max(...rowsSel) < rows - 1 ? Math.max(...rowsSel) : rows - 1;
      for (let y = a; y <= b; y++) road(c, y);
    });
    Object.values(M.tiles).forEach(t => fixTile(t.x, t.y));
    Object.values(M.tiles).forEach(t => {
      if (t.arms.length >= 3) {
        const r = Math.random();
        if (r < 0.3) t.stops = t.arms.filter(d => d === "N" || d === "S");
        else if (r < 0.45) t.prio = t.arms.filter(d => d === "W" || d === "E");
        else if (r < 0.6) t.regel = "frei";
      }
    });
    // Bahnlinie quer durchs Dorf
    let railC = -1,
      train = null,
      bahnhof = null;
    if (rows >= 3 && cols >= 4 && (opts.rail === true || (opts.rail !== false && chance(0.45)))) {
      const cs = [];
      for (let c = 1; c < cols - 1; c++) {
        if (colsSel.includes(c)) continue;
        let ok = true;
        for (let y = 0; y < rows; y++) {
          const t = M.tiles[c + "," + y];
          if (t && !(t.arms.length === 2 && t.arms.includes("W") && t.arms.includes("E"))) ok = false;
        }
        if (ok && rowsSel.some(r => M.tiles[c + "," + r])) cs.push(c);
      }
      if (cs.length) {
        railC = rnd(cs);
        for (let y = 0; y < rows; y++) {
          const t = M.tiles[railC + "," + y];
          if (t) t.rail = "NS";
          else M.tiles[railC + "," + y] = { x: railC, y, type: "gleis", arms: ["N", "S"], station: null };
        }
        const stc = [];
        rowsSel.forEach(r =>
          [-1, 1].forEach(dy => {
            const y = r + dy,
              g = M.tiles[railC + "," + y];
            if (!g || g.type !== "gleis") return;
            [-1, 1].forEach(dx => {
              const rt = M.tiles[railC + dx + "," + r],
                bt = M.tiles[railC + dx + "," + y];
              if (
                rt &&
                rt.type === "strasse" &&
                rt.arms.length === 2 &&
                rt.arms.includes("W") &&
                rt.arms.includes("E") &&
                (!bt || (bt.type !== "strasse" && bt.type !== "gleis"))
              )
                stc.push({ y, r, dx });
            });
          })
        );
        const name = rnd(STATIONS);
        if (stc.length) {
          const q = rnd(stc);
          M.tiles[railC + "," + q.y].station = name;
          delete M.tiles[railC + q.dx + "," + q.y];
          bahnhof = { name: "Bahnhof", x: railC + q.dx, y: q.r, side: q.y < q.r ? "N" : "S" };
          M.places.push(bahnhof);
        }
        const down = chance(0.5);
        train = {
          name: rnd(["S3", "S5", "S12", "RE", "S7"]),
          dep: M.start + 4 + Math.floor(Math.random() * 5),
          a: [railC, down ? 0 : rows - 1],
          b: [railC, down ? rows - 1 : 0]
        };
        M.trains.push(train);
      }
    }
    // Engstelle mit Gasse, Ausweichstelle oder Brücke
    const runs = [];
    rowsSel.forEach(r => {
      for (let x = 1; x < cols - 1; x++) {
        if (Math.abs(x - railC) <= 1) continue;
        const ok = [x - 1, x, x + 1].every(q => {
          const t = M.tiles[q + "," + r];
          return t && t.type === "strasse" && !t.rail && t.arms.length === 2 && t.arms.includes("W") && t.arms.includes("E");
        });
        if (ok) runs.push([x, r]);
      }
    });
    if (runs.length && chance(train ? 0.5 : 0.85)) {
      const [x, r] = rnd(runs),
        colFree = [...Array(rows).keys()].every(y => y === r || !M.tiles[x + "," + y]);
      M.tiles[x - 1 + "," + r].to = "gasse";
      const mid = M.tiles[x + "," + r];
      mid.kind = "gasse";
      const right = M.tiles[x + 1 + "," + r];
      right.kind = "gasse";
      right.to = kind;
      if (colFree && chance(0.55)) {
        mid.kind = "brücke";
        for (let y = 0; y < rows; y++) if (y !== r) M.tiles[x + "," + y] = { x, y, type: "wasser", axis: "NS" };
      } else if (chance(0.7)) mid.bay = rnd(["N", "S"]);
    }
    const stt = Object.values(M.tiles).filter(
      t =>
        t.type === "strasse" &&
        !t.rail &&
        !t.to &&
        !t.bay &&
        t.kind !== "gasse" &&
        t.kind !== "kiesweg" &&
        !STREETS[t.kind].bridge &&
        t.arms.length === 2 &&
        OPP[t.arms[0]] === t.arms[1]
    );
    if (stt.length && chance(0.4)) {
      const t = rnd(stt);
      if (chance(0.5)) t.insel = true;
      else t.eng = t.arms.includes("N") ? rnd(["W", "E"]) : rnd(["N", "S"]);
    }
    for (let x = 0; x < cols; x++)
      for (let y = 0; y < rows; y++)
        if (!M.tiles[x + "," + y] && !(bahnhof && x === railC + (bahnhof.x - railC) && y === bahnhof.y + (bahnhof.side === "N" ? -1 : 1))) {
          const q = Math.random();
          if (q < 0.2) M.tiles[x + "," + y] = { x, y, type: "park" };
          else if (q < 0.32) M.tiles[x + "," + y] = { x, y, type: "wald" };
        }
    // Orte an geraden Strassen mit freier Nachbarkachel
    const cand = [];
    Object.values(M.tiles).forEach(t => {
      if (t.type !== "strasse" || t.rail || t.arms.length !== 2 || OPP[t.arms[0]] !== t.arms[1] || STREETS[t.kind].bridge) return;
      if (bahnhof && t.x === bahnhof.x && t.y === bahnhof.y) return;
      const sides = t.arms.includes("N") ? ["W", "E"] : ["N", "S"];
      sides.forEach(sd => {
        const nx = t.x + DIR[sd][0],
          ny = t.y + DIR[sd][1],
          n = M.tiles[nx + "," + ny];
        if (inside(nx, ny) && (!n || (n.type !== "strasse" && n.type !== "gleis")) && !(t.bay === sd)) cand.push([t.x, t.y, sd]);
      });
    });
    if (cand.length < 4) {
      M = oldM;
      continue;
    }
    const names = PLACE_CHOICES.filter(n => !(bahnhof && n === "Bahnhof"))
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(bahnhof ? 5 : 6, cand.length));
    const used = new Set();
    names.forEach(n => {
      const c = cand.filter(q => !used.has(q[0] + "," + q[1])).sort(() => Math.random() - 0.5)[0];
      if (!c) return;
      used.add(c[0] + "," + c[1]);
      const nk = c[0] + DIR[c[2]][0] + "," + (c[1] + DIR[c[2]][1]);
      if (M.tiles[nk] && M.tiles[nk].type !== "wasser") delete M.tiles[nk];
      M.places.push({ name: n, x: c[0], y: c[1], side: c[2] });
    });
    // Buslinie
    let bus = false;
    const bc = Object.values(M.tiles).filter(
      t =>
        t.type === "strasse" &&
        !t.rail &&
        t.arms.length === 2 &&
        OPP[t.arms[0]] === t.arms[1] &&
        !STREETS[t.kind].bridge &&
        t.kind !== "gasse" &&
        !(bahnhof && t.x === bahnhof.x && t.y === bahnhof.y)
    );
    if (bc.length >= 2 && (opts.bus === true || (opts.bus !== false && chance(0.3)))) {
      const A = rnd(bc),
        Bs = bc.filter(t => Math.abs(t.x - A.x) + Math.abs(t.y - A.y) >= 3);
      if (Bs.length) {
        const B = rnd(Bs),
          hn = HALTS.slice().sort(() => Math.random() - 0.5);
        M.halts.push({ name: hn[0], line: "7", x: A.x, y: A.y }, { name: hn[1], line: "7", x: B.x, y: B.y });
        M.lines["7"] = [hn[0], hn[1]];
        bus = true;
      }
    }
    // Personen
    const people = NAMES.slice().sort(() => Math.random() - 0.5),
      pl = M.places.filter(p => p !== bahnhof).sort(() => Math.random() - 0.5);
    let pi = 0;
    if (bahnhof && pl.length) {
      const from = pl.pop();
      M.vehicles.push({
        key: "auto",
        line: "",
        person: people[pi++],
        from: from.name,
        to: "Bahnhof",
        deadline: null,
        intent: `Will den Zug ${train.name} um ${fmtTime(train.dep)} erwischen.`,
        train: true
      });
    }
    if (bus)
      M.vehicles.push({
        key: "bus",
        line: "7",
        person: people[pi++],
        from: "",
        to: "",
        deadline: null,
        intent: "Fährt die Linie 7. An beiden Haltestellen warten Leute."
      });
    const nWant = Math.max(chance(0.35) ? 3 : 2, M.vehicles.length + 1);
    while (M.vehicles.length < nWant && pl.length >= 2) {
      const from = pl.pop(),
        to = pl.pop(),
        ty = rnd(["auto", "auto", "velo", kind === "dorfstrasse" ? "lastwagen" : "auto"]);
      M.vehicles.push({
        key: ty,
        line: "",
        person: people[pi++],
        from: from.name,
        to: to.name,
        deadline: null,
        intent: rnd(WHY[kindOf(to.name)] || WHY.haus)
      });
    }
    if (M.vehicles.length < 2) {
      M = oldM;
      continue;
    }
    const P = parseWorld(toTextW(M));
    if (P.errors.length || P.vehicles.some(v => v.goal < 6)) {
      M = oldM;
      continue;
    }
    const tilesOf = v => new Set(v.route.segs.map(sg => sg.tile.x + "," + sg.tile.y));
    const sets = P.vehicles.map(tilesOf);
    let meet = false;
    for (let i = 0; i < sets.length; i++)
      for (let j = i + 1; j < sets.length; j++)
        if (
          [...sets[i]].some(k => {
            if (!sets[j].has(k)) return false;
            const t = P.tiles[k];
            return t.arms.length >= 3 || STREETS[t.kind].w <= 50 || t.bay;
          })
        )
          meet = true;
    if (P.trains.length && sets.some(st => [...st].some(k => P.tiles[k].rail))) meet = true;
    if (!meet) {
      M = oldM;
      continue;
    }
    if (chance(0.25)) {
      const used = new Set();
      P.vehicles.forEach(v =>
        v.route.segs.forEach(sg => {
          const t = sg.tile;
          if (sg.entry && t.arms.length === 2 && OPP[t.arms[0]] === t.arms[1] && !t.rail && !t.insel && !t.eng) used.add(t.x + "," + t.y);
        })
      );
      if (used.size) {
        const [bx, by] = rnd([...used])
            .split(",")
            .map(Number),
          t = M.tiles[bx + "," + by],
          a = M.start + 1 + Math.floor(Math.random() * 3);
        M.blocks = [
          {
            x: bx,
            y: by,
            from: a,
            to: a + 3 + Math.floor(Math.random() * 2),
            side: t.arms.includes("N") ? rnd(["W", "E"]) : rnd(["N", "S"]),
            art: chance(0.6) ? "unfall" : "baustelle"
          }
        ];
      }
    }
    // Wunschzeiten: so knapp, dass man sich absprechen muss, aber machbar
    const solo = M.vehicles.map((v, i) => soloRounds(M, i));
    if (solo.some(s => s == null)) {
      M = oldM;
      continue;
    }
    let found = null;
    for (let slack = 1; slack <= 3 && !found && performance.now() - T0 < 9000; slack++) {
      M.vehicles.forEach((v, i) => {
        v.deadline = M.start + solo[i] + slack + (i % 2 && slack > 1 ? 1 : 0);
      });
      const tv = M.vehicles.find(v => v.train);
      if (tv) {
        if (tv.deadline >= train.dep) {
          M.vehicles.forEach(v => (v.deadline = null));
          break;
        }
        tv.deadline = Math.min(train.dep - 1, tv.deadline + 1);
      }
      const P2 = parseWorld(toTextW(M));
      const r = solve(P2, 25, 1.2e4);
      if (r != null) found = { r, naive: naiveOk(P2) };
    }
    if (!found) {
      M = oldM;
      continue;
    }
    const V = M.vehicles.map(v => {
      const c = { ...v };
      delete c.train;
      return c;
    });
    M.vehicles = V;
    const first = V.filter(v => !v.line)
      .map(v => `${v.person} will ${v.to === "Bahnhof" ? "zum Bahnhof" : "nach " + v.to}`)
      .join(", ");
    M.name = rnd(
      train
        ? ["Am Bahnübergang", "Bevor die Schranke zugeht", "Der Zug kommt", "Rund um den Bahnhof"]
        : bus
          ? ["Die Linie 7", "Bus und Velo", "Rund um den Platz", "Kreuz und quer"]
          : ["Quer durchs Dorf", "Am Bach", "Rund um den Platz", "Die Abkürzung", "Morgens im Quartier", "Kreuz und quer"]
    );
    M.story = `${first}${bus ? ". Der Bus 7 fährt nach Fahrplan" : ""}${train ? `. Der Zug ${train.name} fährt um ${fmtTime(train.dep)} durchs Dorf, dann geht die Schranke zu` : ""}. Wer wartet wo, damit alle rechtzeitig ankommen?`;
    M.outro = "Alle sind angekommen. Gut abgesprochen!";
    M.hint = train
      ? "Schaut auf den Fahrplan: Wann geht die Schranke zu? Wer muss vorher über die Gleise?"
      : "Schaut euch zuerst die gepunkteten Linien an: Wo kreuzen sich eure Pläne?";
    const W3 = M;
    M = oldM;
    if (!found.naive) return W3; // gut: ohne Absprache klappt es nicht
    if (!best) best = W3;
    if (attempt >= 24) return best;
  }
  return best;
}
/* Text einer neuen Welt oder null */
export function zufallsWelt() {
  const g = genWorld(rnd([4, 5, 5, 6]), rnd([3, 4, 4]), 450);
  return g && toTextW(g);
}
