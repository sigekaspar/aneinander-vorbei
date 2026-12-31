/* Winziges Ersatz-Dokument für den Zeichencode des Spiels: merkt sich nur Name, Eigenschaften und Kinder der Elemente */
const knoten = t => ({ t, a: {}, c: [], setAttribute(k, v) { this.a[k] = v; }, getAttribute(k) { return this.a[k]; }, appendChild(n) { this.c.push(n); return n; }, append(...n) { this.c.push(...n); }, get ownerDocument() { return ERSATZ; }, textContent: "" });
export const ERSATZ = { createElementNS: (_, t) => knoten(t), createElement: knoten };
['addEventListener', 'removeEventListener'].forEach(n => ERSATZ[n] || (ERSATZ[n] = () => {})); ERSATZ.documentElement = ERSATZ.documentElement || { style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {} };
globalThis.ERSATZDOK = ERSATZ; /* baue.mjs setzt diesen Namen für «document» ein */
