/* Gemeinsam bauen für Strasse · Wabe (auch Aufträge), Schiene, Wasser und Luft (Wunsch Dez. 2026).
   Wie bei Strasse und Kachel: alle bauen zusammen an der ganzen Welt, oder die Welt wird in 2–4 Teile
   (Streifen von links nach rechts) aufgeteilt und jedes Gerät baut nur in seinem Teil.
   Der ganze Stand geht als Text hin und her (über createBauNet).
   lesen() → Text des aktuellen Stands (oder null, wenn der Baukasten zu ist), setzen(text) → fremden Stand übernehmen.
   teilen (wahlweise): { mischen(textLeitung, textGerät, teil, anzahl) → Text, markiere(teil, anzahl) } */
import { createBauNet } from "./baunet.js";

export function gemeinsamBauen({ group, path, kind, kindName, label, say, lesen, setzen, teilen }) {
  let NB = null;
  NB = createBauNet(
    {
      getText: () => lesen() || "",
      useText: (t, slot) => {
        if (t && t !== lesen()) setzen(t);
        return slot;
      },
      diff: (a, b) => (a === b ? null : b),
      apply: (t, teil) => {
        if (!t) return false;
        const neu = teilen && teil >= 0 ? teilen.mischen(lesen() || "", t, teil, NB.split) : t;
        if (!neu) return false;
        setzen(neu);
        NB.changed(lesen());
        return true;
      },
      redraw: () => {},
      say,
      ensureOwn: () => {},
      /* «Laden» bei der Spielleitung: gesicherten Stand übernehmen */
      addOwn: t => {
        setzen(t);
        return 0;
      },
      load: () => {}
    },
    { group, path, kind, kindName, label, nurZusammen: !teilen, teilHinweis: "(die Teile der anderen sind grau)" }
  );
  /* Änderungen erkennen: kurz nachschauen, ob sich der Stand verändert hat; dazu den eigenen Teil zeigen */
  let zuletzt = null,
    teilJetzt = "";
  const t = setInterval(() => {
    if (!document.getElementById("app")) return clearInterval(t);
    if (teilen && teilen.markiere) {
      const k = NB.role === "host" || NB.split < 2 ? "" : NB.split + "/" + NB.myPart;
      if (k !== teilJetzt && lesen() != null) {
        teilJetzt = k;
        teilen.markiere(k ? NB.myPart : -1, NB.split);
      }
    }
    const x = lesen();
    if (x == null || x === zuletzt) return;
    const erst = zuletzt === null;
    zuletzt = x;
    if (!erst || NB.role === "host") NB.changed(x);
  }, 300);
  NB.start();
  return NB;
}

/* In welchem Teil (0 … n−1) liegt die Spalte c, wenn die Spalten lo … hi in n gleich breite Streifen geteilt sind? */
export const teilVon = (c, lo, hi, n) => Math.max(0, Math.min(n - 1, Math.floor(((c - lo) / Math.max(1e-9, hi - lo + 1)) * n)));

/* Formbau-Daten (Schiene, Wasser, Luft) ↔ Text */
export const formText = d => `name: ${(d && d.name) || ""}\nformbau: ${JSON.stringify(d)}`;
export const formDaten = t => {
  const m = String(t).match(/^formbau:\s*(.*)$/m);
  try {
    return m ? JSON.parse(m[1]) : null;
  } catch (e) {
    return null;
  }
};
/* Teilen für Schiene, Wasser und Luft: Kacheln/Waben nach Spalten (Waben: x + y/2), Raster des Baukastens.
   Fahrzeuge, Name und Geschichte ändert nur Teil A. «Normal» (eine Strecke) lässt sich nicht teilen: dort zählt nur Teil A. */
export function formTeilen(raster, getApi) {
  const spalte = (form, t) => (form === "waben" ? t.x + t.y / 2 : t.x),
    grenzen = form => [form === "waben" ? -0.5 : 0, (raster[form] || raster.kachel)[0] - 1];
  return {
    mischen(hText, mText, p, n) {
      const H = formDaten(hText),
        M = formDaten(mText);
      if (!M) return null;
      if (!H || H.form !== M.form || M.form === "strecke") return p === 0 ? mText : null;
      const [lo, hi] = grenzen(M.form),
        mein = t => teilVon(spalte(M.form, t), lo, hi, n) === p;
      const D = p === 0 ? { ...M } : { ...H };
      D.kacheln = (H.kacheln || []).filter(t => !mein(t)).concat((M.kacheln || []).filter(mein));
      return formText(D);
    },
    markiere(p, n) {
      const A = getApi();
      if (!A || !A.markiere) return;
      if (p < 0) return A.markiere(null);
      const form = A.getData().form,
        [lo, hi] = grenzen(form);
      A.markiere(form === "strecke" ? null : z => teilVon(spalte(form, z), lo, hi, n) === p);
    }
  };
}
/* Teilen für Strasse · Wabe: Zeilen «kachel: q r …» und «ort: Name q r Seite» gehören in die Spalte q + r/2.
   Alles andere (Name, Fahrzeuge, Verkehr, Aufträge …) ändert nur Teil A. */
export function wabenTextTeilen(markiere) {
  const pos = l => {
    let m = l.match(/^kachel:\s*(-?\d+)\s+(-?\d+)/);
    if (m) return +m[1] + +m[2] / 2;
    m = l.match(/^ort:.*\s(-?\d+)\s+(-?\d+)\s+\S+\s*$/);
    if (m) return +m[1] + +m[2] / 2;
    return null;
  };
  const bereich = (...texte) => {
    const c = texte.flatMap(t => t.split("\n").map(pos)).filter(x => x != null);
    return c.length ? [Math.min(...c), Math.max(...c)] : [0, 0];
  };
  return {
    bereich,
    pos,
    mischen(hText, mText, p, n) {
      const [lo, hi] = bereich(hText, mText),
        mein = l => pos(l) != null && teilVon(pos(l), lo, hi, n) === p,
        basis = p === 0 ? mText : hText,
        rest = basis.split("\n").filter(l => pos(l) == null),
        H = hText.split("\n").filter(l => pos(l) != null && !mein(l)),
        M = mText.split("\n").filter(mein);
      return rest.join("\n").replace(/\s*$/, "\n") + H.concat(M).join("\n") + "\n";
    },
    markiere
  };
}
