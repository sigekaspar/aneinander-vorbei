// Landschaft bauen und spielen: Bedienung. Regeln in regeln.js (bauen), fahrt.js (fahren) und gehen.js (zu Fuss).
// Kartenformat S = { n: 6 | 4, form?: "strecke", hin?: Hinüber, teile: { "q,r": { q, r, rot, orte?: [eigene Namen], ev?, stop? (ereignis.js), t: { e: [Kanten], s: Zufall, x?: Sonderteil, a?: Ort } } }, fz: [Fahrzeuge], leute: [Leute] }
import { mitgebracht } from "../bauen-link.js";
import * as R from "./regeln.js";
import * as A from "./ablage.js";
import * as Alt from "./altlager.js";
import * as Tl from "./teilen.js";
import * as Ev from "./ereignis.js";
import { Ereignisse } from "./ereignisbild.js";
import * as B from "./bilder.js";
import { openScanner } from "../scan.js";
import { Welt } from "./welt3d.js";
import { fahrspiel } from "./fahrspiel.js";
import { teilBild, ecken } from "./zeichnen.js";
import { BEISPIEL } from "./beispiel.js";
import * as Zu from "./zufall.js";
import { CSS, HTML } from "./seite.js";
import { gemeinsam } from "./gemeinsam.js";
import { unterschied, einsetzen } from "./paket.js";
import { $, $$, setzeWurzel } from "./dom.js";
import { ARTEN, NETZE, WELTEN, FORMEN, FORMNAME, SONDER, istNetz, netz } from "./teile.js";
let mit = null, // gemeinsam bauen: Verbindung zu den anderen Geräten
  fahrt = null,
  modus = "bauen", // bauen, gestalten (Fahrzeuge und Leute) oder spielen
  radiert = false;
let S,
  W,
  id = "",
  name = "",
  feld = null,
  liste = [],
  sichtbar = 0,
  zurueck = [],
  lauf = 0,
  luecke = null,
  blick = null; // Ausschnitt im angehaltenen Spiel
const wunsch = { arten: new Set(), welt: "", form: "", x: "", ort: false };
let reiter = "strasse"; // welche Welt im Wunschmenü offen ist
const FORMNAMEN = { strecke: "Normal", kachel: "Kacheln", waben: "Waben" },
  reihe = () => S.form === "strecke";
const wort = () => (reihe() ? "Abschnitt" : S.n === 6 ? "Wabe" : "Kachel"),
  dieses = () => (reihe() ? "den Abschnitt" : "die " + wort()),
  eine = () => (reihe() ? "einen Abschnitt" : "eine " + wort());
let voll = false;
const sichere = () => {
  if (mit && !mit.bereit()) return; // Mitbauende: die Karte der Spielleitung ist noch nicht da
  mit?.changed();
  if (!A.sichere(id, S, name) && !voll) {
    voll = true;
    sage("Dieses Gerät speichert hier nichts. Beim Schliessen ist die Landschaft weg.", "nein");
  }
};
const da = () => feld && S.teile[R.key(...feld)];
const sage = (t, art = "") => {
  $("#sag").textContent = t;
  $("#sag").className = art;
  $("#sag").classList.toggle("lang", t.length > 54);
};

function merke() {
  zurueck.push(JSON.stringify(S));
  if (zurueck.length > 200) zurueck.shift();
}
function gelaende() {
  Ev.pruefe(S);
  W.ereignis.zeige(S);
  for (const [k, p] of Object.entries(S.teile))
    if ((p.bild || p.t.leer) && B.passeAn(p)) {
      W.nimm(k);
      W.setze(S.n, p);
    }
  W.bilder.zeige(S);
  W.zeigePlaetze(
    S.n,
    modus !== "bauen"
      ? []
      : R.plaetze(S)
          .filter(([q, r]) => !mit?.fremd(S, q, r))
          .map(([q, r]) => [q, r, true])
  );
  if (modus === "bauen") fahrt?.zeigePause();
  if (mit && modus === "bauen") W.flotte.zeigeWege([], mit.felder(S));
  schilder();
  $("#rueck").disabled = !zurueck.length;
}
function knoepfe() {
  const p = da(),
    g = p && gruppe(p);
  $("#drehen").disabled = !(g && g.rots.length > 1);
  $("#weg").disabled = !p || Object.keys(S.teile).length < 2;
  $("#davor").disabled = $("#danach").disabled = !p;
  $("#benenne").hidden = $("#zeichnung").hidden = !p;
  if (!p) malt = null;
  const kreuzung = p && Ev.arme(S.n, p).length;
  $("#zusatz").hidden = !p || !(kreuzung || Ev.moeglich(p).length || R.zusaetze(S, p).length);
  $("#zusatz").textContent = kreuzung
    ? "＋ Stopptafel"
    : p && Ev.moeglich(p).some(a => a !== "nebel" && !Ev.EREIGNIS[a].z)
      ? "＋ Hindernis, Haltestelle, Unfall"
      : "＋ Störung";
}
// Eigene Namen für den gewählten Platz, auch mehrere im gleichen Haus
function benennen() {
  const p = da();
  if (!p) return;
  const z = el("div", "zeile namen"),
    e = el("input");
  e.maxLength = 24;
  e.placeholder = "zum Beispiel Pizzeria";
  e.setAttribute("aria-label", "Name des Ortes");
  const setze = l => {
      if (S.teile[R.key(p.q, p.r)] !== p) return;
      merke();
      delete p.ort;
      if (l.length || p.t.a) p.orte = l;
      else delete p.orte;
      gelaende();
      sichere();
      knoepfe();
      sage(l.length ? `Hier: ${l.join(", ")}.` : "Hier ist kein Ort mehr.", "gut");
    },
    dazu = () => {
      const n = e.value.trim(),
        l = R.orte(p);
      e.value = "";
      if (n && !l.includes(n)) setze([...l, n]);
    },
    male = () => {
      const l = R.orte(p);
      z.replaceChildren(
        ...l.map(n => {
          const b = kn(n + " ✕", () => {
            setze(R.orte(p).filter(x => x !== n));
            male();
          });
          b.setAttribute("aria-label", n + " wegnehmen");
          return b;
        }),
        ...(l.length < 5 ? [e, kn("Dazu", () => (dazu(), male(), e.focus()))] : []),
        kn("Fertig", () => {
          dazu();
          z.remove();
        })
      );
    };
  e.onkeydown = v => {
    if (v.key === "Escape") return z.remove();
    if (v.key !== "Enter") return;
    v.preventDefault();
    dazu();
    male();
    e.focus();
  };
  $("#kopf .zeile")?.remove();
  male();
  $("#kopf").append(z);
  e.focus();
}
// Eigene Zeichnungen auf dem gewählten Stück: einscannen, aufstellen, verschieben (Feld antippen), Haus oder Hindernis ersetzen
let malt = null; // { p, i }: diese Zeichnung folgt dem Antippen
function zeichnung() {
  const p = da();
  if (!p) return;
  const z = el("div", "zeile namen zeichnungen"),
    bild = (k, tun, text) => {
      const b = kn("", tun, "bild"),
        i = el("img");
      i.src = B.hole(k).u;
      i.alt = "";
      b.append(i);
      b.setAttribute("aria-label", text);
      return b;
    },
    tu = (f, text) => {
      if (S.teile[R.key(p.q, p.r)] !== p) return;
      merke();
      f();
      gelaende();
      sichere();
      male();
      sage(text, "gut");
    },
    dazu = k => {
      if ((p.bild?.length || 0) >= B.HOECHST) return sage(`Auf ein Feld passen ${B.HOECHST} Zeichnungen.`, "nein");
      tu(() => {
        (p.bild ||= []).push({ k, ...B.lage(S, p, ...freierPlatz(p)), g: 40 });
        malt = { p, i: p.bild.length - 1 };
      }, "Tippe auf das Feld, wo sie stehen soll.");
    },
    male = () => {
      const benutzt = JSON.stringify([S, zurueck, ...A.liste().map(x => A.lade(x.id))]),
        o = [
          kn("📷 Einscannen", () =>
            openScanner(async r => {
              const m = B.merke(await B.klein(r.url), r.front);
              if (!m) return sage("Dieses Bild geht nicht.", "nein");
              dazu(m.k);
              if (!m.gespeichert) sage("Dieses Gerät hat keinen Platz mehr. Beim Schliessen ist die Zeichnung weg.", "nein");
            })
          ),
          ...B.liste().map(k => {
            const b = bild(k, () => dazu(k), "Diese Zeichnung aufstellen");
            if (benutzt.includes(k)) return b;
            const g = el("span", "minusplus");
            g.style.width = "auto";
            const w = kn("✕", () => (B.loesche(k), male()));
            w.setAttribute("aria-label", "Diese Zeichnung vom Gerät löschen");
            g.append(b, w);
            return g;
          }),
          kn("Fertig", () => {
            malt = null;
            z.remove();
          })
        ];
      if (p.bild) o.push(el("span", "hier", "Auf diesem Feld:"));
      p.bild?.forEach((b, i) => {
        if (!B.hole(b.k)) return;
        const g = el("span", "minusplus"),
          frei = !b.haus && !b.sperrt,
          wahl = bild(
            b.k,
            () => ((malt = frei ? { p, i } : null), male(), frei && sage("Tippe auf das Feld, wo sie stehen soll.")),
            "Diese Zeichnung verschieben"
          );
        wahl.setAttribute("aria-pressed", malt?.p === p && malt.i === i);
        g.append(wahl);
        if (frei)
          for (const d of [-1, 1]) {
            const n = B.GROSS[B.GROSS.indexOf(b.g) + d],
              c = kn(d < 0 ? "−" : "+", () => tu(() => (b.g = n), d < 0 ? "Kleiner." : "Grösser."));
            c.disabled = !n;
            c.setAttribute("aria-label", d < 0 ? "kleiner" : "grösser");
            g.append(c);
          }
        const rolle = (text, feld, an, aus) => {
          const c = kn(text, () =>
            tu(
              () => {
                const war = b[feld];
                if (feld === "sperrt" || b.sperrt) sperre(p, feld === "sperrt" && !war);
                p.bild.forEach(c => c[feld] && platzieren(p, c));
                delete b.haus;
                delete b.sperrt;
                if (war) platzieren(p, b);
                else {
                  b[feld] = 1;
                  malt = null;
                }
              },
              b[feld] ? aus : an
            )
          );
          c.setAttribute("aria-pressed", !!b[feld]);
          g.append(c);
        };
        if (B.kannHaus(p))
          rolle("Haus", "haus", `Jetzt ist es das Haus: ${R.orte(p).join(", ") || "ohne Namen"}.`, "Das alte Haus steht wieder da.");
        if (b.sperrt || sperrbar(p)) rolle("Hindernis", "sperrt", "Es steht jetzt am Strassenrand im Weg.", "Die Strasse ist wieder frei.");
        g.append(
          kn("Wegnehmen", () =>
            tu(() => {
              if (b.sperrt) sperre(p, false);
              p.bild.splice(p.bild.indexOf(b), 1);
              malt = null;
            }, "Die Zeichnung ist weg.")
          )
        );
        o.push(g);
      });
      z.replaceChildren(...o);
    };
  $("#kopf .zeile")?.remove();
  malt = null;
  male();
  $("#kopf").append(z);
  sage(p.bild ? "Tippe eine Zeichnung an, um sie zu verschieben." : "Scanne eine Zeichnung ein oder wähle eine aus.");
}
const freierPlatz = p => {
    const [x, y] = R.mitte(S.n, p.q, p.r);
    return [x - 34 + 34 * (p.bild?.length || 0), y - 42];
  },
  platzieren = (p, b) => {
    delete b.haus;
    delete b.sperrt;
    Object.assign(b, B.lage(S, p, ...freierPlatz({ ...p, bild: [] })), { g: b.g || 40 });
  },
  // Das Stück mit parkiertem Auto; die Zeichnung steht an dessen Stelle
  mitX = (p, x) => R.zusaetze(S, p).find(g => (g.t.x || "") === x),
  sperrbar = p => (!p.t.x || p.t.x === "parkiert") && !!mitX(p, "parkiert");
