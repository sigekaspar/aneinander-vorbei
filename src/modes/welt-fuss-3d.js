/* «Zu Fuss» in 3D: Knöpfe über der Karte und Verbindung zwischen dem laufenden Spiel und der gezeichneten 3D-Welt (src/welt3d/).
   Oben = Draufsicht, 3D = drehbare Übersicht, POV = mit den Augen der gesteuerten Person, Cockpit = mitfahren in einem Fahrzeug.
   Das Spiel bleibt genau gleich: Gesteuert wird mit den gleichen Tasten und Knöpfen. Wer in 3D wohin schaut und wohin POV zeigt, ist dieselbe Richtung.
   X = Brücke zu welt-fuss.js, X.S_ = Brücke zu welt.js oder waben.js */
import { THREE, neueWelt } from "../welt3d/lade.js";
import { baueSzene } from "../welt3d/fuss-szene.js";
import { macheAnsicht } from "../welt3d/ansicht.js";
import { WARTEN } from "../engine/welt-fuss.js";
import { esc } from "../ui.js";

const SICHTEN = [
    ["karte", "Oben"],
    ["drei", "3D"],
    ["auge", "POV"],
    ["cockpit", "Cockpit"]
  ],
  /* gleiche Speicherplätze wie die 3D-Welt der anderen Verkehrsmittel (src/welt3d.js) */
  MERK = "av5-3d-",
  PI = Math.PI;
const lies = (k, d) => {
    try {
      return localStorage.getItem(MERK + k) || d;
    } catch (e) {
      return d;
    }
  },
  merke = (k, v) => {
    try {
      localStorage.setItem(MERK + k, v);
    } catch (e) {
      /* ohne Speicher gilt die Wahl nur jetzt */
    }
  };

