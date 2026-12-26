// Fahren: Fahrzeuge aufstellen und jede Minute selber steuern. Regeln stehen in fahrt.js.
import * as R from "./regeln.js";
import * as F from "./fahrt.js";
import * as G from "./gehen.js";
import { Flotte } from "./flotte.js";
import { Leute } from "./figuren.js";
import { $ } from "./dom.js";
import { SONDER } from "./teile.js";
const { FAHRZEUGE, GAS } = F;
const NETZNAME = { S: "Strasse", G: "Gleis", F: "Wasser", P: "Luft" };
// h: Zugriff auf Landschaft und Karte: S(), W, sage, sichere, beispiel()
export function fahrspiel(h) {
  const W = h.W,
    B = new Flotte(W),
    M = new Leute(W),
    marken = new Map();
  let S,
    Z = null,
    alt = [],
    wahl = 0,
    laeuft = false,
    start = null,
    art = null,
    ziele = null,
    stand = "",
    an = false,
    zahl = 5,
    zahlP = 3,
    ideal = 0,
    K = null; // K: wo man gehen kann
  const el = (t, k, x) => {
    const e = document.createElement(t);
    if (k) e.className = k;
    if (x !== undefined) e.textContent = x;
    return e;
  };
  const knopf = (x, tun, k) => {
    const b = el("button", k, x);
    b.onclick = tun;
    return b;
  };
  const uhr = t => {
    const m = 450 + t;
    return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
  };
  const kf = nr => S.fz.find(x => x.nr === nr) || S.leute.find(x => x.nr === nr),
    v = () => Z?.fz.find(x => x.nr === wahl),
    pn = () => Z?.leute.find(x => x.nr === wahl),
    alle = () => [...S.leute, ...S.fz],
    stehtVon = nr => Z.fz.find(x => x.nr === nr) || Z.leute.find(x => x.nr === nr),
    artVon = x => FAHRZEUGE[x.art] || G.LEUTE[x.art],
    fertig = () => [...Z.fz, ...Z.leute].every(x => x.an !== null),
    ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    min = n => n + (n === 1 ? " Minute" : " Minuten");
  const ortVon = k => {
    const t = S.teile[k].t;
    if (t.a) return t.a.name;
    if (t.x) return SONDER[t.x].n;
    return "";
  };
  function marke(id, text, x, y, z, klasse, farbe, tun) {
    const e = tun ? knopf(text, tun, "marke " + klasse) : el("div", "marke " + klasse, text);
    if (farbe) e.style.setProperty("--f", farbe);
    $("#marken").append(e);
    marken.set(id, { e, x, y, z });
    return e;
  }
  const feldPx = () => 150 / ((W.d * 2 * Math.tan((14 * Math.PI) / 180)) / W.h); // Breite eines Stücks auf dem Bildschirm
  function schieb() {
    if (!an) return;
    $("#marken").classList.toggle("weit", feldPx() < 62);
    for (const m of marken.values()) {
      let [a, b] = W.schirm(m.x, m.y, m.z);
      if (m.rand) {
        const r = m.e.offsetWidth / 2 + 6;
        a = Math.max(r, Math.min(W.w - r, a));
        b = Math.max(56, Math.min(W.h - 60, b));
      }
      m.e.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,-50%)`;
    }
  }
  const farbeBlass = "#ffe08a";
  function lageZeigen() {
    S.fz.forEach((x, i) => B.stelle(S, x.nr, Z.fz[i].an === null ? F.koerper(S, Z.fz[i]) : null));
    Z.leute.forEach(p => M.stelle(S.n, p.nr, p.an === null ? p : null));
  }
  function flotteNeu() {
    B.leeren();
    M.leeren();
    S.fz.forEach(x => B.dazu(x));
    S.leute.forEach(x => M.dazu(x));
    K = G.gehnetz(S);
    Z = F.lauf(S);
    Z.leute = G.stand(S.leute);
    alt = [];
    lageZeigen();
  }

  // ---------- Karte: Namen, Ziel, Pfeile, geplante Wege
  function karte(Q) {
    marken.clear();
    $("#marken").replaceChildren();
    const wege = [],
      felder = [];
    if (start && !art) felder.push({ ...S.teile[start], n: S.n, farbe: "#ff9a3a" });
    if (ziele) for (const k of ziele.keys()) felder.push({ n: S.n, q: S.teile[k].q, r: S.teile[k].r, farbe: farbeBlass });
    S.fz.forEach((x, i) => {
      const f = Z.fz[i];
      if (f.an !== null) return;
      const k = (Q ? Q[i] : F.koerper(S, f))[0];
      marke("n" + x.nr, x.name, k.x, 34 + k.hoch * 95, k.y, "wer" + (x.nr === wahl ? " an" : ""), x.farbe);
      if (Q || start || art) return;
      const e = laeuft ? F.erlaubt(S, f, f.w) : 0;
      if (laeuft && e) {
        const von = e > 0 ? f.f : f.f - FAHRZEUGE[f.art].L / F.FELD,
          P = F.wegPunkte(S, f, von, von + e),
          punkte = [];
        if (x.nr === wahl)
          for (let j = 1; j < Math.abs(e); j++) punkte.push(F.wegPunkte(S, f, von + Math.sign(e) * j, von + Math.sign(e) * j)[0]);
        wege.push({ p: P, farbe: x.farbe, breit: x.nr === wahl ? 3.6 : 2.4, punkte, ende: P.at(-1) });
      }
    });
    const x = kf(wahl),
      f = v();
    if (x && f && f.an === null && !start && !Q) {
      const [zx, zz] = R.mitte(S.n, S.teile[x.zu].q, S.teile[x.zu].r);
      marke("ziel", "Ziel " + x.name, zx, 6, zz, "ziel", x.farbe);
      marken.get("ziel").rand = true;
      felder.push({ n: S.n, q: S.teile[x.zu].q, r: S.teile[x.zu].r, farbe: x.farbe });
      if (laeuft) {
        const A = F.abzweigung(S, f);
        if (A) {
          const p = S.teile[A.k],
            [mx, mz] = R.mitte(S.n, p.q, p.r);
          for (const b of A.wahl) {
            const [nx, nz] = R.mitte(S.n, p.q + R.DIRS[S.n][b][0], p.r + R.DIRS[S.n][b][1]),
              t = A.wahl.length > 4 ? 0.5 : 0.46;
            const e = marke("p" + b, "", mx + (nx - mx) * t, 2, mz + (nz - mz) * t, "pfeil" + (A.jetzt === b ? " an" : ""), x.farbe, () =>
              biege(b)
            );
            e.setAttribute("aria-label", richtung(A, b));
            e.dataset.b = b;
          }
        }
      }
    }
    B.waehle(Q ? -1 : wahl);
    M.waehle(Q ? -1 : wahl);
    Z.leute.forEach(p => {
      if (p.an !== null) return;
      const y = kf(p.nr),
        b = G.LEUTE[p.art].breit,
        [a, c] = G.punkt(S.n, b, p.x, p.y);
      marke("n" + p.nr, y.name, a, 22, c, "wer fuss" + (p.nr === wahl ? " an" : ""), y.farbe);
      if (p.nr !== wahl || start || Q) return;
      const z = G.punkt(S.n, b, ...y.ziel),
        P = [...p.zug, [p.x, p.y]].map(([u, w]) => G.punkt(S.n, b, u, w)).map(([u, w]) => ({ x: u, y: w }));
      marke("ziel", "Ziel " + y.name, z[0], 8, z[1], "ziel", y.farbe);
      marken.get("ziel").rand = true;
      wege.push({ p: P, farbe: y.farbe, breit: 1.2, ende: { x: z[0], y: z[1] } });
    });
    B.zeigeWege(wege, felder);
  }
  const wende = (A, b) => {
    let d = (((b - A.a - S.n / 2) % S.n) + S.n) % S.n;
    if (d > S.n / 2) d -= S.n;
    return d;
  };
  const richtung = (A, b) => {
    const d = wende(A, b);
    return b === A.a
      ? "umkehren"
      : !d
        ? "geradeaus"
        : (S.n === 6 ? (Math.abs(d) === 1 ? "halb " : "scharf ") : "") + (d > 0 ? "rechts" : "links");
  };
  function pfeile() {
    // Pfeile auf der Karte zeigen auch bei gedrehter Sicht in die richtige Richtung
    const f = v();
    if (!f || !laeuft) return;
    const A = f.an === null && F.abzweigung(S, f);
    if (!A) return;
    const p = S.teile[A.k],
      [mx, mz] = R.mitte(S.n, p.q, p.r),
      [a, b] = W.schirm(mx, 0, mz);
    for (const m of marken.values())
      if (m.e.dataset.b) {
        const [x, y] = W.schirm(m.x, 0, m.z);
        m.e.style.setProperty("--w", Math.atan2(y - b, x - a) + "rad");
      }
  }

  // ---------- Bedienfeld
  const feld = (...k) => {
    const d = el("div", "reihe");
    d.append(...k.filter(Boolean));
    return d;
  };
  function tempoText(f, e) {
    if (!e) return "steht";
    const z = F.zNetz(S, f),
      n = Math.abs(e),
      T = z === "P" ? "" : n * F.KMH[z] + " km/h";
    return (e < 0 ? "rückwärts " : "") + (T || n + (n === 1 ? " Feld" : " Felder"));
  }
  function wer() {
    const L = $("#wer"),
      s = L.scrollLeft;
    L.replaceChildren(
      ...alle().map(x => {
        const f = stehtVon(x.nr),
          fuss = !FAHRZEUGE[x.art],
          b = knopf("", () => nimm(x.nr), "fz");
        b.style.setProperty("--f", x.farbe);
        b.setAttribute("aria-pressed", x.nr === wahl && !start);
        b.disabled = f.an !== null;
        let t;
        if (f.an !== null) t = "da um " + uhr(f.an);
        else if (!laeuft) t = artVon(x).n;
        else if (fuss) t = G.amZiel(S.n, f, x) ? "am Ziel" : "noch " + schritte(G.rest(f));
        else {
          const A = F.abzweigung(S, f),
            e = F.erlaubt(S, f, f.w);
          t = A && A.jetzt === undefined && f.w > 0 && e < 3 ? "wohin?" : tempoText(f, e);
        }
        b.append(el("b", "", x.name), el("small", "", t));
        return b;
      })
    );
    L.scrollLeft = s;
    const w = L.querySelector("[aria-pressed=true]");
    if (w && (w.offsetLeft < s + L.offsetLeft || w.offsetLeft + w.offsetWidth > s + L.offsetLeft + L.clientWidth))
      L.scrollLeft = w.offsetLeft - L.offsetLeft - 20;
    L.hidden = !alle().length;
  }
  const schritte = n => n + (n === 1 ? " Schritt" : " Schritte");
  function nimm(nr) {
    if (stehtVon(nr).an !== null) return;
    wahl = nr;
    start = art = ziele = null;
    zeige();
    hin(1);
  }
  function zeige() {
    if (!an) return;
    wer();
    const D = $("#steuer"),
      T = $("#fahrtun");
    D.replaceChildren();
    T.replaceChildren();
    $("#uhr").textContent = laeuft ? uhr(Z.t) : "";
    if (start) aufstellen(D, T);
    else if (!laeuft) bereit(D, T);
    else if (fertig()) ende(D, T);
    else steuern(D, T);
    karte();
  }
  function bereit(D, T) {
    const x = kf(wahl),
      gross = Object.keys(S.teile).length > 4;
    if (x)
      D.append(
        feld(
          el("span", "satz", `${x.name}: ${artVon(x).n}${ortVon(x.zu) ? ", will zu «" + ortVon(x.zu) + "»" : ""}`),
          knopf("Wegnehmen", () => {
            S.fz = S.fz.filter(y => y !== x);
            S.leute = S.leute.filter(y => y !== x);
            wahl = alle()[0]?.nr ?? 0;
            h.sichere();
            flotteNeu();
            zeige();
          })
        )
      );
    const zaehler = (n, wort, tief, hoch, tun) => {
      const z = el("div", "zahl"),
        a = knopf("−", () => {
          tun(n - 1);
          zeige();
        }),
        b = knopf("+", () => {
          tun(n + 1);
          zeige();
        });
      a.disabled = n <= tief;
      b.disabled = n >= hoch;
      a.setAttribute("aria-label", "weniger " + wort);
      b.setAttribute("aria-label", "mehr " + wort);
      z.append(a, el("span", "", n + " " + wort), b);
      return z;
    };
    D.append(
      feld(
        zaehler(zahl, "Fahrzeuge", 0, 8, n => (zahl = n)),
        zaehler(zahlP, "zu Fuss", 0, 6, n => (zahlP = n))
      ),
      feld(knopf(alle().length ? "Neu verteilen" : "Verteilen", verteilen), knopf("Beispiel", h.beispiel))
    );
    const los = knopf("Los!", losfahren, "haupt");
    los.disabled = !alle().length;
    T.append(los);
    h.sage(
      alle().length
        ? "Tippe auf ein Stück, wenn noch jemand starten soll."
        : gross
          ? "Tippe an, wo jemand starten soll."
          : "Baue zuerst eine Landschaft oder nimm das Beispiel."
    );
  }
  function aufstellen(D, T) {
    T.append(
      knopf("Abbrechen", () => {
        start = art = ziele = null;
        zeige();
      })
    );
    if (!art) {
      const da = F.netzeAuf(S, start),
        L =
          S.fz.length < 8
            ? Object.entries(FAHRZEUGE)
                .filter(([a, x]) => da.includes(x.z) && F.erreichbar(S, a, start).ziele.size)
                .map(([a, x]) => [a, x, () => F.erreichbar(S, a, start).ziele])
            : [],
        P =
          S.leute.length < 6
            ? Object.entries(G.LEUTE)
                .filter(([a]) => G.ziele(K, a, start, Z.leute).ziele.size)
                .map(([a, x]) => [a, x, () => G.ziele(K, a, start, Z.leute).ziele])
            : [];
      const reihe = l =>
        l.length &&
        D.append(
          feld(
            ...l.map(([a, x, f]) =>
              knopf(x.n, () => {
                art = a;
                ziele = f();
                zeige();
              })
            )
          )
        );
      reihe(L);
      reihe(P);
      h.sage(
        L.length + P.length
          ? "Wer startet hier?"
          : da.length
            ? `Von hier führt ${da.map(z => NETZNAME[z]).join(", ")} nirgends hin.`
            : "Hier kommt niemand weg.",
        L.length + P.length ? "" : "nein"
      );
    } else h.sage(`${artVon({ art }).n}: Tippe das Ziel an (gelb).`);
  }
  function steuern(D, T) {
    if (!stehtVon(wahl) || stehtVon(wahl).an !== null) {
      wahl = [...Z.leute, ...Z.fz].find(x => x.an === null).nr;
      wer();
    }
    const f = v();
    if (!f) return zuFuss(D, T);
    const FZ = FAHRZEUGE[f.art],
      e = F.erlaubt(S, f, f.w),
      hoechst = F.erlaubt(S, f, GAS),
      setze = w => {
        f.w = w;
        zeige();
      };
    const plus = knopf("+", () => setze(f.w <= 0 ? 1 : Math.min(hoechst, e + 1) >= hoechst ? GAS : e + 1)),
      minus = knopf("−", () => setze(Math.max(0, e - 1)));
    plus.disabled = e >= hoechst;
    minus.disabled = e <= 0;
    plus.setAttribute("aria-label", "schneller");
    minus.setAttribute("aria-label", "langsamer");
    const t = el("div", "tempo"),
      an2 = el("span");
    an2.append(
      el("b", "", tempoText(f, e)),
      el(
        "small",
        "",
        e
          ? `${Math.abs(e)} ${Math.abs(e) === 1 ? "Feld" : "Felder"}${e === hoechst && e > 0 ? ", schneller geht hier nicht" : ""}`
          : f.w > 0
            ? "wartet"
            : "angehalten"
      )
    );
    t.append(minus, an2, plus);
    const halt = knopf("Halt", () => setze(f.w === 0 ? GAS : 0)),
      rv = knopf("Rückwärts", () => setze(f.w < 0 ? GAS : -FZ.rv));
    halt.setAttribute("aria-pressed", f.w === 0);
    rv.setAttribute("aria-pressed", f.w < 0);
    rv.disabled = !F.erlaubt(S, JSON.parse(JSON.stringify(f)), -1);
    D.append(t);
    const mehr = [halt, rv];
    if (FZ.z === "G") {
      const u = knopf("Richtung wechseln", () => {
        alt.push(JSON.stringify({ Z, wahl }));
        if (F.kehre(S, f, Z.fz)) lageZeigen();
        else {
          alt.pop();
          h.sage("Hier ist es dafür zu eng.", "nein");
          return;
        }
        zeige();
      });
      mehr.push(u);
    } else if (F.spurFrei(S, f)) {
      const l = knopf(FZ.z === "F" ? "Links fahren" : "Linke Spur", () => {
        f.l = f.l ? 0 : 1;
        zeige();
      });
      l.setAttribute("aria-pressed", !!f.l);
      mehr.push(l);
    }
    if (FZ.z === "G" && F.spurFrei(S, f)) {
      const l = knopf("Gleis wechseln", () => {
        f.l = f.l === f.ov ? 1 - f.ov : f.ov;
        zeige();
      });
      l.setAttribute("aria-pressed", f.l !== f.ov);
      mehr.push(l);
    }
    const b = F.buchtVoraus(S, f);
    if (b > 0) {
      const g = f.weg[b],
        k = knopf("Ausweichstelle", () => {
          g.bucht = g.bucht ? 0 : 1;
          zeige();
        });
      k.setAttribute("aria-pressed", !!g.bucht);
      mehr.push(k);
    }
    D.append(feld(...mehr));
    const A = F.abzweigung(S, f);
    if (A)
      D.append(
        feld(
          ...[...A.wahl]
            .sort((x, y) => (x === A.a) - (y === A.a) || wende(A, x) - wende(A, y))
            .map(x => {
              const k = knopf("", () => biege(x), "ab"),
                i = el("i", "", "↑");
              i.style.transform = `rotate(${x === A.a ? 180 : (wende(A, x) * 360) / S.n}deg)`;
              k.append(i, richtung(A, x));
              k.setAttribute("aria-pressed", A.jetzt === x);
              return k;
            })
        )
      );
    if (A && A.jetzt === undefined && F.schonGewaehlt(S, f))
      D.lastChild.append(
        knopf("neu wählen", () => {
          F.neuWaehlen(S, f);
          zeige();
        })
      );
    minutenKnoepfe(T);
    if (!stand) h.sage(A && A.jetzt === undefined ? `Wohin fährt ${kf(wahl).name}?` : `Du steuerst ${kf(wahl).name}.`);
  }
  function minutenKnoepfe(T) {
    const z = knopf("Minute zurück", () => {
      const q = JSON.parse(alt.pop());
      Z = q.Z;
      wahl = q.wahl;
      lageZeigen();
      zeige();
      h.sage("Eine Minute zurück.");
    });
    z.disabled = !alt.length;
    T.append(z, knopf(Z.fz.some(x => x.an === null) ? "1 Minute fahren" : "Nächste Minute", fahre, "haupt"));
  }
  // ---------- Zu Fuss: Schritt für Schritt mit Pfeilen (auf dem Bildschirm oder Tastatur)
  let halten = 0;
  const PFEILE = {
    4: [
      ["↑", 0, -1, 2, 1],
      ["←", -1, 0, 1, 2],
      ["↓", 0, 1, 2, 2],
      ["→", 1, 0, 3, 2]
    ],
    6: [
      ["↖", -0.5, -0.87, 1, 1],
      ["↗", 0.5, -0.87, 2, 1],
      ["←", -1, 0, 1, 2],
      ["→", 1, 0, 2, 2],
      ["↙", -0.5, 0.87, 1, 3],
      ["↘", 0.5, 0.87, 2, 3]
    ]
  };
  // Richtung auf dem Bildschirm → Richtung im Raster, auch wenn die Karte in 3D gedreht ist
  function richtungZu(x, y) {
    const R4 = G.richtungen(S.n),
      c = Math.cos(W.yaw),
      s = Math.sin(W.yaw),
      X = x * c + y * s,
      Y = -x * s + y * c;
    let b = 0,
      w = -9;
    R4.forEach(([u, q], i) => {
      const [a, d] = G.mm(S.n, u, q),
        z = (a * X + d * Y) / Math.hypot(a, d);
      if (z > w + 1e-6) {
        w = z;
        b = i;
      }
    });
    return b;
  }
  function anfang(p, x) {
    h.sage(
      p.an === null && G.amZiel(S.n, p, x)
        ? `${x.name} ist am Ziel.`
        : G.rest(p)
          ? `${x.name} geht mit den Pfeilen.`
          : `${x.name} wartet auf die nächste Minute.`
    );
  }
  function zuFuss(D, T) {
    const p = pn(),
      x = kf(wahl),
      pad = el("div", "pad p" + S.n),
      t = el("div", "gang");
    t.append(el("b", "", ""), el("small", "", ""));
    const zur = knopf("Schritt zurück", schrittZurueck, "zurueck");
    t.append(zur);
    for (const [z, a, b, sp, ze] of PFEILE[S.n]) {
      const k = el("button", "", z);
      k.style.gridArea = `${ze} / ${sp}`;
      k.setAttribute(
        "aria-label",
        "Schritt " +
          {
            "↑": "hinauf",
            "↓": "hinunter",
            "←": "nach links",
            "→": "nach rechts",
            "↖": "links hinauf",
            "↗": "rechts hinauf",
            "↙": "links hinunter",
            "↘": "rechts hinunter"
          }[z]
      );
      const los = () => schritt(richtungZu(a, b));
      k.onpointerdown = e => {
        if (e.button) return;
        e.preventDefault();
        aus();
        if (los())
          halten = setTimeout(function nochmals() {
            if (los()) halten = setTimeout(nochmals, 140);
          }, 330);
      };
      k.onclick = e => {
        if (!e.detail) los();
      };
      k.onpointerup = k.onpointerleave = k.onpointercancel = aus;
      k.oncontextmenu = e => e.preventDefault();
      pad.append(k);
    }
    const d = el("div", "gehen");
    d.append(pad, t);
    D.append(d);
    gangText();
    minutenKnoepfe(T);
    if (!stand) anfang(p, x);
  }
  const aus = () => {
    clearTimeout(halten);
    halten = 0;
  };
  function gangText() {
    const p = pn(),
      t = $(".gang");
    if (!p || !t) return;
    const n = G.rest(p),
      am = G.amZiel(S.n, p, kf(p.nr));
    t.children[0].textContent = am ? "am Ziel" : n ? "noch " + schritte(n) : "wartet";
    t.children[1].textContent = G.LEUTE[p.art].n + (G.LEUTE[p.art].breit === 2 ? ", braucht zwei Schritte Breite" : "");
    t.children[2].disabled = !p.zug.length;
    for (const k of $(".pad").children) k.classList.toggle("leer", !n || am);
  }
  const aufZone = z => {
    const f = Z.fz.find(q => q.an === null && F.trifftZone(F.koerper(S, q), z));
    return f ? f.nr : null;
  };
  // Ein Schritt. Liefert true, solange dieselbe Person weitergehen kann
  function schritt(r) {
    const p = pn();
    if (!laeuft || !p || p.an !== null || fahre.zu) return false;
    const x = kf(p.nr),
      war = G.amZiel(S.n, p, x),
      g = G.geh(K, Z.leute, p, r, aufZone);
    if (g) {
      if (g.art === "fertig") h.sage(`${x.name} hat für diese Minute keine Schritte mehr.`);
      else if (g.art === "person") h.sage(`Zu eng: Hier steht ${kf(g.nr).name}.`, "nein");
      else if (g.art === "fahrzeug") h.sage(`${kf(g.nr).name} steht auf dem Übergang. ${x.name} muss warten.`, "nein");
      else h.sage("Dort kann man nicht gehen.");
      return false;
    }
    M.stelle(S.n, p.nr, p, ruhig() ? 0 : 1);
    stand = "";
    const da = !war && G.amZiel(S.n, p, x);
    if (da) stand = `${x.name} ist am Ziel.`;
    if (G.rest(p) && !da) {
      gangText();
      wer();
      karte();
      hin();
      anfang(p, x);
      return true;
    }
    aus();
    const n = Z.leute.find(q => q.an === null && q !== p && G.rest(q) === G.LEUTE[q.art].schritte && !G.amZiel(S.n, q, kf(q.nr))); // die Nächsten, die noch nicht gegangen sind
    if (da) h.sage(stand, "gut");
    else
      h.sage(
        n
          ? `${x.name} ist gegangen. Jetzt ${kf(n.nr).name}.`
          : Z.fz.some(q => q.an === null)
            ? "Alle sind gegangen. Jetzt die Fahrzeuge."
            : "Alle sind gegangen."
      );
    const f = n || Z.fz.find(q => q.an === null);
    stand ||= "-";
    if (f) wahl = f.nr;
    zeige();
    hin(1);
    stand = "";
    return false;
  }
  function schrittZurueck() {
    const p = pn();
    if (!p || !G.schrittZurueck(K, p)) return;
    const B2 = Z.leute.some(
      q =>
        q !== p &&
        q.an === null &&
        G.felderVon(S.n, G.LEUTE[q.art].breit, q.x, q.y).some(([a, b]) =>
          G.felderVon(S.n, G.LEUTE[p.art].breit, p.x, p.y).some(([c, d]) => a === c && b === d)
        )
    );
    if (B2) {
      p.zug.push([p.x, p.y, p.w]);
    }
    M.stelle(S.n, p.nr, p, ruhig() ? 0 : 1);
    zeige();
  }
  function taste(e) {
    if (!an || $("#fahr").inert) return;
    const k = e.key,
      x = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k];
    if (k === "Enter") {
      if (laeuft && !fertig()) fahre();
      return;
    }
    if (/^[1-9]$/.test(k)) {
      const y = alle()[k - 1];
      if (y && laeuft) nimm(y.nr);
      return;
    }
    if (!laeuft) return;
    if (k === "Backspace") {
      e.preventDefault();
      return schrittZurueck();
    }
    if (!x) return;
    e.preventDefault();
    const p = pn();
    if (p) {
      if (S.n === 4 || !x[1]) return void schritt(richtungZu(...x)); // Waben: hinauf und hinunter im Zickzack
      const l = richtungZu(-0.5, 0.87 * x[1]),
        r = richtungZu(0.5, 0.87 * x[1]),
        geht = q => {
          const [a, b] = G.richtungen(6)[q];
          return G.passt(K, G.LEUTE[p.art].breit, p.x + a, p.y + b);
        },
        z = p.y & 1 ? [l, r] : [r, l];
      return void schritt(geht(z[0]) ? z[0] : geht(z[1]) ? z[1] : z[0]);
    }
    const f = v();
    if (!f || f.an !== null) return;
    if (x[1]) {
      const b = $("#steuer .tempo").children[x[1] < 0 ? 2 : 0];
      if (!b.disabled) b.click();
      return;
    }
    const A = F.abzweigung(S, f);
    if (!A) return;
    const L = A.wahl.filter(b => b !== A.a).sort((a, b) => wende(A, a) - wende(A, b));
    if (!L.length) return;
    const i = L.indexOf(A.jetzt),
      m = L.reduce((q, b, j) => (Math.abs(wende(A, b)) < Math.abs(wende(A, L[q])) ? j : q), 0);
    biege(
      L[
        i < 0
          ? wende(A, L[m])
            ? x[0] < 0
              ? 0
              : L.length - 1
            : Math.max(0, Math.min(L.length - 1, m + x[0]))
          : Math.max(0, Math.min(L.length - 1, i + x[0]))
      ]
    );
  }
  function ende(D, T) {
    D.append(el("p", "satz", `Alle sind da. Ihr habt ${min(Z.t)} gebraucht. Ohne die anderen auf dem Weg wären es ${min(ideal)}.`));
    T.append(
      knopf("Nochmals", losfahren),
      knopf(
        "Neu verteilen",
        () => {
          laeuft = false;
          flotteNeu();
          verteilen();
        },
        "haupt"
      )
    );
    h.sage("Alle am Ziel!", "gut");
  }
  function biege(b) {
    const f = v(),
      A = F.abzweigung(S, f);
    if (!A) return;
    F.waehle(S, f, A, b);
    if (f.w === 0) f.w = GAS;
    stand = "";
    zeige();
  }
  function losfahren() {
    flotteNeu();
    laeuft = true;
    stand = "";
    start = art = ziele = null;
    ideal = Math.max(0, ...S.fz.map(x => F.allein(S, x) || 0), ...S.leute.map(G.alleinP));
    wahl = (S.leute[0] || S.fz[0]).nr;
    zeige();
    hin(1);
  }
  function fahre() {
    if (fahre.zu) return;
    aus();
    const E = F.minute(S, Z, G.gesperrt(K, Z.leute));
    G.minuteVorbei(S.n, E.Z.leute, S.leute, E.Z.t);
    alt.push(JSON.stringify({ Z, wahl }));
    if (alt.length > 300) alt.shift();
    fahre.zu = true;
    $("#fahr").inert = true;
    const vorher = Z,
      still = ruhig();
    karte(E.bild(0));
    W.bewege(
      still ? 1 : E.e.some(Boolean) ? 1500 : 150,
      s => {
        const Q = E.bild(s);
        S.fz.forEach((x, i) => {
          B.stelle(S, x.nr, Q[i]);
          const m = marken.get("n" + x.nr);
          if (m && Q[i]) {
            m.x = Q[i][0].x;
            m.z = Q[i][0].y;
            m.y = 34 + Q[i][0].hoch * 95;
          }
        });
      },
      () => {
        fahre.zu = false;
        $("#fahr").inert = false;
        Z = E.Z;
        lageZeigen();
        stand = "";
        const neu = [
            ...Z.fz.filter((f, i) => f.an !== null && vorher.fz[i].an === null),
            ...Z.leute.filter((f, i) => f.an !== null && vorher.leute[i].an === null)
          ].map(f => kf(f.nr).name),
          i = E.grund.findIndex(g => g && g.nr !== undefined && !g.fuss),
          zu = E.grund.findIndex(g => g && g.fuss),
          w = E.grund.findIndex(g => g === "wohin");
        const wie = [...Z.leute].find(q => q.an === null);
        if (wie) wahl = wie.nr; // zuerst gehen die Leute
        if (i >= 0) {
          if (!wie) wahl = Z.fz[i].nr;
          const g = kf(E.grund[i].nr).name;
          stand = `Hup! Hier ist es zu eng für ${kf(Z.fz[i].nr).name} und ${g}.`;
          h.sage(stand, "nein");
        } else if (w >= 0) {
          if (!wie) wahl = Z.fz[w].nr;
          stand = `${kf(Z.fz[w].nr).name} steht an einer Abzweigung. Wohin?`;
          h.sage(stand);
        } else if (zu >= 0) {
          stand = `${kf(Z.fz[zu].nr).name} wartet, bis ${kf(E.grund[zu].nr).name} drüben ist.`;
          h.sage(stand);
        } else if (neu.length) {
          stand = `${neu.join(" und ")} ${neu.length > 1 ? "sind" : "ist"} am Ziel.`;
          h.sage(stand, "gut");
        }
        if (an) {
          zeige();
          hin();
        }
        stand = "";
      }
    );
  }
  function hin(nah) {
    // Karte nachschieben, wenn wer gewählt ist, am Rand oder ausserhalb liegt. Zu Fuss näher heran, damit man die Schritte sieht.
    const f = v(),
      p = pn(),
      o = f || p;
    if (!o || o.an !== null) return;
    const k = f ? F.koerper(S, f)[0] : (([x, y]) => ({ x, y }))(G.punkt(S.n, G.LEUTE[p.art].breit, p.x, p.y)),
      [a, b] = W.schirm(k.x, 0, k.y),
      d = W.d,
      g = feldPx(),
      [u, w] = p ? [Math.min(230, W.w * 0.62, W.h * 0.62), 600] : [74, 170],
      d1 = nah && g < u ? (d * g) / u : nah && g > w ? (d * g) / 120 : d,
      r = p ? 70 : 50;
    if (d === d1 && a > r && b > r && a < W.w - r && b < W.h - r - 10) return;
    hin.a && W.anim.delete(hin.a);
    const x = W.x,
      z = W.z,
      still = ruhig();
    hin.a = W.bewege(still ? 1 : 380, s => {
      W.d = d + (d1 - d) * s;
      W.x = x + (k.x - x) * s;
      W.z = z + (k.y - z) * s;
    });
  }
  const flotteLeer = () => {
    B.leeren();
    M.leeren();
    marken.clear();
    $("#marken").replaceChildren();
  };
  let sucht = null;
  function verteilen() {
    if (sucht) return;
    if (alt.length) alt = [];
    laeuft = false;
    start = art = ziele = null;
    K = G.gehnetz(S);
    const nun = S,
      V = F.verteile(S, zahl, Math.random);
    S.leute = [];
    flotteLeer();
    h.sage("Einen Moment, alle werden verteilt …");
    $("#fahr").inert = true;
    const weiter = () => {
      if (S !== nun) {
        sucht = null;
        $("#fahr").inert = false;
        return;
      }
      const t = performance.now();
      let q;
      do q = V.next();
      while (!q.done && performance.now() - t < 40);
      if (!q.done) return (sucht = setTimeout(weiter, 0));
      sucht = null;
      $("#fahr").inert = false;
      S.leute = G.verteileLeute(S, K, zahlP, Math.random);
      wahl = alle()[0]?.nr ?? 0;
      h.sichere();
      flotteNeu();
      zeige();
      if (!alle().length) h.sage("Noch kein Weg lang genug. Baue weiter.", "nein");
      else if (S.fz.length < zahl || S.leute.length < zahlP)
        h.sage(`Hier hat es Platz für ${S.fz.length} Fahrzeuge und ${S.leute.length} zu Fuss.`);
    };
    sucht = setTimeout(weiter, 30);
  }
  function tippe(q, r, x, y) {
    if (fahre.zu || sucht) return;
    const k = R.key(q, r);
    if (ziele) {
      if (!ziele.has(k)) return h.sage("Dorthin führt kein Weg.", "nein");
      if (G.LEUTE[art]) {
        const p = G.neuePerson(K, S.leute, art, start, k);
        if (!p) return h.sage("Dorthin führt kein Weg.", "nein");
        S.leute.push(p);
        wahl = p.nr;
        start = art = ziele = null;
        h.sichere();
        flotteNeu();
        return zeige();
      }
      const n = F.neuesFahrzeug(S, art, start, k);
      if (!n || !F.platzFrei(S, n)) return h.sage("Am Start hat es dafür keinen Platz.", "nein");
      S.fz.push(n);
      wahl = n.nr;
      start = art = ziele = null;
      h.sichere();
      flotteNeu();
      return zeige();
    }
    let best = null;
    if (!start)
      S.fz.forEach((f, i) => {
        if (Z.fz[i].an !== null) return;
        for (const b of F.koerper(S, Z.fz[i])) {
          const d = Math.hypot(b.x - x, b.y - y) - b.l / 2;
          if (d < 22 && (!best || d < best[0])) best = [d, f.nr];
        }
      });
    if (!start)
      for (const p of Z.leute)
        if (p.an === null) {
          const [a, b] = G.punkt(S.n, G.LEUTE[p.art].breit, p.x, p.y),
            d = Math.hypot(a - x, b - y) - 14;
          if (d < 8 && (!best || d < best[0])) best = [d, p.nr];
        }
    if (laeuft) {
      const f = v(),
        A = f && f.an === null && F.abzweigung(S, f),
        b = A && A.wahl.find(c => F.nachbar(S, A.k, c) === k);
      if (best && best[1] !== wahl) return nimm(best[1]);
      if (A && b !== undefined && b !== false) return biege(b);
      return;
    }
    if (best && best[1] !== wahl) {
      wahl = best[1];
      return zeige();
    }
    if (!S.teile[k]) return;
    if (S.fz.length >= 8 && S.leute.length >= 6) return h.sage("Mehr haben nicht Platz. Nimm zuerst jemanden weg.", "nein");
    start = k;
    art = ziele = null;
    zeige();
  }
  let zuletzt = "";
  const fuer = () => S.n + JSON.stringify([S.teile, S.fz, S.leute]);
  return {
    schieb: () => {
      schieb();
      if (an) pfeile();
    },
    tippe,
    fahre: () => laeuft && !$("#fahr").inert && fahre(),
    taste,
    oeffne() {
      an = true;
      S = h.S();
      S.fz ||= [];
      S.leute ||= [];
      const neu = fuer();
      if (neu !== zuletzt || !Z) {
        laeuft = false;
        F.pruefeFz(S);
        G.pruefeLeute(S, G.gehnetz(S));
        wahl = alle()[0]?.nr ?? 0;
        flotteNeu();
      } else {
        S.fz.forEach(x => B.dazu(x));
        S.leute.forEach(x => M.dazu(x));
        lageZeigen();
      }
      start = art = ziele = null;
      stand = "";
      zeige();
    },
    schliesse() {
      an = false;
      aus();
      clearTimeout(sucht);
      sucht = null;
      $("#fahr").inert = false;
      zuletzt = S ? fuer() : "";
      flotteLeer();
      W.neu();
    },
    get Z() {
      return Z;
    },
    get wahl() {
      return wahl;
    },
    set wahl(n) {
      wahl = n;
      zeige();
    },
    zeige,
    losfahren,
    F,
    G,
    schritt,
    get K() {
      return K;
    }
  };
}
