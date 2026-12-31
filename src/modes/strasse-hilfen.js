/* Aus strasse.js herausgelöst: reine Hilfen ohne Spielzustand (automatisch verschoben). */
import * as E from "../engine/strasse.js";
import { el, tree, place } from "../draw/pen.js";
const FELD = E.FELD,
  BAYD = 30;
export const pvar = i => ["--p1", "--p2", "--p3", "--p4"][i % 4];
export const CK_PL = [],
  CK_TR = [];
export const ckPlace = (g, kind, x, y, up) => {
  const g2 = el("g", { class: "p3d" }, g);
  CK_PL.push({ g: g2, kind, x, y, up });
  place(g2, kind, x, y, up);
}; /* p3d: im Cockpit steht das Haus in 3D, das flache Bild fällt weg */
export const ckTree = (g, x, y, s = 1, kind = 0) => {
  const n0 = g.childNodes.length;
  tree(g, x, y, s, kind);
  CK_TR.push({ g, x, y, kind, s, els: [...g.childNodes].slice(n0) });
};
export const ORDER = {};
export const zoneOf = (cuts, x) => cuts.filter(c => c.m < x).length;
export const WARN = 5;