export function macheFuss3D(X) {
  const { S_ } = X,
    box = document.getElementById("mapbox"),
    leiste = document.createElement("span"),
    einst = document.getElementById("menuansicht"),
    feld = document.createElement("div");
  let sicht = "karte",
    guete = lies("modus", matchMedia("(pointer: coarse)").matches ? "handy" : "schoen"),
    zeit = lies("zeit", "11"),
    regen = lies("wetter", "0"),
    A = null,
    schluessel = "",
    wagen = 0,
    warten = 0,
    kopf = [] /* in dieser Runde gewählte Blickrichtung (POV), im Bogenmass; sonst gilt die Richtung der Figur (X.blick) */,
    seit = { i: -1, r: -1, n: 0 };
  leiste.className = "viewsw wfsicht";
  leiste.setAttribute("role", "group");
  leiste.setAttribute("aria-label", "Ansicht");
  leiste.hidden = true;
  feld.className = "wf3d";
  feld.hidden = true;
  feld.innerHTML = `<div class="wfnamen" aria-hidden="true"></div><div class="wfdreh"></div><p class="wfladen" role="status"></p>`;
  document.getElementById("levels").after(leiste);
  box.append(feld);
  const [namen, dreh, laden] = feld.children;

  /* ---------- Richtungen ---------- */
  const winkelVon = r => {
      const K = X.K,
        a = K.mm(0, 0),
        b = K.mm(...K.RICHT[r]);
      return Math.atan2(b[1] - a[1], b[0] - a[0]);
    },
    diff = (a, b) => {
      const d = a - b;
      return d - Math.round(d / (2 * PI)) * 2 * PI;
    },
    naechsteR = w => X.K.RICHT.map((q, r) => r).sort((a, b) => Math.abs(diff(winkelVon(a), w)) - Math.abs(diff(winkelVon(b), w)))[0],
    weit = (i, p, r) => {
      let n = 0;
      while (n < 9 && X.K.passt(i, p.x + X.K.RICHT[r][0] * (n + 1), p.y + X.K.RICHT[r][1] * (n + 1))) n++;
      return n;
    },
    /* am Anfang: dem Trottoir entlang, möglichst zum Ziel hin */
    schau = i => (kopf[i] !== undefined ? kopf[i] : naechsteWinkel(X.blick(i))),
    naechsteWinkel = w => winkelVon(naechsteR(w)),
    anfang = i => {
      const K = X.K,
        e = X.R.ende[i],
        [x, y] = K.mitte(i, e.x, e.y),
        [zx, zy] = K.mitte(i, ...K.L[i].halte[Math.min(e.h, K.L[i].halte.length - 1)]),
        w = Math.atan2(zy - y, zx - x);
      let best = 0,
        wert = -1e9;
      K.RICHT.forEach((q, r) => {
        const v = weit(i, e, r) * (1.3 + Math.cos(diff(winkelVon(r), w)));
        if (v > wert) ((wert = v), (best = r));
      });
      return winkelVon(best);
    };
  /* Taste oder Knopf → Richtung auf der Karte, vom Blick der Person aus */
  function relativ(i, r) {
    if (sicht !== "auge" || r === "z" || r === WARTEN || i < 0) return r;
    const w = schau(i),
      K = X.K,
      g = PI / 3;
    if (r === "o") return naechsteR(w);
    if (r === "u") return naechsteR(w + PI);
    if (!K.hex) return naechsteR(w + (r === 0 ? PI / 2 : r === 1 ? -PI / 2 : r === 2 ? PI : 0));
    if (r > 1) return naechsteR(w + { 4: g, 3: -g, 2: 2 * g, 5: -2 * g }[r]);
    const s = r === 0 ? 1 : -1,
      p = X.R.ende[i],
      a = naechsteR(w + s * g),
      b = naechsteR(w + s * 2 * g);
    return weit(i, p, a) >= weit(i, p, b) ? a : b;
  }
  /* nach einem gelungenen Schritt: dreimal in die gleiche andere Richtung → die Person dreht sich dorthin. true = Taste zuerst loslassen */
  function gegangen(i, r) {
    if (sicht !== "auge" || r === WARTEN) return false;
    seit = seit.i === i && seit.r === r ? { i, r, n: seit.n + 1 } : { i, r, n: 1 };
    const d = Math.abs(diff(winkelVon(r), schau(i)));
    if (d < 0.2 || d > 2.9 || seit.n < 3) return false;
    kopf[i] = winkelVon(r);
    seit.n = 0;
    return true;
  }
  const drehe = s => {
    const i = X.wahl;
    if (sicht === "cockpit") {
      const da = S_.drei.graue(performance.now()),
        n = da.length;
      for (let k = 1; k <= n; k++) {
        const j = (wagen + s * k + n * k) % n;
        if (da[j]) {
          wagen = j;
          break;
        }
      }
      return zeige();
    }
    if (i < 0) return;
    kopf[i] = winkelVon(naechsteR(schau(i) + (s * 2 * PI) / X.K.RICHT.length));
    seit.n = 0;
    if (!X.R.spur[i].length) X.blicke(i, kopf[i]);
    if (A) A.gradaus();
  };

  /* ---------- Was die Szene vom Spiel wissen will ---------- */
  /* POV: alle stehen dort, wo sie sind, wenn die gesteuerte Person ihren letzten Schritt gemacht hat */
  const planZeit = () => {
      const i = X.wahl;
      if (sicht !== "auge" || S_.anim || S_.finished || i < 0) return null;
      const s = X.R.spur[i][X.R.spur[i].length - 1];
      return s ? s.t + s.d : null;
    },
    teile = B => B && { teile: B.parts },
    farbeHell = c => "#" + new THREE.Color(c).lerp(new THREE.Color("#ffffff"), 0.55).getHexString();
  const D = () => ({
    K: X.K,
    W: S_.Wd,
    E: S_.E,
    farbe: X.farbe,
    leute: now =>
      X.lagen(now, planZeit()).map((p, i) => ({
        ...p,
        w: !S_.anim && (sicht === "auge" || !X.R.spur[i].length) && i === X.wahl ? schau(i) : (p.winkel * PI) / 180,
        ring: sicht === "drei" && !S_.anim && !S_.finished && i === X.wahl && !p.weg ? X.K.mitte(i, X.R.ende[i].x, X.R.ende[i].y) : null
      })),
    fahrzeuge: now => ({ graue: S_.drei.graue(now).map(teile) }),
    /* Verkehrsdienst: steht vor dem Zebrastreifen auf der Strasse und schaut zum Verkehr */
    dienst() {
      const z = S_.Wd.lotse && X.K.zebra[S_.Wd.lotse.zebra];
      return z ? { p: [z.m[0] + z.u[0] * (z.l + 5), z.m[1] + z.u[1] * (z.l + 5)], w: Math.atan2(z.u[1], z.u[0]) } : null;
    },
    zeichen() {
      const K = X.K,
        ruht = !S_.anim && !S_.finished,
        wege = ruht
          ? K.L.map((f, i) => ({
              farbe: X.farbe(i),
              breit: f.breit,
              p: X.R.spur[i].length ? [K.mitte(i, X.F[i].x, X.F[i].y), ...X.R.spur[i].map(s => K.mitte(i, s.x, s.y))] : []
            })).filter(w => w.p.length)
          : [],
        ziele = K.L.flatMap((f, i) =>
          X.F[i].an != null
            ? []
            : f.halte.slice(X.F[i].h).map(z => ({ p: K.mitte(i, ...z), breit: f.breit, farbe: X.farbe(i), hell: farbeHell(X.farbe(i)) }))
        );
      return { key: JSON.stringify([wege, ziele]), wege, ziele };
    }
  });

  /* ---------- Namen über den Köpfen ---------- */
  let schilder = [];
  const setze = (s, v, B, H) => (s.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) * B) / 2}px,${((1 - v.y) * H) / 2}px)`);
  let bilder = 0;
  const beschrifte = (cam, B, H, v) => {
    /* Meldungen über der Karte kommen und gehen: Höhe nachführen */
    if (++bilder % 12 === 0) hoehe();
    A &&
      A.O.leute.forEach((c, i) => {
        const s = schilder[i];
        if (!s) return;
        const weg = !c.da || (sicht === "auge" && i === X.wahl);
        if (!weg) v.set(c.x, c.y + c.auge + 0.55, c.z);
        const d = weg ? 0 : v.distanceTo(cam.position);
        if (!weg) v.project(cam);
        const zu = weg || v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05 || (sicht !== "drei" && d > 45);
        s.hidden = zu;
        if (!zu) setze(s, v, B, H);
      });
    /* Ziel der gesteuerten Person; ausserhalb des Bildes zeigt es am Rand, auf welcher Seite es liegt */
    const s = schilder[schilder.length - 1],
      i = X.wahl,
      f = X.K.L[i];
    s.hidden = !A || !f || X.F[i].an != null || sicht === "cockpit";
    if (s.hidden) return;
    const h = X.R.ende[i].h,
      [x, z] = A.O.P.ort(...X.K.mitte(i, ...f.halte[Math.min(h, f.halte.length - 1)]));
    v.set(x, 2.75, z).applyMatrix4(cam.matrixWorldInverse);
    const hinten = v.z > -0.2,
      seite = v.x < 0 ? -1 : 1;
    v.applyMatrix4(cam.projectionMatrix);
    const aus = hinten || Math.abs(v.x) > 0.86;
    if (aus) v.set(seite * 0.86, 0.45, 0);
    v.y = Math.max(-0.9, Math.min(0.78, v.y));
    const t = `${aus && seite < 0 ? "◀ " : ""}⚑ ${f.orte[h] || f.ort}${aus && seite > 0 ? " ▶" : ""}`;
    if (s.textContent !== t) s.textContent = t;
    s.style.setProperty("--pc", X.farbe(i));
    setze(s, v, B, H);
  };

  /* ---------- Szene bauen ---------- */
  const inhalt = () =>
    JSON.stringify([
      guete,
      S_.Wd.name,
      Object.values(S_.Wd.tiles).map(t => [t.x, t.y, t.type, t.kind, t.arms]),
      (S_.Wd.traffic || []).map(v => [v.key, v.L]),
      X.K.L.map(f => [f.art, f.name]),
      X.K.zebra.map(z => z.m),
      X.K.hindernis.map(z => [z.m, z.art])
    ]);
  function abbauen() {
    if (A) A.weg();
    A = null;
    schluessel = "";
  }
  function bauen() {
    warten = 0;
    if (sicht === "karte" || !X.K) return;
    const k = inhalt();
    if (A && k === schluessel) {
      A.setze(sicht, sicht === "cockpit" ? wagen : X.wahl);
      return A.weiter();
    }
    abbauen();
    laden.textContent = "3D wird gezeichnet …";
    laden.hidden = false;
    warten = setTimeout(() => {
      warten = 0;
      if (sicht === "karte" || !X.K) return;
      try {
        const AV = neueWelt(guete, feld.clientWidth, feld.clientHeight);
        A = macheAnsicht(THREE, AV, feld, () => baueSzene(THREE, AV, D()), {
          sichtbar: () => !feld.hidden && !document.hidden && (feld.isConnected || (abbauen(), false)),
          beschrifte,
          wetter: { zeit: +zeit, regen: +regen },
          test: window.__wf3dTest,
          tipp
        });
        A.O.auge = i => {
          const c = A.O.leute[i];
          if (!c || !c.da) return null;
          return { x: c.x + Math.cos(c.w) * c.vor, z: c.z + Math.sin(c.w) * c.vor, y: c.y + c.auge, w: c.w };
        };
        A.O.mitte = () => {
          const c = A.O.leute[X.wahl] || A.O.leute.find(q => q.da);
          if (!c || !c.da) return null;
          const e = X.R.ende[X.wahl];
          return e && !S_.anim ? A.O.P.ort(...X.K.mitte(X.wahl, e.x, e.y)) : [c.x, c.z];
        };
        schluessel = k;
        namen.innerHTML =
          X.K.L.map((f, i) => `<span hidden style="--pc:${X.farbe(i)}">${esc(f.name)}</span>`).join("") +
          `<span class="wfziel" hidden></span>`;
        schilder = [...namen.children];
        laden.hidden = true;
        A.setze(sicht, sicht === "cockpit" ? wagen : X.wahl);
        A.weiter();
        if (window.__wf3dTest) window.__wf3d = A;
      } catch (e) {
        console.error(e);
        abbauen();
        feld.querySelectorAll("canvas").forEach(c => c.remove());
        laden.textContent = "3D geht auf diesem Gerät nicht. Die Karte geht weiterhin.";
      }
    }, 40);
  }
  const tipp = (x, y) => {
    const K = X.K,
      nah = K.L.map((f, i) => (X.F[i].an != null ? 1e9 : Math.hypot(...K.mitte(i, X.F[i].x, X.F[i].y).map((a, k) => a - [x, y][k])))),
      i = nah.indexOf(Math.min(...nah));
    if (nah[i] < 14) return X.waehle(i);
    X.tippZebra(x, y);
  };

  /* Die Zeichnung endet dort, wo die Steuerleiste beginnt: So sieht man alles, ohne zu rollen */
  const dock = document.getElementById("dock"),
    hoehe = () => {
      if (sicht === "karte") return void (box.style.height = "");
      const oben = box.getBoundingClientRect().top + scrollY,
        frei = innerHeight - oben - dock.offsetHeight - 10;
      box.style.height = Math.max(200, Math.floor(frei)) + "px";
    };
  new ResizeObserver(hoehe).observe(dock);
  addEventListener("resize", hoehe);

  /* ---------- Knöpfe ---------- */
  function zeige() {
    const an = !!X.K && !document.body.classList.contains("fussbau") && !document.body.classList.contains("bauen");
    leiste.hidden = !an;
    if (!an && sicht !== "karte") sicht = "karte";
    const drei = sicht !== "karte";
    feld.hidden = !drei;
    document.body.classList.toggle("wf3dan", drei);
    if (!an) return hoehe();
    leiste.innerHTML = SICHTEN.map(([k, t]) => `<button type="button" data-s="${k}" aria-pressed="${k === sicht}">${t}</button>`).join("");
    einst.hidden = !drei;
    const wahl = (k, name, jetzt, l) =>
      `<span class="viewsw" role="group" aria-label="${name}">${l.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${v === jetzt}">${t}</button>`).join("")}</span>`;
    einst.innerHTML =
      wahl("zeit", "Tageszeit", zeit, [["11", "Tag"], ["22.5", "Nacht"]]) +
      wahl("wetter", "Wetter", regen, [["0", "Sonne"], ["1", "Regen"]]) +
      wahl("modus", "Zeichnung", guete, [["handy", "Handy"], ["schoen", "Schön"]]);
    const wer = X.K.L[X.wahl],
      v = (S_.Wd.traffic || [])[wagen];
    if (sicht === "cockpit" && !S_.drei.graue(performance.now())[wagen]) wagen = Math.max(0, S_.drei.graue(performance.now()).findIndex(Boolean));
    dreh.innerHTML =
      sicht === "auge" && wer
        ? `<button type="button" data-d="-1" aria-label="nach links drehen">⟲</button><b>${esc(wer.name)}</b><button type="button" data-d="1" aria-label="nach rechts drehen">⟳</button>`
        : sicht === "cockpit" && v
          ? `<button type="button" data-d="-1" aria-label="voriges Fahrzeug">◀</button><b>${esc(v.label || "Fahrzeug")} · fährt selbst</b><button type="button" data-d="1" aria-label="nächstes Fahrzeug">▶</button>`
          : sicht === "drei"
            ? `<button type="button" data-d="0">⤢ Alles</button>`
            : "";
    hoehe();
    if (A && drei) A.setze(sicht, sicht === "cockpit" ? wagen : X.wahl);
  }
  function stelle(s) {
    sicht = s;
    zeige();
    X.neuesFeld();
    if (s === "karte") return X.karteWieder();
    if (!warten) bauen();
  }
  leiste.addEventListener("click", ev => {
    const s = ev.target.closest("[data-s]");
    if (s && s.dataset.s !== sicht) stelle(s.dataset.s);
    if (ev.detail && document.activeElement) document.activeElement.blur();
  });
  einst.addEventListener("click", ev => {
    const b = ev.target.closest("[data-k]");
    if (!b) return;
    const { k, v } = b.dataset;
    merke(k, v);
    if (k === "zeit") zeit = v;
    if (k === "wetter") regen = v;
    const neu = k === "modus" && v !== guete;
    if (neu) guete = v;
    zeige();
    if (neu && !warten) bauen();
    else if (A) A.wetter({ zeit: +zeit, regen: +regen });
  });
  dreh.addEventListener("click", ev => {
    const b = ev.target.closest("[data-d]");
    if (!b) return;
    if (b.dataset.d === "0") A && A.uebersicht();
    else drehe(+b.dataset.d);
    if (ev.detail && document.activeElement) document.activeElement.blur();
  });
  new MutationObserver(() => {
    const bau = /(^| )(bauen|fussbau)( |$)/.test(document.body.className);
    if (leiste.hidden !== (bau || !X.K)) zeige();
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  return {
    relativ,
    gegangen,
    zeige,
    anfang,
    /* Runde vorbei: ab jetzt gilt wieder die Richtung, in die alle zuletzt gegangen sind */
    runde() {
      kopf.forEach((w, i) => w !== undefined && !X.R.spur[i].length && X.blicke(i, w));
      kopf = [];
      seit.n = 0;
    },
    get auge() {
      return sicht === "auge";
    },
    /* neue Runde oder neue Karte */
    neu() {
      kopf = [];
      seit = { i: -1, r: -1, n: 0 };
      zeige();
      if (sicht !== "karte" && !warten) bauen();
    },
  };
}
