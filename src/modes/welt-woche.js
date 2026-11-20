/* Seebach-Woche: Die 20 Seebach-Levels sind eine Woche, Montag bis Freitag, je vier Morgen.
   Eine schmale Leiste zeigt den Fortschritt; jeder Punkt springt zum Level. Gemerkt wird auf dem Gerät. */
const KEY = "av-seebach-woche";
export const TAGE = [
  ["Mo", "Montag", "Der erste Schultag"],
  ["Di", "Dienstag", "Hinaus ins Tal"],
  ["Mi", "Mittwoch", "Wasser und Schienen"],
  ["Do", "Donnerstag", "Blaulicht-Tag"],
  ["Fr", "Freitag", "Fest in Seebach"]
];
const nrOf = name => { const m = /^Seebach (\d+):/.exec(name || ""); return m ? +m[1] : 0; };
const load = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || "[]"); return new Set(Array.isArray(a) ? a : []); } catch (e) { return new Set(); } };
const save = s => { try { localStorage.setItem(KEY, JSON.stringify([...s].sort((a, b) => a - b))); } catch (e) { /* voll */ } };

export function createWoche(box, { names, onPick }) {
  /* names(): Levelnamen der eingebauten Levels in Reihenfolge; Index im Spiel = Position in names() */
  const idxOf = nr => names().findIndex(n => nrOf(n) === nr);
  function render(curName) {
    if (!box) return; const done = load(), cur = nrOf(curName);
    if (!names().some(n => nrOf(n))) { box.hidden = true; return; }
    const day = cur ? Math.ceil(cur / 4) - 1 : -1;
    box.hidden = false;
    box.innerHTML = `<span class="wkt">📅 Seebach-Woche${day >= 0 ? ` · <b>${TAGE[day][1]}</b>: ${TAGE[day][2]}` : ""}</span>
      <span class="wkdays">${TAGE.map(([k, n], d) => { const nrs = [1, 2, 3, 4].map(j => d * 4 + j), all = nrs.every(x => done.has(x));
        return `<span class="wkd${all ? " fertig" : ""}${d === day ? " heute" : ""}" title="${n}: ${TAGE[d][2]}"><span class="wkk">${k}</span>${nrs.map(x =>
          `<button type="button" class="wkp${done.has(x) ? " ok" : ""}${x === cur ? " on" : ""}" data-nr="${x}" aria-label="${n}, Morgen ${x - d * 4}${done.has(x) ? ", geschafft" : ""}">${done.has(x) ? "●" : "○"}</button>`).join("")}</span>`; }).join("")}</span>
      <span class="wkn meta">${done.size} von 20</span>`;
    box.querySelectorAll("[data-nr]").forEach(b => b.onclick = () => { const i = idxOf(+b.dataset.nr); if (i >= 0) onPick(i); });
  }
  /* Level geschafft: merken und sagen, ob ein Tag fertig ist */
  function solved(name) {
    const nr = nrOf(name); if (!nr) return ""; const s = load(), was = s.has(nr); s.add(nr); save(s); render(name);
    const d = Math.ceil(nr / 4) - 1, all = [1, 2, 3, 4].every(j => s.has(d * 4 + j));
    if (was || !all) return "";
    if (s.size === 20) return "🎉 Die ganze Seebach-Woche geschafft!";
    return `📅 ${TAGE[d][1]} geschafft!${d < 4 ? ` Weiter geht es am ${TAGE[d + 1][1]}: ${TAGE[d + 1][2]}.` : ""}`;
  }
  return { render, solved };
}
