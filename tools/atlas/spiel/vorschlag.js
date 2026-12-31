/* Änderungen an der echten Karte als Vorschläge: { kachel: { "q,r": Stück oder 0 }, waben: { … } }. Sie gelten auf diesem Gerät sofort überall
   und lassen sich als Datei sichern. Ohne Speicher bleiben sie, bis die Seite geschlossen wird. */
const PLATZ = "atlas-vorschlaege", form = p => p && JSON.stringify([p.rot, p.t.e.join(""), p.t.x || "", p.t.a || "", p.orte || [], p.ev || 0, p.stop || 0]);
export function vorschlaege() {
  let V = { kachel: {}, waben: {} }; try { V = { ...V, ...JSON.parse(localStorage.getItem(PLATZ) || "{}") }; } catch (e) { /* kein Speicher */ }
  const speichere = () => { try { localStorage.setItem(PLATZ, JSON.stringify(V)); } catch (e) { /* kein Speicher */ } };
  return {
    von: f => V[f], zahl: () => Object.keys(V.kachel).length + Object.keys(V.waben).length,
    /* S: Karte nach dem Ändern, war: Schlüssel beim Öffnen, echt(q, r): Stück der echten Karte. Liefert, wie viele neu sind */
    merke(f, S, war, echt) {
      let n = 0; const ohne = p => p && { ...p, orte: undefined }, vor = V[f];
      for (const k of new Set([...war, ...Object.keys(S.teile)])) {
        const [q, r] = k.split(",").map(Number), p = S.teile[k], e = echt(q, r), eigen = k in vor;
        /* erfundene Hausnummern zählen nicht als Änderung */
        const gleich = form(ohne(p)) === form(ohne(e)) && (!p || !p.orte || (e && e.orte && e.orte.join() === p.orte.join()) || p.orte.every(o => /\d+$/.test(o))); if (gleich) { if (eigen) { delete vor[k]; n++; } continue; }
        const neu = p ? JSON.parse(JSON.stringify(p)) : 0; if (eigen && form(vor[k]) === form(neu)) continue; vor[k] = neu; n++;
      }
      if (n) speichere(); return n;
    },
    /* was inzwischen zur Gesamtkarte gehört, ist kein Vorschlag mehr */
    bereinige(FEST) { let n = 0; for (const f in FEST) for (const k in FEST[f]) if (k in V[f] && form(V[f][k] || undefined) === form(FEST[f][k] || undefined)) { delete V[f][k]; n++; } if (n) speichere(); return n; },
    leere() { V = { kachel: {}, waben: {} }; speichere(); },
    sichere() { const b = new Blob([JSON.stringify({ art: "Änderungsvorschläge Gesamtkarte", karte: "oberland", stand: new Date().toISOString(), ...V })], { type: "text/plain" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "Vorschläge Gesamtkarte.txt"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
  };
}