function sperre(p, an) {
  const g = mitX(p, an ? "parkiert" : "");
  if (!g || (p.t.x || "") === (an ? "parkiert" : "")) return;
  p.t = g.t;
  p.rot = g.rots[0];
  const k = R.key(p.q, p.r);
  W.nimm(k);
  W.setze(S.n, p);
}
// Antippen des Feldes stellt die gewählte Zeichnung dorthin
function stelleZeichnung(x, y) {
  const p = malt && da();
  if (!p || malt.p !== p || !$("#kopf .zeichnungen")) return false;
  const b = p.bild?.[malt.i],
    [q, r] = R.feldBei(S.n, x, y);
  if (!b || q !== p.q || r !== p.r) return false;
  merke();
  Object.assign(b, B.lage(S, p, x, y));
  gelaende();
  sichere();
  return true;
}
// Hindernis, Haltestelle und anderes auf das gelegte Stück setzen, ohne es sonst zu ändern
function zusatz() {
  const p = da(),
    L = p ? R.zusaetze(S, p) : [];
  if (!p || !(L.length || Ev.moeglich(p).length || Ev.arme(S.n, p).length)) return sage("Hier geht das nicht.", "nein");
  lauf++;
  liste = L;
  sichtbar = 0;
  $("#kopf .zeile")?.remove();
  $("#liste").replaceChildren();
  $("#liste").scrollTop = $("#liste").scrollLeft = 0;
  $("#zahl").textContent = "";
  mehr();
  geschehen(p);
  sage(Ev.arme(S.n, p).length ? "Woher müssen alle anhalten? Tippe den Pfeil an." : "Was kommt auf dieses Stück?");
}
// Unfall, Steinschlag, Stopptafel … auf dem gewählten Stück
function geschehen(p) {
  const z = el("div", "zeile namen");
  const tu = (f, text, art = "gut") => {
      if (da() !== p) return;
      merke();
      f();
      gelaende();
      sichere();
      male();
      sage(text(), art);
    },
    satz = () => {
      if (!p.ev) return "Hier ist wieder freie Fahrt.";
      const E = Ev.EREIGNIS[p.ev.art];
      return E.braucht
        ? `${E.satz}, wenn sie direkt daneben hält.`
        : p.ev.bis
          ? (p.ev.art === "nebel"
              ? "Im Nebel fahren alle höchstens 2 Felder pro Minute"
              : E.nur
                ? "Hier kommen Fracht- und Containerschiffe nicht durch"
                : E.z === "L"
                  ? "Hier fliegt niemand durch"
                  : "Hier ist gesperrt") + `, von ${uhr(p.ev.von || 0)} bis ${uhr(p.ev.bis)}.`
          : `Alle ${p.ev.alle} Minuten ist hier ${E.dauer} Minuten zu.`;
    },
    // Minus, Text und Plus bleiben beisammen
    paar = (...k) => {
      const d = el("span", "minusplus");
      d.append(...k);
      return d;
    },
    zahl = (feld, d, tief, hoch) => {
      const b = kn(d < 0 ? "−" : "+", () => tu(() => (p.ev[feld] += d), satz));
      b.setAttribute("aria-label", d < 0 ? "weniger" : "mehr");
      b.disabled = d < 0 ? p.ev[feld] <= tief : p.ev[feld] >= hoch;
      return b;
    },
    male = () => {
      const o = Ev.moeglich(p).map(a => {
        const b = kn(Ev.EREIGNIS[a].n, () => tu(() => (p.ev?.art === a ? delete p.ev : (p.ev = Ev.neu(a))), satz));
        b.setAttribute("aria-pressed", p.ev?.art === a);
        return b;
      });
      if (p.ev?.alle)
        o.push(zahl("alle", -1, Ev.EREIGNIS[p.ev.art].dauer + 2, 0), el("span", "", `alle ${p.ev.alle} Min.`), zahl("alle", 1, 0, 30));
      if (p.ev?.bis) {
        p.ev.von ||= 0;
        o.push(paar(zahl("von", -1, 0, 0), el("span", "", "ab " + uhr(p.ev.von)), zahl("von", 1, 0, p.ev.bis - 1)));
      }
      if (p.ev?.bis) o.push(paar(zahl("bis", -1, p.ev.von + 1, 0), el("span", "", "bis " + uhr(p.ev.bis)), zahl("bis", 1, 0, 90)));
      for (const a of Ev.arme(S.n, p)) {
        const an = p.stop?.includes(a),
          b = kn("", () =>
            tu(
              () => (p.stop = an ? p.stop.filter(x => x !== a) : [...(p.stop || []), a]),
              () => (p.stop ? "Wer von dort kommt, hält eine Minute an der Linie." : "Ohne Tafel gilt Rechtsvortritt.")
            )
          ),
          i = el("i", "", "→");
        i.style.transform = `rotate(${(a * 360) / S.n + 180}deg)`;
        b.append("Stopp ", i);
        b.className = "ab";
        b.setAttribute("aria-pressed", !!an);
        b.setAttribute("aria-label", "Stopptafel, Richtung " + (a + 1));
        o.push(b);
      }
      z.replaceChildren(...o);
    };
  male();
  $("#kopf").append(z);
}
const uhr = t => Math.floor((450 + t) / 60) + ":" + String((450 + t) % 60).padStart(2, "0");
// Zu einem gelegten Teil: alle Drehungen, die an seinem Platz passen
function gruppe(p) {
  const r = R.drehungen(S, p.q, p.r, p.t);
  return { rots: r.includes(p.rot) ? r : [p.rot, ...r] };
}
// Strecke: gewünschte Wegart, wenn sie zu einem anderen Netz gehört als diese Strecke
function anderesNetz() {
  const w = WELTEN.find(x => x.id === wunsch.welt),
    art =
      [...wunsch.arten].find(istNetz) ||
      SONDER[wunsch.x]?.std[0] ||
      (w && w.netze.length ? NETZE[w.netze[0] === "P" ? "L" : w.netze[0]].std[0] : "");
  return art && R.luft(netz(art)) !== R.luft(R.streckenNetz(S)) ? art : "";
}
function suche() {
  const L = $("#liste");
  lauf++;
  $("#kopf .zeile")?.remove();
  L.replaceChildren();
  L.scrollTop = L.scrollLeft = 0;
  liste = [];
  sichtbar = 0;
  knoepfe();
  if (!feld) {
    $("#zahl").textContent = "";
    return sage(`Tippe auf ein gelbes Feld oder auf ${eine()}.`);
  }
  const v = R.vorschlaege(S, feld[0], feld[1], wunsch);
  liste = v.liste;
  $("#zahl").textContent = liste.length ? `${liste.length} ${liste.length === 1 ? "passt" : "passen"} hier` : "";
  if (!liste.length) {
    const b = document.createElement("button"),
      p = document.createElement("p"),
      art = reihe() && anderesNetz();
    b.textContent = art ? "Neue Strecke: " + ARTEN[art].n : "Wünsche löschen";
    b.onclick = art ? () => neue("strecke", art) : leereWuensche;
    p.textContent = art ? "Auf dieser Strecke geht nur eine Art Weg von links nach rechts." : "Mit diesen Wünschen passt hier nichts.";
    L.append(p, b);
    return sage("Hier passt dein Wunsch nicht.", "nein");
  }
  sage(
    v.weich
      ? "Passt, aber Wald, Dorf oder Wiese wechseln am Rand."
      : da()
        ? `Tausche ${dieses()} aus oder drehe ${reihe() ? "ihn" : "sie"}.`
        : `Was soll hier hin?`
  );
  mehr();
}
function mehr() {
  const L = $("#liste"),
    bis = Math.min(liste.length, sichtbar + 24),
    nr = lauf;
  L.querySelector(".mehr")?.remove();
  const stueck = () => {
    if (nr !== lauf) return;
    for (let i = 0; i < 6 && sichtbar < bis; i++, sichtbar++) {
      const g = liste[sichtbar],
        b = document.createElement("button"),
        c = teilBild(g.t, 200);
      c.style.transform = `rotate(${(g.rots[0] * 360) / S.n}deg)`;
      b.className = "teil";
      b.append(c);
      if (g.n || g.t.a) {
        const s = document.createElement("small");
        s.textContent = g.n || g.t.a.name;
        b.append(s);
      }
      b.setAttribute("aria-label", [SONDER[g.t.x]?.n, ...[...new Set(g.t.e)].map(k => ARTEN[k].n)].filter(Boolean).join(", "));
      b.onclick = () => lege(g);
      g.b = b;
      L.append(b);
    }
    markiere();
    if (sichtbar < bis) return requestAnimationFrame(stueck);
    if (sichtbar < liste.length) {
      const m = document.createElement("button");
      m.className = "mehr";
      m.textContent = "Mehr zeigen";
      m.onclick = mehr;
      L.append(m);
    }
  };
  stueck();
}
const gleich = (g, p) =>
  g.t.e.join("") === p.t.e.join("") && (g.t.x || "") === (p.t.x || "") && (g.t.a?.name || "") === (p.t.a?.name || "");
