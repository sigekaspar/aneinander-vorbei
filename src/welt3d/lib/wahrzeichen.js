/* Wahrzeichen von Thun für die Stadtkarten (Levelzeile «wahrzeichen: Name x y Art EW|NS [Länge]»): Schloss, Stadtkirche, Bahnhof und die gedeckten Schleusen.
   Vereinfacht nach den bekannten Formen: Schloss mit steilem Dach und vier Ecktürmen, Kirche mit achteckigem Turm, Schleuse als gedeckte Holzbrücke mit Wehr. */
(function () {
  const PI = Math.PI, F = AV.pflanzen, { tafel } = AV.ORT;
  /* Grundfläche in Metern der 3D-Welt [längs, quer]; bei der Schleuse zählt die Länge der Levelzeile */
  AV.wzMass = { schloss: [13, 10], kirche: [11.5, 5.8], bahnhof: [11.4, 5.4], schleuse: [12, 3] };
  const schild = (b, name, y, z) => { const w = 1.4 + name.length * 0.32; b.kiste("holz", "#6f5138", 0, y, z, w + 0.16, 0.92, 0.08); [[0.05, 0], [-0.05, PI]].forEach(([d, ry]) => b.bild(tafel(512, Math.round((512 * 0.76) / w), "#fffbe8", "#1d1d1d", [[name, (512 * 0.38) / w + 4, Math.min(150, (512 * 0.5) / w)]]), 0, y, z + d, w, 0.76, ry)); };
  /* Zifferblatt an einer Wand, die nach +z schaut */
  const uhr = (b, x, y, z, r) => { b.zyl("matt", "#ffffff", [x, y, z], [x, y, z + 0.08], r, r, 20); [[0.4, 0.55], [1.9, 0.8]].forEach(([a, l]) => b.bei(x, y, z + 0.11, 0, 0, a, 1, () => b.kiste("matt", "#1d1d1d", (r * l) / 2, 0, 0, r * l, 0.09, 0.03))); };
  /* Walmdach: Traufe auf Höhe y, First längs mit halber Länge f */
  const walm = (b, farbe, L, B, y, h, f) => {
    const e = [[-L, y, B], [L, y, B], [L, y, -B], [-L, y, -B]], p = [-f, y + h, 0], q = [f, y + h, 0];
    b.viereck("matt", farbe, e[0], e[1], q, p); b.viereck("matt", farbe, e[2], e[3], p, q); b.viereck("matt", farbe, e[1], e[2], q, q); b.viereck("matt", farbe, e[3], e[0], p, p);
    b.kiste("matt", "#7b563a", 0, y - 0.05, 0, 2 * L, 0.1, 2 * B);
  };
  const BAU = {
    schloss(b, l, t, name) {
      const Y = 2.4, H = 11.5, L = 4.4, B = 2.9, W = "#efe6d0", R = "#d9553f";
      /* Schlossberg */
      b.huelle("matt", "#a9cf8a", [[-0.3, 0, 0, l / 2, t / 2], [0.8, 0, 0, l / 2 - 0.5, t / 2 - 0.4], [Y - 0.3, 0, 0, l / 2 - 1.4, t / 2 - 1.2], [Y, 0, 0, l / 2 - 1.8, t / 2 - 1.6]], "y", 2.4, 20);
      b.kiste("stein", "#cfc6b0", 0, Y + 0.3, 0, 2 * L + 0.4, 1, 2 * B + 0.4);
      b.kiste("putz", W, 0, Y + H / 2, 0, 2 * L, H, 2 * B);
      walm(b, R, L + 0.25, B + 0.25, Y + H, 6, 2.5);
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([x, z]) => { const X = x * L, Z = z * B; b.zyl("putz", W, [X, Y, Z], [X, Y + H + 1.4, Z], 1.1, 1.1, 14); b.zyl("matt", R, [X, Y + H + 1.3, Z], [X, Y + H + 5.6, Z], 1.4, 0.03, 14); b.zyl("metall", "#f0c63a", [X, Y + H + 5.5, Z], [X, Y + H + 6.2, Z], 0.05, 0.05, 6); [2.6, 6, 9.6].forEach(y => b.kiste("raum", "#4a4f58", X + x * 0.76, Y + y, Z + z * 0.76, 0.42, 0.9, 0.42)); });
      /* wenige kleine Fenster unten, grosse im Rittersaal oben */
      [-1, 1].forEach(z => { [-2, 0, 2].forEach(x => { b.kiste("raum", "#4a4f58", x, Y + 9.6, z * B, 0.8, 1.5, 0.08); b.kiste("raum", "#4a4f58", x, Y + 6.4, z * B, 0.7, 1.7, 0.08); }); b.kiste("raum", "#4a4f58", 1, Y + 3.4, z * B, 0.4, 1, 0.08); });
      [-1, 1].forEach(x => [6.4, 9.6].forEach(y => b.kiste("raum", "#4a4f58", x * L, Y + y, 0, 0.08, 1.5, 0.8)));
      b.kiste("holz", "#7a4a2b", -1.2, Y + 1.5, B, 1.3, 2.2, 0.12);
      schild(b, name, 1.5, t / 2 + 0.2);
    },
    kirche(b, l, t, name) {
      const W = "#fdfaf0", R = "#d9553f", X = -l / 2 + 1.9, n = l - 3.4;
      b.bei(l / 2 - n / 2, 0, 0, 0, 0, 0, 1, () => AV.haus(b, { l: n, t, stock: 2, farbe: W, dach: R, neig: 1, giebelfenster: false, vorn: F.reihen(n, 4, 1, { h: 3.6, w: 0.9 }), hinten: F.reihen(n, 4, 1, { h: 3.6, w: 0.9 }) }));
      /* achteckiger Turm vor dem Schiff: jede Seite einzeln, damit die Kanten auch in der groben Stufe bleiben */
      const r = 1.9, acht = (y0, r0, y1, r1, mat, f) => { for (let i = 0; i < 8; i++) { const p = [i + 0.5, i - 0.5].map(k => (k * PI) / 4), P = (a, R0, y) => [X + Math.cos(a) * R0, y, Math.sin(a) * R0]; b.viereck(mat, f, P(p[0], r0, y0), P(p[1], r0, y0), P(p[1], r1, y1), P(p[0], r1, y1)); } };
      acht(-0.1, r + 0.15, 0.7, r + 0.15, "stein", "#a9a49a"); acht(0.6, r, 12.4, r, "putz", W); acht(8.6, r + 0.12, 8.9, r + 0.12, "stein", "#d8d2c6"); acht(12.2, r + 0.35, 12.5, r + 0.35, "stein", "#d8d2c6"); acht(12.5, r + 0.35, 19, 0.03, "matt", R);
      b.zyl("metall", "#f0c63a", [X, 18.8, 0], [X, 20.2, 0], 0.05, 0.05, 6); b.kiste("metall", "#f0c63a", X, 19.7, 0, 0.6, 0.09, 0.09);
      const f = r * Math.cos(PI / 8); for (let i = 0; i < 4; i++) b.bei(X, 0, 0, 0, (i * PI) / 2, 0, 1, () => { uhr(b, 0, 11.2, f, 0.6); b.kiste("raum", "#4a4f58", 0, 9.8, f, 0.6, 1.2, 0.08); });
      b.bei(X, 0, 0, 0, -PI / 2, 0, 1, () => b.kiste("holz", "#7a4a2b", 0, 1.3, f, 1.1, 2.3, 0.12));
      b.bei(l / 2 - n / 2, 0, 0, 0, 0, 0, 1, () => schild(b, name, 1.3, t / 2 + 0.25));
    },
    bahnhof(b, l, t, name) {
      const fen = () => { const v = F.reihen(l, 7, 2, { ab: 1 }); [1.1, 4.2, 7.2].forEach(x => v.push({ x, y: 0.45, w: 1.4, h: 2.4, art: "tuer", vordach: false })); return v; };
      AV.haus(b, { l, t, stock: 2, farbe: "#f3e3bd", dach: "#b9543f", neig: 0.7, vorn: fen(), hinten: fen(), links: F.reihen(t, 2, 2), rechts: F.reihen(t, 2, 2) });
      /* Mittelbau mit Uhr, Vordach auf beiden Seiten */
      [0, PI].forEach(ry => b.bei(0, 0, 0, 0, ry, 0, 1, () => { b.platte("putz", "#f3e3bd", [[-1.9, 5.6], [1.9, 5.6], [1.9, 7.2], [0, 8.4], [-1.9, 7.2]], t / 2 + 0.1, 0.3); uhr(b, 0, 7, t / 2 + 0.26, 0.62); b.kiste("lack", "#59606a", 0, 3.35, t / 2 + 0.75, l - 0.4, 0.14, 1.5); [-1, -0.34, 0.34, 1].forEach(k => b.zyl("metall", "#8d949a", [k * (l / 2 - 0.5), 0, t / 2 + 1.35], [k * (l / 2 - 0.5), 3.3, t / 2 + 1.35], 0.06, 0.06, 7)); }));
      const w = 1.4 + name.length * 0.34; [0, PI].forEach(ry => b.bei(0, 0, 0, 0, ry, 0, 1, () => { b.kiste("lack", "#1b4fa0", 0, 4.05, t / 2 + 1.45, w + 0.1, 0.9, 0.08); b.bild(tafel(512, Math.round((512 * 0.8) / w), "#1b4fa0", "#ffffff", [[name, (512 * 0.4) / w + 4, Math.min(150, (512 * 0.5) / w)]]), 0, 4.05, t / 2 + 1.5, w, 0.8, 0); }));
    },
    schleuse(b, l, t, name) {
      const HO = "#8a5b38", DU = "#6f4a2c", B = t / 2, n = Math.max(3, Math.round(l / 3)), Y = 0.75, D = 3.5;
      b.kiste("holz", HO, 0, Y, 0, l, 0.2, t);
      for (let i = 0; i <= n; i++) { const x = -l / 2 + 0.2 + ((l - 0.4) * i) / n; [-B, B].forEach(z => b.kiste("holz", DU, x, (Y + D) / 2, z * 0.93, 0.18, D - Y, 0.18)); if (i % 2 === 0) b.kiste("stein", "#b9b2a4", x, 0.3, 0, 0.7, 0.8, t + 0.9); }
      [-1, 1].forEach(s => { const z = s * B * 0.93; b.kiste("holz", HO, 0, Y + 0.6, z, l, 1, 0.08); b.kiste("holz", DU, 0, D, z, l, 0.2, 0.2); b.viereck("matt", "#b5533c", [-s * (l / 2 + 0.4), D - 0.25, s * (B + 0.55)], [s * (l / 2 + 0.4), D - 0.25, s * (B + 0.55)], [s * (l / 2 + 0.4), D + 1.35, 0], [-s * (l / 2 + 0.4), D + 1.35, 0]); });
      [-1, 1].forEach(s => b.bei((s * l) / 2, 0, 0, 0, (s * PI) / 2, 0, 1, () => b.platte("holz", HO, [[-B, D], [B, D], [0, D + 1.2]], 0, 0.08)));
      /* Wehr: Schütze auf der oberen Seite, unten schäumt das Wasser */
      for (let i = 0; i < n; i++) { const x = -l / 2 + 0.2 + ((l - 0.4) * (i + 0.5)) / n; b.kiste("holz", DU, x, 0.3 + (i % 2) * 0.25, -B - 0.25, (l - 0.4) / n - 0.5, 0.75, 0.12); b.kiste("matt", "#ffffff", x, 0.07, B + 0.9, (l - 0.4) / n - 0.7, 0.05, 1.3); b.kiste("matt", "#ffffff", x + 0.3, 0.06, B + 2.1, (l - 0.4) / n - 1.3, 0.04, 0.6); }
      schild(b, name, 2.75, B + 0.12);
    }
  };
  AV.wahrzeichen = (b, h) => { const [L] = AV.wzMass[h.wz], k = h.wz === "schleuse" ? 1 : h.l / L; const q0 = b.q; b.q = 1; /* auch auf dem Handy mit lesbarem Schild; bei der Schleuse schaut +z flussabwärts */ b.bei(h.x, 0, h.z, 0, h.wz === "schleuse" && !h.ry ? PI : -h.ry, 0, k, () => BAU[h.wz](b, h.wz === "schleuse" ? h.l : L, AV.wzMass[h.wz][1], h.name)); b.q = q0; };
})();
