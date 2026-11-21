/* ausgelagert aus strasse.js (Aufräumen 21.11.2026). X: Brücke zum Spielzustand. */
export function makeStrasseSicht(X) {
  /* ---------- Tunnel und Sichtwand: was sieht dieses Gerät? ----------
     Tunnel (und eine Sichtwand ausserhalb eines Tunnels) teilen die Strasse in Bereiche. Ein Gerät sieht nur die Bereiche,
     in denen eines seiner Fahrzeuge steht. Wer im Tunnel ist, sieht beide Seiten dieses Tunnels. Ohne eigenes Fahrzeug bleibt alles verdeckt. */
  function sightCuts() {
    const T = (X.L.tunnels || []).slice().sort((a, b) => a.x0 - b.x0),
      cuts = T.map(o => ({ a: o.x0, b: o.x1, m: (o.x0 + o.x1) / 2, tun: 1 }));
    if (X.L.wall && !T.some(o => X.L.wall.x > o.x0 && X.L.wall.x < o.x1))
      cuts.push({ a: X.L.wall.x, b: X.L.wall.x, m: X.L.wall.x, tun: 0 });
    return cuts.sort((p, q) => p.m - q.m);
  }
  function sight(xs) {
    if (X.NET.mode !== "player") return null;
    const cuts = sightCuts();
    if (!cuts.length) return null;
    const mine = X.L.vehicles.map((v, i) => i).filter(i => X.NET.assign[i] === X.NET.id && !X.S[i].gone),
      vis = new Set();
    mine.forEach(i => {
      const [a, b] = X.E.span(X.L.vehicles[i], xs[i]);
      let inT = false; // im Tunnel: beide Seiten
      cuts.forEach((c, k) => {
        if (c.tun && b > c.a + 5 && a < c.b - 5) {
          inT = true;
          vis.add(k);
          vis.add(k + 1);
        }
      });
      if (!inT) {
        vis.add(X.zoneOf(cuts, a + 1));
        vis.add(X.zoneOf(cuts, b - 1));
      }
    });
    const zones = [];
    for (let k = 0; k <= cuts.length; k++)
      zones.push({
        k,
        x0: k ? cuts[k - 1].b : -1e6,
        x1: k < cuts.length ? cuts[k].a : 1e6,
        why: (k && !cuts[k - 1].tun) || (k < cuts.length && !cuts[k].tun) ? "wand" : "tunnel"
      });
    const hidden = zones.filter(z => !vis.has(z.k));
    const hidVeh = new Set();
    X.L.vehicles.forEach((v, i) => {
      if (mine.includes(i)) return;
      const [a, b] = X.E.span(v, xs[i]);
      if (hidden.some(z => b > z.x0 && a < z.x1) && !zones.some(z => vis.has(z.k) && b > z.x0 && a < z.x1)) hidVeh.add(i);
    });
    return { hidden, hidVeh, none: !mine.length };
  }
  let hidSig = "",
    mineSig = "";
  /* Mitspielende: Karte zum eigenen Fahrzeug schieben, sobald es zugeteilt ist */
  function scrollToMine(xs) {
    if (X.NET.mode !== "player") return;
    const mine = X.L.vehicles.map((v, i) => i).filter(i => X.NET.assign[i] === X.NET.id),
      sig = mine.join(",") + "|" + X.lvl;
    if (sig === mineSig) return;
    mineSig = sig;
    if (!mine.length) return;
    const v = X.L.vehicles[mine[0]],
      x = xs[mine[0]] - (v.dir * v.L) / 2,
      w = X.$("mapwrap"),
      sw = X.svg.getBoundingClientRect().width;
    if (!w || !sw) return;
    w.scrollLeft = Math.max(0, ((x - X.VB.x) / X.VB.w) * sw - w.clientWidth / 2);
  }
  function drawFog(xs) {
    scrollToMine(xs);
    X.gFog.innerHTML = "";
    const sg = sight(xs);
    const fog = (x0, x1, t) => {
      const a = Math.max(X.VB.x, x0),
        b = Math.min(X.VB.x + X.VB.w, x1);
      if (b <= a) return;
      X.el("rect", { x: a, y: X.VB.y, width: b - a, height: X.VB.h, fill: "#fff" }, X.gFog);
      X.txt(X.gFog, (a + b) / 2, 0, t, { size: 12, fill: "#7b55c9" });
    };
    if (sg)
      sg.hidden.forEach(z =>
        fog(
          z.x0,
          z.x1,
          sg.none
            ? "Verdeckt, bis du dein Fahrzeug hast"
            : z.why === "wand"
              ? "Sichtwand: fragt nach!"
              : "Andere Seite: erst im Tunnel sichtbar"
        )
      );
    const hv = sg ? sg.hidVeh : new Set(),
      sig = [...hv].join(",");
    if (sig !== hidSig) {
      hidSig = sig;
      X.L.vehicles.forEach((v, i) => {
        const c = X.$("card" + i);
        if (c) c.classList.toggle("versteckt", hv.has(i));
      });
      const box = X.$("card0") && X.$("card0").parentNode;
      if (box) {
        let n = box.querySelector(".verstecktinfo");
        if (!n) {
          n = X.h("p", { class: "verstecktinfo hint" });
          box.appendChild(n);
        }
        n.hidden = !hv.size;
        n.textContent =
          hv.size === 1
            ? "Ein Fahrzeug ist auf der anderen Seite. Fragt nach, wo es ist!"
            : `${hv.size} Fahrzeuge sind auf der anderen Seite. Fragt nach, wo sie sind!`;
      }
    }
    return hv;
  }
  /* Vorwarnung: Sperrungen, die in den nächsten Minuten beginnen */
  return { drawFog, sight };
}