function markiere() {
  const p = da();
  for (const g of liste) if (g.b) g.b.setAttribute("aria-pressed", !!p && gleich(g, p));
}
function lege(g) {
  const p = da();
  if (p && gleich(g, p)) return drehe();
  merke();
  const k = R.key(...feld);
  W.nimm(k);
  luecke = null;
  R.setze(S, feld[0], feld[1], g.t, g.rots[0]);
  W.setze(S.n, S.teile[k], true);
  gelaende();
  sichere();
  markiere();
  knoepfe();
  sage(gruppe(S.teile[k]).rots.length > 1 ? "Gelegt. Nochmals antippen dreht." : "Gelegt.", "gut");
}
function drehe() {
  const p = da();
  if (!p) return;
  const { rots } = gruppe(p);
  if (rots.length < 2) return sage("Hier passt nur diese Richtung.");
  merke();
  p.rot = rots[(rots.indexOf(p.rot) + 1) % rots.length];
  const g = liste.find(x => gleich(x, p));
  if (g?.b) g.b.firstChild.style.transform = `rotate(${(p.rot * 360) / S.n}deg)`;
  const k = R.key(p.q, p.r);
  W.nimm(k);
  W.setze(S.n, p);
  gelaende();
  sichere();
}
// Radieren: jedes angetippte Stück ist gleich weg, bis der Knopf wieder aus ist
function radieren(an) {
  radiert = an;
  $("#radieren").setAttribute("aria-pressed", an);
  if (!an) return suche();
  lueckeZu();
  feld = null;
  W.waehle(S.n);
  suche();
  sage("Radieren: Tippe an, was weg soll. ↶ holt es zurück.");
}
function radiere(q, r) {
  if (reihe()) r = 0;
  if (!S.teile[R.key(q, r)]) return;
  const fremd = mit?.fremd(S, q, r);
  if (fremd) return sage(fremd, "nein");
  if (Object.keys(S.teile).length < 2) return sage("Ein Stück muss bleiben.", "nein");
  feld = [q, r];
  nimmWeg();
  feld = null;
  W.waehle(S.n);
  suche();
  sage("Weg. Tippe das nächste an, ↶ holt es zurück.");
}
function nimmWeg() {
  if (!da() || Object.keys(S.teile).length < 2) return;
  merke();
  const k = R.key(...feld),
    q = feld[0];
  delete S.teile[k];
  W.nimm(k);
  if (reihe() && R.schliesse(S, q)) {
    neuZeichnen();
    feld = null;
  } else if (!R.nachbarn(S, ...feld).some(Boolean)) feld = null;
  W.waehle(S.n, ...(feld || []));
  gelaende();
  sichere();
  suche();
  if (reihe() && feld) sage("Links und rechts passen nicht zusammen. Was soll dazwischen?");
}
function neuZeichnen() {
  W.leeren();
  for (const p of Object.values(S.teile)) W.setze(S.n, p);
}
// Strecke: vor oder nach dem gewählten Abschnitt einen neuen anfügen oder dazwischen eine Lücke öffnen
function einfuegen(vor) {
  if (!da()) return;
  const q = vor ? feld[0] : feld[0] + 1;
  if (!S.teile[R.key(q - 1, 0)]) hinzu(q - 1);
  else if (!S.teile[R.key(q, 0)]) hinzu(q);
  else {
    merke();
    R.verschiebe(S, q, 1);
    luecke = q;
    neuZeichnen();
    gelaende();
    hinzu(q);
    return sage("Was soll dazwischen kommen?");
  }
  sage("Was kommt als Nächstes?");
}
// Bleibt die Lücke leer, rückt die Strecke wieder zusammen
function lueckeZu() {
  if (luecke === null) return false;
  const q = luecke;
  luecke = null;
  if (!R.schliesse(S, q)) return false;
  zurueck.pop();
  neuZeichnen();
  feld = null;
  gelaende();
  sichere();
  return true;
}
function waehle(q, r) {
  if (reihe()) r = 0;
  if (luecke !== null && luecke !== q) {
    const alt = luecke;
    if (lueckeZu() && q > alt) q--;
  }
  hinzu(q, r);
}
function hinzu(q, r = 0) {
  const fremd = mit?.fremd(S, q, r);
  if (fremd) {
    feld = null;
    W.waehle(S.n);
    suche();
    return sage(fremd, "nein");
  }
  if (!S.teile[R.key(q, r)] && !R.nachbarn(S, q, r).some(Boolean)) {
    feld = null;
    W.waehle(S.n);
    return suche();
  }
  feld = [q, r];
  W.waehle(S.n, q, r);
  suche();
  const [x, z] = R.mitte(S.n, q, r),
    [a, b] = W.schirm(x, 0, z);
  if (a < 60 || b < 60 || a > W.w - 60 || b > W.h - 60) {
    const x0 = W.x,
      z0 = W.z;
    W.bewege(350, s => {
      W.x = x0 + (x - x0) * 0.6 * s;
      W.z = z0 + (z - z0) * 0.6 * s;
    });
  }
}
function zurueckholen() {
  if (!zurueck.length) return;
  const alt = S;
  S = JSON.parse(zurueck.pop());
  luecke = null;
  for (const k in alt.teile) if (JSON.stringify(alt.teile[k]) !== JSON.stringify(S.teile[k])) W.nimm(k);
  for (const p of Object.values(S.teile)) W.setze(S.n, p);
  if (feld && !da() && !R.nachbarn(S, ...feld).some(Boolean)) feld = null;
  W.waehle(S.n, ...(feld || []));
  gelaende();
  sichere();
  suche();
}
const leer = () => !wunsch.arten.size && !wunsch.ort && !wunsch.x && !wunsch.form && !wunsch.welt;
// Wunschmenü: oben die Welten, darunter ihre Arten, dann Formen und Sonderteile
function wuensche() {
  const w = WELTEN.find(x => x.id === reiter),
    knopf = (text, an, tun, farbe) => {
      const b = document.createElement("button");
      b.setAttribute("aria-pressed", an);
      if (farbe) {
        const i = document.createElement("i");
        i.style.background = farbe;
        b.append(i);
      }
      b.append(text);
      b.onclick = () => {
        tun();
        wuensche();
      };
      return b;
    };
  for (const b of $$("[data-welt]")) {
    const v = WELTEN.find(x => x.id === b.dataset.welt);
    b.setAttribute("aria-pressed", v === w);
    b.classList.toggle("an", wunsch.welt === v.id || [...v.arten].some(k => wunsch.arten.has(k)) || SONDER[wunsch.x]?.welt === v.id);
  }
  $("#ort").setAttribute("aria-pressed", wunsch.ort);
  const halte = (el, neu) => {
    const x = el.dataset.w === reiter ? el.scrollLeft : 0;
    el.dataset.w = reiter;
    el.replaceChildren(...neu);
    el.scrollLeft = x;
  };
  halte(
    $("#arten"),
    [...w.arten].map(k =>
      knopf(
        ARTEN[k].n,
        wunsch.arten.has(k),
        () => {
          if (!wunsch.arten.delete(k)) {
            if (istNetz(k))
              for (const z of [...wunsch.arten])
                if (istNetz(z) && netz(z) === netz(k) && !(wechsel && w.netze.length)) wunsch.arten.delete(z);
            wunsch.arten.add(k);
          }
          if (!w.netze.length) return;
          wunsch.welt = w.id;
        },
        ARTEN[k].b
      )
    )
  );
  const formen =
    w.netze.length && !reihe()
      ? Object.keys(FORMEN).map(f => {
          const b = knopf(FORMNAME[w.id]?.[f] || FORMEN[f], wunsch.welt === w.id && wunsch.form === f, () => {
            const an = wunsch.welt === w.id && wunsch.form === f;
            wunsch.welt = w.id;
            wunsch.form = an ? "" : f;
            wunsch.x = "";
          });
          b.className = "f";
          return b;
        })
      : [];
  const sonder = Object.entries(SONDER)
    .filter(([id, x]) => x.welt === w.id && (!reihe() || R.aufStrecke(id)))
    .map(([id, x]) =>
      knopf(x.n, wunsch.x === id, () => {
        const an = wunsch.x === id;
        wunsch.welt = w.id;
        wunsch.x = an ? "" : id;
        wunsch.form = "";
      })
    );
  if (w.netze.length && !reihe()) {
    const b = knopf("zwei Arten", wechsel, () => {
      wechsel = !wechsel;
    });
    b.className = "f";
    b.title = "Zwei Arten auf einem Stück, zum Beispiel Hauptstrasse und Gasse";
    formen.push(b);
  }
  if (w.id === "fuss") {
    $("#arten").append(...sonder);
    halte($("#form"), formen);
  } else halte($("#form"), [...formen, ...sonder]);
  $("#leeren").hidden = leer();
  suche();
}
let wechsel = false;
function leereWuensche() {
  wunsch.arten.clear();
  wunsch.welt = wunsch.form = wunsch.x = "";
  wunsch.ort = false;
  wechsel = false;
  wuensche();
}
function welt(id) {
  // Antippen heisst: irgendetwas aus dieser Welt. Nochmals antippen nimmt den Wunsch zurück.
  const v = WELTEN.find(x => x.id === id),
    eigen = [...v.arten].some(k => wunsch.arten.has(k)) || SONDER[wunsch.x]?.welt === id;
  if (reiter === id && wunsch.welt === id && !eigen && !wunsch.form) wunsch.welt = "";
  else if (SONDER[wunsch.x] && SONDER[wunsch.x].welt !== id) {
    reiter = id;
    return wuensche();
  } else {
    if (wunsch.welt !== id) wunsch.form = "";
    wunsch.welt = v.netze.length ? id : "";
  }
  reiter = id;
  wuensche();
}
// Namen von Orten
let schildEl = new Map();
// Beim Fahren schreibt fahrspiel.js selber an, was gerade geschieht
const inschrift = p => [...R.orte(p), ...(p?.ev && modus === "bauen" ? [Ev.EREIGNIS[p.ev.art].n] : [])].join("\n");
function schilder() {
  for (const [k, e] of schildEl)
    if (inschrift(S.teile[k]) !== e.textContent) {
      e.remove();
      schildEl.delete(k);
    }
  for (const [k, p] of Object.entries(S.teile))
    if (inschrift(p) && !schildEl.has(k)) {
      const e = document.createElement("div");
      e.className = "schild";
      e.textContent = inschrift(p);
      $("#schilder").append(e);
      schildEl.set(k, e);
    }
  schieb();
}
function schieb() {
  if (!S) return;
  fahrt && fahrt.schieb();
  $("#schilder").classList.toggle("klein", 150 / ((W.d * 2 * Math.tan((14 * Math.PI) / 180)) / W.h) < 46);
  for (const [k, e] of schildEl) {
    const p = S.teile[k];
    if (!p) continue;
    const [x, z] = R.mitte(S.n, p.q, p.r),
      [a, b] = p.ev && !R.orte(p).length ? W.schirm(x, 0, z + 48) : W.schirm(x, 50, z);
    e.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,-50%)`;
  }
}
const mass = () => {
  const b = $("#karte").getBoundingClientRect();
  if (b.width && b.height && (b.width !== W.w || b.height !== W.h)) W.groesse(b.width, b.height);
};
function einpassen(schnell) {
  mass();
  const p = Object.values(S.teile).map(t => R.mitte(S.n, t.q, t.r)),
    xs = p.map(q => q[0]),
    zs = p.map(q => q[1]);
  const r = modus !== "bauen" ? 100 : 245,
    hoch = reihe() ? 90 : r,
    a = Math.min(...xs) - r,
    b = Math.max(...xs) + r,
    c = Math.min(...zs) - hoch,
    d = Math.max(...zs) + hoch,
    h = 2 * Math.tan((14 * Math.PI) / 180);
  const ziel = Math.max(900, ((d - c) * Math.cos(W.drei ? W.schraeg * 0.8 : 0)) / h, (b - a) / h / (W.w / W.h)) * 1.02;
  const von = [W.x, W.z, W.d, W.yaw],
    z = [(a + b) / 2, (c + d) / 2, ziel, 0],
    f = s => {
      [W.x, W.z, W.d, W.yaw] = von.map((v, i) => v + (z[i] - v) * s);
    };
  if (schnell) {
    f(1);
    W.neu();
  } else W.bewege(450, f);
}
function zeigeWelt() {
  feld = luecke = null;
  for (const e of schildEl.values()) e.remove();
  schildEl = new Map();
  neuZeichnen();
  $("#titel").textContent = name + (mit?.host === false ? "" : " ▾");
  $("#davor").hidden = $("#danach").hidden = !reihe();
  $("#tun").classList.toggle("vier", reihe());
  if (reihe()) {
    wunsch.form = "";
    if (wunsch.x && !R.aufStrecke(wunsch.x)) wunsch.x = "";
  }
  gelaende();
  sichere();
  wuensche();
}
// ---------- Gemeinsam bauen: ein anderes Gerät hat etwas geändert
// Zurück (↶) nimmt nur die eigenen Schritte weg: Die Änderungen der anderen kommen auch in die gemerkten Fassungen
function fremdes(P) {
  if (!P) return;
  zurueck = zurueck.slice(-40).map(t => {
    const T = JSON.parse(t);
    einsetzen(T, P);
    return JSON.stringify(T);
  });
}
function zeigeFremdes(P) {
  fremdes(P);
  A.sichere(id, S, name);
  if (fahrt.laeuft()) return; // wird nach der Fahrt gezeichnet
  if (P?.ganz) neuZeichnen();
  else
    for (const k in P?.teile || {}) {
      W.nimm(k);
      if (S.teile[k]) W.setze(S.n, S.teile[k]);
    }
  if (modus !== "bauen") {
    gelaende();
    return fahrt.frisch();
  }
  const nah =
    feld &&
    (P?.ganz || [feld, ...R.DIRS[S.n].map(([a, b]) => [feld[0] + a, feld[1] + b])].some(([q, r]) => R.key(q, r) in (P?.teile || {})));
  if (feld && !da() && !R.nachbarn(S, ...feld).some(Boolean)) feld = null;
  W.waehle(S.n, ...(feld || []));
  gelaende();
  if (nah) suche();
}
// Stand der Spielleitung. Dieselbe Landschaft wird an Ort und Stelle geändert, damit niemand den Faden verliert
function uebernimm(o) {
  if (o.id !== id) return oeffne(o.id, o.S, o.name);
  if (o.name !== name) {
    name = o.name;
    $("#titel").textContent = name + (mit?.host === false ? "" : " ▾");
  }
  const P = unterschied(S, o.S);
  if (!P) return gelaendeTeile();
  for (const f in S) if (!(f in o.S)) delete S[f];
  Object.assign(S, o.S);
  zeigeFremdes(P);
}
const gelaendeTeile = () => S && mit && modus === "bauen" && gelaende();
function verbinde(root) {
  mit = gemeinsam(root, {
    knopf: $("#mit"),
    sage,
    lesen: () => ({ id, name, S }),
    setzen: uebernimm,
    eingesetzt: zeigeFremdes,
    geteilt: () => mit && gelaendeTeile(),
    beschaeftigt: () =>
      luecke !== null || !$("#ordner").hidden || fahrt.rechnet() || $("#app").getRootNode().activeElement?.tagName === "INPUT"
  });
  if (!mit.host) {
    $("#titel").disabled = true;
    sage("Gib deinen Namen ein, dann kommt die Karte der Spielleitung.");
  }
}
function oeffne(neu, S1, n1) {
  // ohne S1: gespeicherte Landschaft
  const T = S1 || A.lade(neu);
  if (!T) return sage("Diese Landschaft lässt sich nicht öffnen.", "nein");
  if (S) {
    lueckeZu();
    sichere();
  }
  if (modus === "spielen") setzeModus("gestalten");
  if (modus !== "bauen") fahrt.schliesse();
  fahrt.vergiss();
  blick = null;
  if (radiert) radieren(false);
  W.anim.clear();
  S = T;
  id = neu;
  name = n1 || A.liste().find(x => x.id === neu)?.name || A.neuerName("Landschaft");
  zurueck = [];
  zeigeWelt();
  if (modus !== "bauen") fahrt.oeffne();
  einpassen(true);
}
function neue(form, art) {
  if (modus !== "bauen") setzeModus("bauen");
  oeffne(A.neueId(), R.neu(form, art), A.neuerName("Landschaft"));
}
function beispiel(form = R.formVon(S)) {
  oeffne(A.neueId(), JSON.parse(JSON.stringify(BEISPIEL[form])), A.neuerName("Beispiel " + FORMNAMEN[form]));
  sage("Das Beispiel ist geladen. Du darfst es umbauen.");
}
// Zufallskarte: würfeln, dann gleich spielen. Die offene Landschaft bleibt, bis die neue da ist. weg: danach löschen (leerer Platzhalter)
let wuerfelt = false;
function zufallskarte(form, welt, { hin = false, weg = "" } = {}) {
  if (wuerfelt) return;
  wuerfelt = true;
  const V = Zu.wuerfle(form, welt, Math.random, 5000, hin),
    sperre = an => ($("#mitte").inert = $("#modus").inert = $("#titel").inert = $("#oben").inert = an);
  sperre(true);
  sage("Ich würfle und prüfe, ob es aufgeht …");
  const weiter = () => {
    if (!$("#app").isConnected) return; // unterdessen zurück ins Spiel
    const t = performance.now();
    let q;
    do q = V.next();
    while (!q.done && performance.now() - t < 40);
    if (!q.done) return void setTimeout(weiter);
    wuerfelt = false;
    sperre(false);
    if (!q.value) return sage("Diesmal hat der Würfel keine gute Karte gefunden. Nochmals würfeln?", "nein");
    oeffne(A.neueId(), q.value.S, A.neuerName("Zufall " + (hin ? "Hinüber" : Zu.WELT[welt].n)));
    if (weg) A.loesche(weg);
    setzeModus("spielen");
    sage(`Gewürfelt und geprüft: In ${q.value.t} Minuten sind alle am Ziel.`, "gut");
  };
  setTimeout(weiter, 30);
}
function setzeModus(m) {
  if (m === modus || fahrt.bewegt()) return;
  lueckeZu();
  if (radiert) radieren(false);
  const vorher = modus,
    f = m !== "bauen",
    lief = fahrt.laeuft();
  if (vorher !== "bauen") fahrt.schliesse();
  modus = m;
  const druecke = () => $$("[data-modus]").forEach(b => b.setAttribute("aria-pressed", b.dataset.modus === modus));
  druecke();
  if (lief && mit) neuZeichnen(); // andere haben unterdessen gebaut
  $("#bau").hidden = $("#rueck").hidden = $("#radieren").hidden = f;
  $("#fahr").hidden = !f;
  feld = null;
  W.waehle(S.n);
  if (f) {
    if (vorher === "bauen" || lief) gelaende();
    const weiter = fahrt.wartet();
    if (!fahrt.oeffne(m === "spielen") && m === "spielen") {
      modus = "gestalten";
      druecke();
      sage("Zuerst braucht es jemanden, der fährt oder geht: Tippe an, wo gestartet wird.", "nein");
    }
    if (vorher === "bauen") weiter && blick ? Object.assign(W, blick) && W.neu() : einpassen();
    blick = null;
  } else {
    gelaende();
    suche();
    if (lief && fahrt.wartet()) {
      // Beim Umbauen braucht es mehr Übersicht. Danach geht es mit dem gleichen Blick weiter
      blick = { x: W.x, z: W.z, d: W.d };
      W.d = Math.max(W.d, (150 * W.h) / (2 * Math.tan((14 * Math.PI) / 180) * Math.min(90, W.w / 4)));
      W.neu();
    }
    if (fahrt.wartet()) sage(`Das Spiel wartet um ${fahrt.wartet()}. Baue um, dann oben auf «Spielen».`);
  }
}

// ---------- Meine Landschaften: öffnen, umbenennen, löschen, neue anlegen
export function vorschau(c, T) {
  // kleines Bild der ganzen Landschaft
  const x = c.getContext("2d"),
    P = Object.values(T.teile).map(p => [p, ...R.mitte(T.n, p.q, p.r)]),
    X = P.map(p => p[1]),
    Y = P.map(p => p[2]),
    a = Math.min(...X) - 90,
    b = Math.min(...Y) - 90,
    m = Math.min(c.width / (Math.max(...X) + 90 - a), c.height / (Math.max(...Y) + 90 - b));
  x.translate((c.width - m * (Math.max(...X) + 90 - a)) / 2 - a * m, (c.height - m * (Math.max(...Y) + 90 - b)) / 2 - b * m);
  x.scale(m, m);
  for (const [p, u, v] of P) {
    x.save();
    x.translate(u, v);
    x.rotate((p.rot * 2 * Math.PI) / T.n);
    x.beginPath();
    ecken(T.n, 76).forEach(q => x.lineTo(...q));
    x.closePath();
    x.clip();
    x.drawImage(teilBild(p.t, 64), -90, -90, 180, 180);
    x.restore();
  }
}
const el = (t, k, x) => {
    const e = document.createElement(t);
    if (k) e.className = k;
    if (x !== undefined) e.textContent = x;
    return e;
  },
  kn = (x, tun, k) => {
    const b = el("button", k, x);
    b.onclick = tun;
    return b;
  };
// Alte Karte öffnen und sagen, was dabei weggefallen ist
function nimmAlte(x) {
  const o = Alt.uebernimm(x);
  if (!o.id) return (ordner(false), sage(`«${x.name}» geht nicht: ${o.fehlt[0]}.`, "nein"));
  ordner(false);
  oeffne(o.id);
  if (!o.fehlt.length) return sage(`«${name}» ist da. Du darfst alles ändern.`, "gut");
  const O = $("#ordner"),
    u = el("ul", "fehlt"),
    zu = kn("Weiter", () => ordner(false), "haupt");
  O.replaceChildren(el("h2", "", `«${name}» ist im neuen Baukasten`), el("p", "", "Das ist anders als vorher:"), u, zu);
  for (const f of o.fehlt) u.append(el("li", "", f + "."));
  O.hidden = false;
  $("#mitte").inert = $("#oben").inert = $("header").inert = true;
  zu.focus();
}
function alteZeile(x, klein, tun) {
  const k = el("div", "karte"),
    auf = kn(x.name, tun, "auf");
  auf.append(el("small", "", klein));
  k.append(auf);
  return k;
}
// ---------- Online teilen. holen: Zugang zur Sammlung vom Spiel (sammlung.js), in der Handy-Datei gibt es das nicht
let holen = null;
const warum = e =>
  e?.status === 409
    ? "Diese Karte wurde in der Verwaltung weggenommen."
    : e?.status === 400
      ? "Die Sammlung nimmt diese Karte nicht an."
      : "Das hat nicht geklappt. Ist das Internet da?";
const textVon = (T, n) => Tl.alsText(T, n, B.zu(T));
// Knopf auf einer eigenen Karte: hochladen, neuen Stand hochladen, zurückziehen
function teilKnopf(k, x, T) {
  const nr = Tl.nummer(x.id),
    neuer = nr && Tl.online(nr).text !== Tl.zahl(textVon(T, x.name)),
    b = kn(!nr ? "Teilen" : neuer ? "Geteilt, geändert" : "Geteilt ✓", () => teilen(k, x, T), "k");
  return b;
}
function teilen(k, x, T) {
  const nr = Tl.nummer(x.id),
    f = el("div", "auf hochladen"),
    e = el("input"),
    s = el("p", "", "");
  s.setAttribute("role", "status");
  e.value = holen.autor.get();
  e.maxLength = 40;
  e.placeholder = "Von wem? (freiwillig)";
  e.setAttribute("aria-label", "Von wem ist die Karte? Freiwillig");
  const tue = async (wort, was) => {
    k.querySelectorAll("button,input").forEach(z => (z.disabled = true));
    s.textContent = wort;
    try {
      await was();
      if (k.isConnected) ordner();
    } catch (er) {
      k.querySelectorAll("button,input").forEach(z => (z.disabled = false));
      s.textContent = warum(er);
    }
  };
  const hoch = kn(
    nr ? "Neu hochladen" : "Hochladen",
    () =>
      tue("Wird hochgeladen …", async () => {
        const text = textVon(T, x.name);
        holen.autor.set(e.value.trim());
        const n = await holen.stelle({ id: nr, art: Tl.ART, name: x.name, text });
        Tl.merke(n, { id: x.id, eigen: 1, text: Tl.zahl(text) });
      }),
    "k haupt"
  );
  f.append(
    el("b", "", `«${x.name}» teilen`),
    el("small", "", "Alle, die das Spiel haben, sehen die Karte mit Namen und Zeichnungen und können eine Kopie davon öffnen."),
    e,
    s
  );
  k.replaceChildren(f, hoch);
  if (nr) k.append(kn("Nicht mehr teilen", () => tue("Wird weggenommen …", () => zurueckziehen(nr)), "k"));
  k.append(kn("Abbrechen", () => ordner(), "k"));
  hoch.focus();
}
async function zurueckziehen(nr) {
  await holen.weg(nr);
  Tl.vergiss(nr);
}
// Geteilte Landschaft öffnen: eigene die hier liegende, fremde als Kopie
async function nimmGeteilte(x) {
  const m = Tl.online(x.id);
  if (m && A.lade(m.id) && (m.eigen || m.zeit === x.geaendert)) return (ordner(false), m.id !== id && oeffne(m.id));
  const t = await holen.hole(x.id);
  if ($("#ordner").hidden) return; // inzwischen geschlossen
  const o = Tl.ausText(t);
  if (!o) throw Object.assign(new Error("ungültig"), { ungueltig: true });
  B.nimm(o.bilder);
  const neu = A.neueId(),
    n = A.neuerName(x.name.slice(0, 40));
  A.sichere(neu, o.S, n);
  if (!m?.eigen) Tl.merke(x.id, { id: neu, zeit: x.geaendert });
  ordner(false);
  oeffne(neu);
  sage(`«${n}» ist als Kopie bei dir. Du darfst alles ändern.`, "gut");
}
async function geteilte(platz) {
  const w = el("p", "", "Geteilte Karten werden gesucht …");
  w.setAttribute("role", "status");
  platz.replaceChildren(w);
  try {
    const L = await holen.liste();
    if (!platz.isConnected) return;
    w.textContent = L.length ? "Online geteilt" : "Online sind noch keine Karten geteilt";
    for (const x of L) {
      const m = Tl.online(x.id),
        k = alteZeile(
          x,
          [
            x.art === Tl.ART ? "" : "alter Baukasten, " + (Alt.WORT[x.art] || x.art),
            m?.eigen ? "von dir" : x.autor,
            new Date(x.geaendert).toLocaleDateString("de-CH")
          ]
            .filter(Boolean)
            .join(", "),
          async () => {
            w.textContent = `«${x.name}» wird geholt …`;
            try {
              if (x.art === Tl.ART) return await nimmGeteilte(x);
              const t = await holen.hole(x.id);
              if (platz.isConnected) nimmAlte(Alt.alsAlt(x.art, t));
            } catch (e) {
              w.textContent = e.ungueltig ? `«${x.name}» ist beschädigt und lässt sich nicht öffnen.` : warum(e);
              w.scrollIntoView({ block: "nearest" });
            }
          }
        );
      // zweimal tippen: zuerst nachfragen
      const zweimal = (wort, frage, fertig, was) => {
        const b = kn(
          wort,
          async () => {
            if (b.textContent !== frage) return void (b.textContent = frage);
            b.disabled = true;
            try {
              await was();
              fertig(b);
            } catch (e) {
              b.disabled = false;
              b.textContent = wort;
              w.textContent = warum(e);
            }
          },
          "k"
        );
        k.append(b);
      };
      if (m?.eigen)
        zweimal(
          "Nicht mehr teilen",
          "Wirklich wegnehmen?",
          () => k.remove(),
          () => zurueckziehen(x.id)
        );
      else
        zweimal(
          "⚑ Melden",
          "Nicht in Ordnung?",
          b => (b.textContent = "gemeldet ✓"),
          () => holen.melden(x.id)
        );
      platz.append(k);
    }
  } catch {
    w.textContent = "Keine Verbindung zu den geteilten Karten";
  }
}
function ordner(auf = true) {
  const O = $("#ordner");
  O.hidden = !auf;
  $("#mitte").inert = $("#oben").inert = $("header").inert = auf;
  O.replaceChildren();
  if (!auf) return $("#titel").focus();
  if (S) {
    lueckeZu();
    sichere();
  }
  const zu = () => ordner(false),
    kopf = el("div", "kopf"),
    z = kn("Schliessen", zu, "k");
  kopf.append(el("h2", "", "Meine Landschaften"), z);
  O.append(kopf);
  const neu = el("div", "neu");
  for (const f in FORMNAMEN)
    neu.append(
      kn("＋ " + FORMNAMEN[f], () => {
        zu();
        neue(f);
      })
    );
  O.append(el("p", "", "Neu beginnen"), neu);
  // Zufallskarte: zuerst die Form, dann die Welt antippen
  let form = R.formVon(S);
  const wf = el("div", "neu bsp"),
    ww = el("div", "neu bsp"),
    male = () => {
      wf.replaceChildren(
        ...Object.keys(FORMNAMEN).map(f => {
          const b = kn(FORMNAMEN[f], () => {
            form = f;
            male();
            wf.querySelector("[aria-pressed=true]").focus();
          });
          b.setAttribute("aria-pressed", f === form);
          return b;
        })
      );
      ww.replaceChildren(
        ...Object.keys(Zu.WELT)
          .filter(w => Zu.moeglich(form, w))
          .map(w =>
            kn("⚄ " + Zu.WELT[w].n, () => {
              zu();
              zufallskarte(form, w);
            })
          )
      );
    };
  male();
  O.append(el("p", "", "Zufallskarte würfeln und spielen"), wf, ww);
  O.append(el("p", "", "Gespeichert auf diesem Gerät"));
  for (const x of A.liste()) {
    const k = el("div", "karte" + (x.id === id ? " jetzt" : "")),
      c = el("canvas"),
      T = A.lade(x.id);
    c.width = 184;
    c.height = 128;
    k.append(c);
    if (T) setTimeout(() => k.isConnected && vorschau(c, T));
    const auf = kn(
      x.name,
      () => {
        zu();
        if (x.id !== id) oeffne(x.id);
      },
      "auf"
    );
    auf.append(el("small", "", FORMNAMEN[T ? R.formVon(T) : x.n === 6 ? "waben" : "kachel"] + ", " + x.zahl + " Teile"));
    k.append(auf);
    k.append(
      kn(
        "Umbenennen",
        () => {
          const e = el("input");
          e.value = x.name;
          e.maxLength = 40;
          e.setAttribute("aria-label", "Name der Landschaft");
          const fertig = () => {
            const n = e.value.trim();
            if (n && T) {
              A.sichere(x.id, T, n);
              if (x.id === id) {
                name = n;
                $("#titel").textContent = n + " ▾";
              }
            }
            ordner();
          };
          e.onkeydown = v => {
            if (v.key !== "Enter") return;
            v.preventDefault();
            fertig();
          };
          k.replaceChildren(e, kn("Fertig", fertig, "k"));
          e.focus();
          e.select();
        },
        "k"
      )
    );
    if (holen && T && !x.id.startsWith("mit-")) k.append(teilKnopf(k, x, T));
    if (x.id !== id)
      k.append(
        kn(
          "Löschen",
          () =>
            k.replaceChildren(
              el("span", "auf", `«${x.name}» wirklich löschen?${Tl.nummer(x.id) ? " Online bleibt sie geteilt." : ""}`),
              kn(
                "Ja, löschen",
                () => {
                  A.loesche(x.id);
                  ordner();
                },
                "k"
              ),
              kn("Behalten", () => ordner(), "k")
            ),
          "k"
        )
      );
    O.append(k);
  }
  const alte = Alt.alte();
  if (alte.length) {
    O.append(el("p", "", "Aus dem alten Baukasten"));
    for (const x of alte) O.append(alteZeile(x, x.wort, () => nimmAlte(x)));
  }
  if (holen) {
    const platz = el("div", "geteilt");
    platz.append(kn("Geteilte Karten zeigen", () => geteilte(platz)));
    O.append(platz);
  }
  const bsp = el("div", "neu bsp");
  for (const f in FORMNAMEN)
    bsp.append(
      kn(FORMNAMEN[f], () => {
        zu();
        beispiel(f);
      })
    );
  O.append(el("p", "", "Beispiel ansehen"), bsp);
  z.focus();
}

// Finger und Maus
function bedienung() {
  const el = $("#c"),
    F = new Map();
  let alt = null,
    weg = 0,
    mehrere = false,
    taste = 0;
  const pos = e => {
    const b = el.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  const lage = () => {
    const p = [...F.values()];
    if (p.length < 2) return { m: p[0], a: 0, l: 0 };
    const [u, v] = p;
    return { m: [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], l: Math.hypot(u[0] - v[0], u[1] - v[1]), a: Math.atan2(v[1] - u[1], v[0] - u[0]) };
  };
  const grenze = () => {
    const p = Object.values(S.teile).map(t => R.mitte(S.n, t.q, t.r));
    const g = (v, i) => Math.max(Math.min(...p.map(q => q[i])) - 300, Math.min(Math.max(...p.map(q => q[i])) + 300, v));
    W.x = g(W.x, 0);
    W.z = g(W.z, 1);
    W.d = Math.max(500, Math.min(9000, W.d));
  };
  const zieh = (von, nach) => {
    const a = W.boden(...von),
      b = W.boden(...nach);
    if (a && b) {
      const l = Math.min(1, (W.d * 0.6) / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1));
      W.x += (a[0] - b[0]) * l;
      W.z += (a[1] - b[1]) * l;
    }
  };
  el.addEventListener("pointerdown", e => {
    el.setPointerCapture(e.pointerId);
    if (!F.size) {
      weg = 0;
      mehrere = false;
      taste = e.button;
    }
    F.set(e.pointerId, pos(e));
    if (F.size > 1) mehrere = true;
    alt = lage();
  });
  el.addEventListener("pointermove", e => {
    if (!F.has(e.pointerId)) return;
    const v = F.get(e.pointerId),
      n = pos(e);
    weg += Math.hypot(n[0] - v[0], n[1] - v[1]);
    F.set(e.pointerId, n);
    const L = lage();
    if (weg < 9 && !mehrere) return;
    if (taste === 2) {
      if (W.drei) W.yaw += (L.m[0] - alt.m[0]) * 0.006;
    } else {
      zieh(alt.m, L.m);
      if (alt.l && L.l) {
        W.d *= alt.l / L.l;
        if (W.drei) {
          const d = L.a - alt.a;
          W.yaw += Math.atan2(Math.sin(d), Math.cos(d));
        }
      }
    }
    grenze();
    alt = L;
    W.drei ? W.neu() : W.male();
  });
  const hoch = e => {
    const L = pos(e);
    if (!F.delete(e.pointerId)) return;
    if (F.size) {
      alt = lage();
      return;
    }
    if (e.type === "pointerup" && weg < 9 && !mehrere) {
      if (taste === 2 && modus === "bauen") return drehe();
      const b = W.boden(...L);
      if (b && modus !== "bauen") return fahrt.tippe(...R.feldBei(S.n, ...b), ...b);
      if (b && radiert) return radiere(...R.feldBei(S.n, ...b));
      if (b && !stelleZeichnung(...b)) waehle(...R.feldBei(S.n, ...b));
    }
  };
  el.addEventListener("pointerup", hoch);
  el.addEventListener("pointercancel", hoch);
  el.addEventListener("contextmenu", e => e.preventDefault());
  el.addEventListener(
    "wheel",
    e => {
      e.preventDefault();
      const p = pos(e),
        a = W.boden(...p);
      W.d *= Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004);
      grenze();
      W.male();
      const b = W.boden(...p);
      if (a && b) {
        W.x += a[0] - b[0];
        W.z += a[1] - b[1];
        grenze();
      }
      W.neu();
    },
    { passive: false }
  );
  // Mausrad blättert auf dem Handy-Streifen seitwärts
  $("#liste").addEventListener(
    "wheel",
    e => {
      const L = $("#liste");
      if (L.scrollHeight <= L.clientHeight + 2 && !e.shiftKey) {
        L.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    },
    { passive: false }
  );
  addEventListener("keydown", e => {
    const wo = e.composedPath()[0];
    if (!$("#ordner").hidden) {
      if (e.key === "Escape") ordner(false);
      return;
    }
    if (wo.tagName === "INPUT") return;
    if (e.ctrlKey || e.metaKey ? e.key.toLowerCase() !== "z" : false) return;
    const k = e.key.toLowerCase();
    if (modus !== "bauen") {
      if (e.ctrlKey || e.metaKey || (k === "enter" && wo.tagName === "BUTTON")) return;
      return fahrt.taste(e);
    }
    if (k === "r") drehe();
    else if (k === "delete") nimmWeg();
    else if (k === "z" || k === "backspace") zurueckholen();
  });
}
// o: { form: "strecke" | "kachel" | "waben", welt: Welt im Wunschmenü, heim: Funktion für den Knopf zurück }
export function start(root, o = {}) {
  const host = document.createElement("div");
  root.replaceChildren(host);
  const wurzel = host.attachShadow({ mode: "open" }),
    stil = document.createElement("style"),
    t = document.createElement("template");
  stil.textContent = CSS;
  t.innerHTML = HTML;
  wurzel.append(stil, t.content);
  setzeWurzel(wurzel);
  holen = o.online || null;
  const mitgenommen = !o.gemeinsam && mitgebracht(),
    wuerfle = !o.gemeinsam && (mitgenommen?.zufall || /^zufall/.test(o.art));
  if (o.heim) {
    $("#heim").hidden = false;
    $("#heim").onclick = () => {
      lueckeZu();
      if (S) sichere();
      o.heim(mitgenommen?.von);
    };
  }
  try {
    W = new Welt($("#c"), schieb);
  } catch {
    return sage("Dieses Gerät kann die Karte nicht zeichnen (WebGL fehlt).", "nein");
  }
  mass();
  new ResizeObserver(mass).observe($("#karte"));
  bedienung();
  $("#drehen").onclick = drehe;
  $("#weg").onclick = nimmWeg;
  $("#rueck").onclick = zurueckholen;
  $("#ganz").onclick = () => einpassen();
  $("#leeren").onclick = leereWuensche;
  $("#benenne").onclick = benennen;
  $("#zusatz").onclick = zusatz;
  $("#zeichnung").onclick = zeichnung;
  $("#titel").onclick = () => ordner();
  $("#davor").onclick = () => einfuegen(true);
  $("#danach").onclick = () => einfuegen(false);
  for (const b of $$("[data-sicht]"))
    b.onclick = () => {
      $$("[data-sicht]").forEach(x => x.setAttribute("aria-pressed", x === b));
      W.ansicht(b.dataset.sicht === "3");
    };
  new Ereignisse(W);
  new B.Bilder(W);
  fahrt = fahrspiel({
    W,
    S: () => S,
    sage,
    sichere,
    neuZeichnen: () => mit && (neuZeichnen(), gelaende()),
    beispiel: () => beispiel(),
    modus: setzeModus
  });
  for (const b of $$("[data-modus]")) b.onclick = () => setzeModus(b.dataset.modus);
  for (const b of $$("[data-welt]")) b.onclick = () => welt(b.dataset.welt);
  $("#radieren").onclick = () => radieren(!radiert);
  $("#ort").onclick = () => {
    wunsch.ort = !wunsch.ort;
    wuensche();
  };
  // Dort weiterbauen, wo zuletzt gebaut wurde, sonst neu beginnen
  const ART = { strasse: "q", fuss: "q", schiene: "g", wasser: "f", luft: "l" }[o.welt],
    L = A.liste().find(x => {
      const T = A.lade(x.id);
      return (
        T && (!o.form || R.formVon(T) === o.form) && (o.form !== "strecke" || !ART || R.streckenNetz(T).replace("P", "L") === netz(ART))
      );
    });
  if (o.gemeinsam && !/\/leitung\/?$/.test(location.pathname)) {
    // Mitbauende bekommen die Karte der Spielleitung. Bis dahin steht ein Platzhalter da, der nicht gespeichert wird
    mit = { bereit: () => false, host: false, fremd: () => "Warte auf die Karte der Spielleitung.", felder: () => [] };
    oeffne("", R.neu("waben", "q"), "Gemeinsam");
  } else if (L) oeffne(L.id);
  else neue(o.form || "waben", ART);
  if (WELTEN.some(w => w.id === o.welt)) welt(o.welt);
  // «✎ Bauen» in einem Level oder auf einer eigenen alten Karte: gleich diese öffnen. ‹ führt dorthin zurück
  if (mitgenommen?.von) $("#heim").setAttribute("aria-label", "Zurück zum Spiel");
  if (mitgenommen?.karte) nimmAlte(Alt.alsAlt(mitgenommen.art, mitgenommen.karte));
  else if (wuerfle) {
    const w = Zu.moeglich(o.form, o.welt) ? o.welt : "strasse";
    zufallskarte(o.form || "kachel", w, { hin: /hinueber/.test(o.art), weg: L ? "" : id });
  } else if (Alt.alte().length) sage("Deine alten Karten findest du oben beim Namen.");
  if (o.art === "hinueber" && !wuerfle) sage("Baue die Strecke. Unter «Gestalten» stellt «Hinüber» zwei Gruppen auf.");
  if (o.art === "auftrag") sage("Baue die Karte. Unter «Gestalten» gibst du allen einen Auftrag.");
  if (o.gemeinsam) verbinde(root);
  window.__t = {
    get S() {
      return S;
    },
    get feld() {
      return feld;
    },
    get liste() {
      return liste;
    },
    $,
    W,
    R,
    Ev,
    A,
    wunsch,
    wuensche,
    SONDER,
    ARTEN,
    waehle,
    lege,
    drehe,
    einpassen,
    fahrt,
    neue,
    beispiel,
    zufallskarte
  };
}
