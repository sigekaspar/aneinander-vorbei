/* ausgelagert aus strasse.js (Aufräumen 21.11.2026). X: Brücke zum Spielzustand. */
export function makeStrasseCockpit(X) {
  /* ---------- Cockpit-Anschluss ---------- */
  X.CK = X.createCockpit({
    /* 3D-Welt (src/welt3d.js): Art der Welt, Zugang zum Spielzustand und Kennung der Karte */
    art3d: "strecke",
    quelle3d: () => X,
    schluessel3d() {
      const karte = { ...X.L, vehicles: X.L.vehicles.map(v => [v.key, v.dir, v.goal, v.pi, v.person, v.from, v.to, v.line, X.L.art === "hinueber" ? 0 : v.x]) };
      ["bilder", "looks", "story", "outro", "hint", "target", "errors"].forEach(k => delete karte[k]);
      return JSON.stringify(karte);
    },
    /* 3D-Welt (src/welt3d.js): Art der Welt, Zugang zum Spielzustand und Kennung der Karte */
    art3d: "strecke",
    quelle3d: () => X,
    schluessel3d() {
      const karte = { ...X.L, vehicles: X.L.vehicles.map(v => [v.key, v.dir, v.goal, v.pi, v.person, v.from, v.to, v.line, X.L.art === "hinueber" ? 0 : v.x]) };
      ["bilder", "story", "outro", "hint", "target", "errors"].forEach(k => delete karte[k]);
      return JSON.stringify(karte);
    },
    ready: () => !!(X.L && X.S && X.plan && X.VB && X.$("card0")),
    key: () => X.CK_BUILD + "|" + X.lvl,
    svg: () => X.svg,
    vb: () => X.VB,
    hideAlways: () => [X.gGhost, X.gVeh, X.gBub, X.gFx, X.gHit, X.gFog],
    hideDyn: () => [X.gBlk],
    platz: () => ({
      pruned: X.LAST_PRUNED,
      trees: X.CK_TR.length,
      left: X.PLAN_R ? X.CK_TR.filter(t => t.s > 0.5 && X.PLAN_R.blocked(t.x, t.y, 9 * (t.s || 1))).length : -1
    }),
    places: () => X.CK_PL,
    trees: () => X.CK_TR,
    blocked: (x, y) => !!(X.PLAN_R && X.PLAN_R.blocked(x, y, 0)),
    vehs: () => X.L.vehicles,
    pics: () => (X.L.pics || []).map(p => ({ url: (X.L.bilder || {})[p.id], x: p.x, y: p.y, s: (p.s || 1) * 90 })).filter(p => p.url),
    chat: (i, t) => X.sendChat(i, t),
    info: i => {
      const v = X.L.vehicles[i];
      return {
        look: X.lookOf(X.L, v),
        key: v.key,
        L: v.L,
        W: v.W,
        person: v.person,
        label: v.label,
        from: v.from,
        to: v.to,
        intent: v.intent,
        color: X.pcol(v.pi),
        line: v.line ? String(v.line) : "",
        max: v.t.max
      };
    },
    mine: () => X.L.vehicles.map((v, i) => i).filter(i => (X.NET.mode === "player" ? X.NET.assign[i] === X.NET.id : true)),
    netMode: () => X.NET.mode,
    gone: i => !!X.S[i].gone,
    arrived: i => !!X.S[i].arrived,
    movable: i => !X.S[i].gone && X.NET.canCtl(i),
    plan: i => X.plan[i] || 0,
    allowed: i => X.E.allowed(X.L, X.L.vehicles[i], X.S[i], X.warned),
    round: () => X.round,
    anim: () => !!X.anim,
    finished: () => !!X.finished,
    minutes: () => X.L.start + X.round,
    frame(now) {
      const xs = X.curPos(now),
        ovs = X.curOv(now),
        out = { vehs: [], trains: [] };
      const sg = X.sight(xs);
      const Y0 = X.L.vehicles.map((v, i) => X.E.placeY(X.L, v, xs[i], ovs[i]).y),
        ACT = X.S.map(s => !s.gone);
      X.L.vehicles.forEach((v, i) => {
        if ((X.S[i].gone && !X.anim) || (sg && sg.hidVeh.has(i))) {
          out.vehs.push(null);
          return;
        }
        const tl = X.E.tiltFor(X.L, X.L.vehicles, xs, Y0, ACT, i),
          y = tl ? tl.y : Y0[i],
          ang = (v.dir > 0 ? 0 : Math.PI) + (tl ? (tl.ang * Math.PI) / 180 : 0);
        out.vehs.push({
          f: { x: xs[i], y },
          ang,
          parts: [{ cx: xs[i] - (v.dir * v.L) / 2, cy: y, ang, len: v.L }],
          shake: X.fx.some(f => f.type === "shake" && f.ids && f.ids.includes(i))
        });
      });
      out.hup = X.fx.some(f => f.type === "hup");
      return out;
    },
    blocks() {
      const c = X.L.start + X.round,
        m = X.E.clearedMask(X.S);
      return (X.L.blocks || [])
        .filter(b => b.from <= c && (b.to == null || c < b.to) && !(m & (1 << b.id)))
        .concat(X.E.dynBlocks(X.L, c))
        .map(b => {
          const xm = (b.x0 + b.x1) / 2,
            top = b.side > 0 ? 0 : X.E.topE(X.L, xm),
            bot = b.side < 0 ? 0 : X.E.botE(X.L, xm);
          return {
            poly: [
              [b.x0, top],
              [b.x1, top],
              [b.x1, bot],
              [b.x0, bot]
            ],
            art: b.art,
            url: b.bild && X.L.bilder ? X.L.bilder[b.bild] || null : null
          };
        });
    },
    dyn() {
      const c = X.L.start + X.round;
      return X.E.dynState(X.L, c)
        .map(o => {
          const t = X.E.topE(X.L, o.x),
            bt = X.E.botE(X.L, o.x);
          if (o.art === "schiff") {
            const out = [{ art: "schiff", x: o.x, y: t + (bt - t) * o.f, ang: 90 }];
            if (o.open) out.push({ art: "brücke", x: (o.x0 + o.x1) / 2, y: 0, ang: 0, w: bt - t + 6, len: o.x1 - o.x0 });
            return out;
          }
          return [{ art: o.art, x: o.x, y: t + (bt - t) * o.f, ang: 90 }];
        })
        .flat();
    },
    goal(i) {
      const v = X.L.vehicles[i];
      if (!v || X.S[i].arrived) return null;
      return { x: v.goal, y: X.E.placeY(X.L, v, v.goal, 0).y, name: v.to };
    },
    stop(i) {
      const v = X.L.vehicles[i],
        st = X.S[i];
      if (!v || st.arrived) return null;
      const sp = v.stops[st.stopIdx];
      if (!sp) return null;
      const x = (sp.x0 + sp.x1) / 2;
      return {
        x,
        y: X.E.placeY(X.L, v, x, 0).y,
        name: sp.name || (v.key === "pizza" ? "Lieferung" : "Haltestelle"),
        deliver: v.key === "pizza"
      };
    },
    ghost(i) {
      if (X.anim || X.finished || !X.S[i] || X.S[i].gone || !X.plan[i]) return null;
      const v = X.L.vehicles[i],
        x1 = X.S[i].x + v.dir * X.plan[i] * X.FELD,
        y = X.E.placeY(X.L, v, x1, X.planOv(i)).y,
        x0 = x1 - v.dir * v.L,
        hw = v.W / 2;
      return {
        polys: [
          [
            [x1, y - hw],
            [x1, y + hw],
            [x0, y + hw],
            [x0, y - hw]
          ]
        ],
        bad: !X.pathOk(i, X.plan[i])
      };
    }
  });
  if (X.VIEWQ) X.CK.setView(X.VIEWQ[0], X.VIEWQ[1]);
  return {};
}
