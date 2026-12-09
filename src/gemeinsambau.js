/* Gemeinsam bauen für Strasse · Wabe, Schiene, Wasser und Luft (Wunsch Dez. 2026).
   Alle bauen zusammen an der ganzen Welt: Der ganze Stand geht als Text hin und her (über createBauNet wie bei Strasse und Kachel).
   lesen() → Text des aktuellen Stands (oder null, wenn der Baukasten zu ist), setzen(text) → fremden Stand übernehmen. */
import { createBauNet } from "./baunet.js";

export function gemeinsamBauen({ group, path, kind, kindName, label, say, lesen, setzen }) {
  let NB = null;
  NB = createBauNet(
    {
      getText: () => lesen() || "",
      useText: (t, slot) => {
        if (t && t !== lesen()) setzen(t);
        return slot;
      },
      diff: (a, b) => (a === b ? null : b),
      apply: t => {
        if (!t) return false;
        setzen(t);
        NB.changed(lesen());
        return true;
      },
      redraw: () => {},
      say,
      ensureOwn: () => {},
      addOwn: () => 0,
      load: () => {}
    },
    { group, path, kind, kindName, label, nurZusammen: true }
  );
  /* Änderungen erkennen: kurz nachschauen, ob sich der Stand verändert hat */
  let zuletzt = null;
  const t = setInterval(() => {
    if (!document.getElementById("app")) return clearInterval(t);
    const x = lesen();
    if (x == null || x === zuletzt) return;
    const erst = zuletzt === null;
    zuletzt = x;
    if (!erst || NB.role === "host") NB.changed(x);
  }, 300);
  NB.start();
  return NB;
}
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
