import { makeFenster } from "./welt-fenster.js";
/* Cockpit: Teile, die starr zusammengehören (Gelenkbus: je zwei), als ein Stück – so gibt es im 3D keine Naht.
   Nur am Gelenk bleibt eine Trennung. */
function ckParts(v, P, E) {
  const D = E.partDraw(v, P),
    out = [];
  let a = 0;
  for (let k = 1; k <= D.length; k++) {
    if (k < D.length && !D[k].joint) continue;
    const A = D[a],
      B = D[k - 1],
      fx = A.cx + (Math.cos(A.ang) * A.len) / 2,
      fy = A.cy + (Math.sin(A.ang) * A.len) / 2,
      rx = B.cx - (Math.cos(B.ang) * B.len) / 2,
      ry = B.cy - (Math.sin(B.ang) * B.len) / 2;
    out.push({
      cx: (fx + rx) / 2,
      cy: (fy + ry) / 2,
      ang: a === k - 1 ? A.ang : Math.atan2(fy - ry, fx - rx),
      len: a === k - 1 ? A.len : Math.hypot(fx - rx, fy - ry),
      first: a === 0,
      last: k === D.length,
      joint: a > 0,
      inner: [false, false]
    });
    a = k;
  }
  return out;
}
/* ausgelagert aus welt.js (Aufräumen 21.11.2026). X: Brücke zum Spielzustand. */
export function makeCockpitAnschluss(X) {
  /* ---------- Cockpit (aus Version 3): Anschluss fürs Cockpit ---------- */
  let CK_BUILD = 0;
  /* Tafel als eigene Gruppe: im Cockpit wird sie zu einem stehenden Schild */
  {
    const _dp = X.drawPlace;
    X.drawPlace = function (g, kind, x, y, up) {
      const g2 = X.el("g", { class: "p3d" }, g);
      X.CK_PL.push({ g: g2, kind, x, y, up });
      return _dp.call(this, g2, kind, x, y, up);
    }; /* p3d: im Cockpit steht das Haus in 3D, das flache Bild fällt weg */
    const _tr = X.tree;
    X.tree = function (g, x, cy, kind, s) {
      const n0 = g.childNodes.length,
        r = _tr.apply(this, arguments);
      X.CK_TR.push({ g, x, y: cy, kind, s, els: [...g.childNodes].slice(n0) });
      return r;
    };
    const _bm = X.buildMap;
    X.buildMap = function () {
      X.CK_PL.length = 0;
      X.CK_TR.length = 0;
      X.CK_SG.length = 0;
      const r = _bm.apply(this, arguments);
      CK_BUILD++;
      if (X.CKo) X.CKo.onBuild();
      return r;
    };
    const _up = X.update;
    X.update = function () {
      const r = _up.apply(this, arguments);
      if (X.CKo) X.CKo.onUpdate();
      return r;
    };
  }
  const anschluss = {
    mitEbenen: () => !!X.Wd && Object.values(X.Wd.ebenen || {}).some(e => Object.keys(e || {}).length),
    /* Karten mit Tunneln und Brücken: 3D nur beim Quartierplan (dort rechnet strassenhoehen() in gesamtwelt.js die Rampen) */
    nurDrauf: () => anschluss.mitEbenen() && !X.Wd.haeuser,
    haeuser3d: () => X.Wd.haus3d || [],
    /* Stadtkarte: 3D baut nur ein Fenster rund um das gewählte Fahrzeug. Es bleibt stehen, bis das Fahrzeug dem Rand nahe kommt */
    fenster3d: makeFenster(X),
    /* 3D-Welt (src/welt3d.js): Art der Welt und Zugang zum Spielzustand */
    art3d: "kachel",
    quelle3d: () => X,
    minutes: () => X.Wd.start + X.round,
    /* Karten mit Ebenen haben kein Cockpit: dort auch keine 3D-Welt im Hintergrund bauen (kostete auf dem Handy über die Hälfte der Ladezeit) */
    ready: () => !!(X.Wd && !anschluss.nurDrauf() && X.S && X.plan && X.VB && X.$("card0")),
    key: () => CK_BUILD + "|" + X.lvl + "|" + (X.trafficOn ? 1 : 0),
    name: () => (X.Wd && X.Wd.name) || "",
    svg: () => X.svg,
    vb: () => X.VB,
    pics: () =>
      (X.Wd.pics || [])
        .map(p => ({ url: (X.Wd.bilder || {})[p.id], x: p.x * X.T, y: p.y * X.T, s: (p.s || 1) * X.T * 0.9 }))
        .filter(p => p.url),
    hideAlways: () => [X.gPics, X.gPlan, X.gGhost, X.gVeh, X.bahnSicht.gTrain, X.gNpc, X.gNpcG, X.gFog, X.gFx, X.gHit],
    hideDyn: () => [X.gBlk, X.bahnSicht.gBar],
    platz: () => ({
      pruned: X.LAST_PRUNED,
      trees: X.CK_TR.length,
      left: X.PLAN_R ? X.CK_TR.filter(t => t.g && t.s > 0.6 && X.PLAN_R.blocked(t.x, t.y, 9 * (t.s || 1))).length : -1
    }),
    places: () => X.CK_PL,
    trees: () => X.CK_TR,
    signs: () => X.CK_SG,
    blocked: (x, y) => !!(X.PLAN_R && X.PLAN_R.blocked(x, y, 0)),
    /* Flughöhe im Cockpit (mm über Boden): über Luft-Kacheln (auch Fernkacheln) hoch, sonst am Boden */
    flughoehe(x, y) {
      const t = X.Wd.tiles[Math.floor(x / X.T) + "," + Math.floor(y / X.T)];
      return t && t.fk === "luft" ? 260 : 0;
    },
    /* Darf hier ein Haus stehen? Nicht auf Berg, Stadt, Parkplatz, nicht auf dem Fluss (mit Ufer) und nicht neben dem Gleis
       (Rückmeldung 17.12.2026: Häuser auf Fluss, Bergen und Gleis). Reine Rechnung mit den Kacheln, darum schnell. */
    frei(x, y) {
      const T = X.T,
        H = X.HT,
        tx = Math.floor(x / T),
        ty = Math.floor(y / T),
        t = X.Wd.tiles[tx + "," + ty];
      if (!t) return true;
      if (["berg", "stadt", "parkplatz", "busbahnhof"].includes(t.type)) return false;
      const lx = x - tx * T,
        ly = y - ty * T,
        OPP = { N: "S", S: "N", E: "W", W: "E" },
        band = (arms, R) => {
          if (arms.length === 2 && OPP[arms[0]] !== arms[1]) {
            const cx = arms.includes("E") ? T : 0,
              cy = arms.includes("S") ? T : 0;
            return Math.abs(Math.hypot(lx - cx, ly - cy) - H) < R;
          }
          return arms.some(d =>
            d === "N"
              ? Math.abs(lx - H) < R && ly < H + R
              : d === "S"
                ? Math.abs(lx - H) < R && ly > H - R
                : d === "E"
                  ? Math.abs(ly - H) < R && lx > H - R
                  : Math.abs(ly - H) < R && lx < H + R
          );
        },
        quer = a => (a.includes("N") ? ["E", "W"] : ["N", "S"]);
      if (t.type === "wasser") return !band(t.axis === "NS" ? ["N", "S"] : t.axis === "EW" ? ["E", "W"] : t.axis.split(""), 58);
      if ((t.type === "strasse" && t.kind === "brücke") || (t.type === "gleis" && t.bridge)) if (band(quer(t.arms), 58)) return false;
      if (t.type === "gleis") {
        if (t.fk === "luft") return true;
        if (t.fk === "vorfeld" || t.fk === "gate") return false;
        return !band(t.arms, t.piste ? 50 : 34);
      }
      if (t.rail) return !band(t.rail === "NS" ? ["N", "S"] : ["E", "W"], t.piste ? 50 : 34);
      return true;
    },
    vehs: () => X.Wd.vehicles,
    chat: (i, t) => X.sendChat(i, t),
    info: i => {
      const v = X.Wd.vehicles[i],
        ln = v.line && (v.line.name || v.line);
      return {
        look: X.lookOf(X.Wd, v),
        key: v.key,
        L: v.L,
        W: v.W,
        person: v.person,
        label: v.label,
        from: v.from,
        to: v.to,
        intent: v.intent,
        color: X.pcol(v.pi),
        line: ln ? String(ln) : "",
        max: v.t.max
      };
    },
    trainW: j => X.Wd.trains[j].W,
    mine: () => X.Wd.vehicles.map((v, i) => i).filter(i => (X.NET.mode === "player" ? X.NET.assign[i] === X.NET.id : true)),
    netMode: () => X.NET.mode,
    gone: i => !!X.S[i].gone,
    arrived: i => !!X.S[i].arrived,
    movable: i => !X.S[i].gone && !(X.S[i].arrived && X.Wd.vehicles[i].offS == null) && X.canCtl(i),
    plan: i => X.plan[i] || 0,
    allowed: i => X.allowed(X.Wd, X.Wd.vehicles[i], X.S[i], X.warned),
    round: () => X.round,
    anim: () => !!X.anim,
    finished: () => !!X.finished,
    frame(now) {
      const ss = X.curPos(now),
        ovs = X.curOv(now),
        out = { vehs: [], trains: [] };
      const sg = X.bahnSicht.sight(ss),
        hidAt = (x, y) => sg && !sg.vis.has(sg.cellOf(x, y));
      X.Wd.vehicles.forEach((v, i) => {
        /* auf dem Parkplatz: im Feld stehen, Blick zur Fahrgasse */
        const inLot = X.S[i].lot && !(X.anim && X.anim.sp && X.anim.sp[i]),
          parked = X.S[i].gone && v.park && !(X.anim && X.anim.sp && X.anim.sp[i]);
        if ((inLot || parked) && !(sg && sg.hidVeh.has(i))) {
          const q = X.bahnSicht.parkSlot(i);
          if (q) {
            const key = X.S[i].lot ? v.lotTile : X.bahnSicht.parkTileOf(i),
              t = X.Wd.tiles[key],
              mx = t.x * X.T + X.HT,
              my = t.y * X.T + X.HT,
              pa = parked && X.parkInAng ? X.parkInAng(i) : null /* eingeparkt: Schnauze voran */,
              a = pa != null ? pa : q.ang === 0 ? (q.cx < mx ? 0 : Math.PI) : q.cy < my ? Math.PI / 2 : -Math.PI / 2;
            /* lange Fahrzeuge (Gelenkbus, Tram) mit allen Teilen gerade hintereinander */
            const Ls = X.E.partsOf(v),
              ca = Math.cos(a),
              sa = Math.sin(a);
            let m = v.L / 2;
            const parts0 = Ls.map(Lp => {
                const c = m - Lp / 2;
                m -= Lp;
                return { cx: q.cx + ca * c, cy: q.cy + sa * c, ang: a, Lp, len: v.L };
              }),
              parts = Ls.length > 1 ? ckParts(v, parts0, X.E) : parts0;
            out.vehs.push({ f: { x: q.cx + (ca * v.L) / 2, y: q.cy + (sa * v.L) / 2 }, ang: a, parts, shake: false });
            return;
          }
        }
        if ((X.S[i].gone && !(X.anim && X.anim.sp && X.anim.sp[i])) || (sg && sg.hidVeh.has(i))) {
          out.vehs.push(null);
          return;
        }
        const lv = X.lotLeave(i, ss[i]),
          le = X.lotEnter ? X.lotEnter(i) : null;
        if ((lv && lv.f < 0.4) || (le && le.park)) {
          const P0 = lv && lv.f < 0.4 ? X.lotPose(i, lv.f) : X.lotEnterPose(i, Math.min(1, le.g), le.sEnd);
          if (P0) {
            const ca = Math.cos(P0.a),
              sa = Math.sin(P0.a),
              Ls = X.E.partsOf(v);
            let m = v.L / 2;
            const parts0 = Ls.map(Lp => {
                const c = m - Lp / 2;
                m -= Lp;
                return { cx: P0.x + ca * c, cy: P0.y + sa * c, ang: P0.a, Lp, len: v.L };
              }),
              parts = Ls.length > 1 ? ckParts(v, parts0, X.E) : parts0;
            out.vehs.push({ f: { x: P0.x + (ca * v.L) / 2, y: P0.y + (sa * v.L) / 2 }, ang: P0.a, parts, shake: false });
            return;
          }
        }
        const B = X.bodyAt(v, lv ? lv.s : le ? le.s : ss[i], ovs[i]),
          n = B.parts.length;
        out.vehs.push({
          f: { x: B.f.x, y: B.f.y },
          ang: B.parts[0].ang,
          parts: n > 1 ? ckParts(v, B.parts, X.E) : B.parts.map(P => ({ cx: P.cx, cy: P.cy, ang: P.ang, len: v.L })),
          shake: X.fx.some(f => f.type === "shake" && f.ids && f.ids.includes(i))
        });
      });
      if (X.Wd.trains && X.Wd.trains.length) {
        const ts = X.bahnSicht.trainPos(now);
        X.Wd.trains.forEach((tr, j) => {
          const s = ts[j];
          if (!(s > tr.sIn && s - tr.L / 30 < tr.sOut)) {
            out.trains.push(null);
            return;
          }
          const B = X.bodyAt(tr, s);
          if (hidAt(B.f.x, B.f.y) && hidAt(B.r.x, B.r.y)) {
            out.trains.push(null);
            return;
          }
          out.trains.push({ parts: B.parts.map(P => ({ cx: P.cx, cy: P.cy, ang: P.ang, len: P.Lp - 3 })) });
        });
      }
      const TV = X.Wd.traffic || [];
      if (TV.length) {
        const ns = X.curNpc(now);
        out.npcs = TV.map((v, j) => {
          if (!X.npcActive(X.NST[j])) return null;
          const B = X.bodyAt(v, ns[j]),
            n = B.parts.length;
          if (hidAt(B.f.x, B.f.y) && hidAt(B.r.x, B.r.y)) return null;
          return { parts: n > 1 ? ckParts(v, B.parts, X.E) : B.parts.map(P => ({ cx: P.cx, cy: P.cy, ang: P.ang, len: v.L })) };
        });
      }
      out.hup = X.fx.some(f => f.type === "hup");
      return out;
    },
    npcInfo: j => {
      const v = X.Wd.traffic[j];
      return { key: v.key, L: v.L, W: v.W, label: v.label, color: X.C.npc || "#9c9c9c", line: "", max: v.t.max };
    },
    npcSay(j) {
      const v = (X.Wd.traffic || [])[j],
        st = X.NST[j];
      if (!v || !X.npcActive(st) || X.anim || X.finished) return "";
      const k = X.NP.sp[j] || 0;
      if (k > 0) return k * 10 + " km/h";
      if (X.npcWaiting(v, st)) return "";
      const w = X.WHY_DE[X.NP.why[j]] || "";
      return "wartet" + (w ? ": " + w : "");
    },
    trafficCount: () => (X.Wd.traffic || []).length,
    blocks() {
      const c = X.Wd.start + X.round,
        m = X.clearedMask(X.S);
      return (X.Wd.blocks || [])
        .filter(b => b.zone && X.blockOn(b, c, m))
        .map(b => ({ poly: b.zone.poly, art: b.art, url: b.bild && X.Wd.bilder ? X.Wd.bilder[b.bild] || null : null }))
        .concat(X.E.dynBlocks(X.Wd, c).map(b => ({ poly: b.zone.poly, art: b.art })));
    },
    dyn() {
      const c = X.Wd.start + X.round,
        ST = X.E.STREETS;
      return X.E.dynState(X.Wd, c).map(o => {
        const cx = o.x * X.T + X.HT,
          cy = o.y * X.T + X.HT,
          t = X.tileAt(X.Wd, o.x, o.y),
          h = t && ST[t.kind] ? ST[t.kind].w / 2 : 30;
        if (o.art === "fuss" || o.art === "fels") {
          const ff = o.from === "S" || o.from === "E" ? 1 - o.f : o.f;
          return o.ns ? { art: o.art, x: cx - h + 2 * h * ff, y: cy, ang: 0 } : { art: o.art, x: cx, y: cy - h + 2 * h * ff, ang: 90 };
        }
        if (o.art === "schiff") {
          const P = o.path,
            a = P[Math.max(0, o.idx - 1)],
            b = P[Math.min(P.length - 1, o.idx + 1)];
          return { art: "schiff", x: cx, y: cy, ang: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + (o.dir < 0 ? 180 : 0) };
        }
        return { art: "brücke", x: cx, y: cy, ang: o.ns ? 90 : 0, w: h * 2 + 6, len: X.T };
      });
    },
    goal(i) {
      const v = X.Wd.vehicles[i];
      if (!v || X.S[i].arrived) return null;
      const q = X.lane(v, X.sample(v.route, v.goal), 0);
      return { x: q.x, y: q.y, name: v.to };
    },
    stop(i) {
      const v = X.Wd.vehicles[i],
        st = X.S[i];
      if (!v || st.arrived) return null;
      const sp = v.stops[st.stopIdx];
      if (!sp) return null;
      const q = X.lane(v, X.sample(v.route, (sp.s0 + sp.s1) / 2), 0);
      return { x: q.x, y: q.y, name: sp.name, deliver: !!sp.deliver };
    },
    ghost(i) {
      if (X.anim || X.finished || !X.S[i] || X.S[i].gone || !X.plan[i]) return null;
      const v = X.Wd.vehicles[i],
        B = X.bodyAt(v, X.S[i].s + X.plan[i], X.planOv(i));
      return { polys: (B.polys || [B.poly]).map(P => P.map(p => [+p[0].toFixed(1), +p[1].toFixed(1)])), bad: !X.pathOk(i, X.plan[i]) };
    }
  };
  X.CKo = X.createCockpit(anschluss);
  if (X.VIEWQ) X.CKo.setView(X.VIEWQ[0], X.VIEWQ[1]);

  return anschluss; /* auch für die 3D-Ansicht der Realen Welt (welt-3d.js) */
}
