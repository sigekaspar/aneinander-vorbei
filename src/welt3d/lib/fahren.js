/* Fahrwerk: Vorderräder schlagen ein, Zweiräder legen sich in die Kurve, Autos neigen sich und nicken beim Bremsen.
   Dazu das Nachziehen: Die Vorderachse folgt der Linie, die Hinterachse rollt hinterher. So rutscht nichts seitwärts. */
(function () {
  const { klemm } = AV, PI = Math.PI, dreh = a => a - Math.round(a / (2 * PI)) * 2 * PI;
  /* Räder finden: alles, was sich beim Rollen um die eigene Achse dreht (Pedale und Beine zählen nicht) */
  const raeder = f => {
    const alle = [], g = f.g; f.tick(0); g.traverse(o => o.type === "Group" && alle.push([o, o.rotation.z])); f.tick(0.2);
    const l = alle.filter(([o, z]) => Math.abs(o.rotation.z - z) > 1e-4).map(([o]) => { let x = 0; for (let p = o; p && p !== g; p = p.parent) x += p.position.x; return { o, x }; }); f.tick(0);
    if (!l.length) return null; const vorn = Math.max(...l.map(r => r.x)), hinten = Math.min(...l.map(r => r.x)); return { vorn, hinten, rad: vorn - hinten, lenk: l.filter(r => r.x > vorn - 0.25).map(r => r.o) };
  };
  AV.fahrwerk = f => {
    if (f.werk) return f.werk; const r = raeder(f) || { vorn: f.laenge * 0.3, hinten: -f.laenge * 0.3, rad: f.laenge * 0.6, lenk: [] }, zwei = f.laenge < 2.6; r.lenk.forEach(o => (o.rotation.order = "YXZ"));
    let ein = 0, neig = 0, nick = 0, v0 = null, a = 0;
    /* v in m/s, lenk = Einschlag im Bogenmass (rechts positiv), massstab = Grösse des Modells */
    return (f.werk = { ...r, zwei, tick(dt, v, lenk, massstab = 1) {
      const k = Math.min(1, dt * 9), roll = Math.min(1, dt * 5); if (v0 === null) v0 = v; if (dt > 0) { a += (klemm((v - v0) / dt, -5, 4) - a) * Math.min(1, dt * 4); v0 = v; }
      ein += (klemm(lenk, -0.75, 0.75) - ein) * k; const quer = (v * v * Math.tan(ein)) / (r.rad * massstab);
      r.lenk.forEach(o => (o.rotation.y = zwei ? -klemm(ein, -0.3, 0.3) : -ein)); if (f.lenkrad && f.lenkrad.userData.dreh && !f.ich) f.lenkrad.userData.dreh(ein * 4);
      neig += ((zwei ? klemm(Math.atan(quer / 9.81), -0.5, 0.5) : -klemm(quer * 0.008, -0.03, 0.03)) - neig) * roll; nick += ((zwei ? 0 : klemm(a * 0.0055, -0.022, 0.014)) - nick) * roll; f.g.rotation.x = neig; return nick;
    } });
  };
  /* Folgt einer Linie bei(s) → [x, z]; s = Weg der Fahrzeugmitte */
  AV.nachziehen = (f, bei) => { const w = AV.fahrwerk(f); let hx = null, hz = 0; return s => { const p = bei(s + w.vorn), q = bei(s + w.vorn + 0.25), n = bei(s + w.hinten); if (hx === null || Math.hypot(p[0] - hx, p[1] - hz) > w.rad * 1.6) [hx, hz] = n; let dx = p[0] - hx, dz = p[1] - hz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; hx = p[0] - dx * w.rad; hz = p[1] - dz * w.rad; const ang = Math.atan2(dz, dx), t = Math.atan2(q[1] - p[1], q[0] - p[0]); return { x: hx - dx * w.hinten, z: hz - dz * w.hinten, ang, lenk: dreh(t - ang), vorn: p, hinten: [hx, hz] }; }; };
  /* Hin und zurück mit runder Wende: aus einer offenen Linie [x, y, z] wird eine geschlossene Schleife, rechts gefahren */
  AV.schleife = (pts, r) => {
    const seite = l => l.map((p, i) => { const a = l[Math.max(0, i - 1)], e = l[Math.min(l.length - 1, i + 1)], dx = e[0] - a[0], dz = e[2] - a[2], L = Math.hypot(dx, dz) || 1; return [p[0] - (dz / L) * r, p[1], p[2] + (dx / L) * r]; }), hin = seite(pts), her = seite([...pts].reverse()), P = [];
    const bogen = (a, c) => { const w = Math.atan2(a[2] - c[2], a[0] - c[0]); for (let i = 1; i < 12; i++) P.push([c[0] + Math.cos(w - (i / 12) * PI) * r, c[1], c[2] + Math.sin(w - (i / 12) * PI) * r]); };
    P.push(...hin); bogen(hin[hin.length - 1], pts[pts.length - 1]); P.push(...her); bogen(her[her.length - 1], pts[0]); return AV.weichLinie(P, 0.45);
  };
  /* geschlossene Linie gleichmässig teilen und glätten; bei(s) → [x, z, y], enge(s) = Kurvenradius */
  AV.weichLinie = (P, sig) => {
    const n = P.length, l = [0]; for (let i = 1; i <= n; i++) l.push(l[i - 1] + Math.hypot(P[i % n][0] - P[i - 1][0], P[i % n][2] - P[i - 1][2])); const L0 = l[n], N = Math.max(12, Math.round(L0 / 0.2)), roh = []; let j = 1; for (let i = 0; i < N; i++) { const s = (i / N) * L0; while (l[j] < s) j++; const u = (s - l[j - 1]) / (l[j] - l[j - 1] || 1), a = P[j - 1], e = P[j % n]; roh.push([0, 1, 2].map(k => a[k] + (e[k] - a[k]) * u)); }
    const w = Math.ceil((sig * 3) / 0.2), g = roh.map((_, i) => { const s = [0, 0, 0]; let b = 0; for (let k = -w; k <= w; k++) { const q = Math.exp((-((k * 0.2) ** 2)) / (2 * sig * sig)), p = roh[(i + k + N * 4) % N]; b += q; for (let c = 0; c < 3; c++) s[c] += p[c] * q; } return s.map(x => x / b); }), m = [0]; for (let i = 1; i <= N; i++) m.push(m[i - 1] + Math.hypot(g[i % N][0] - g[i - 1][0], g[i % N][2] - g[i - 1][2])); const L = m[N];
    const bei = s => { s = ((s % L) + L) % L; let a = 0, e = N; while (e - a > 1) { const c = (a + e) >> 1; m[c] <= s ? (a = c) : (e = c); } const u = (s - m[a]) / (m[e] - m[a] || 1), A = g[a], E = g[e % N]; return [A[0] + (E[0] - A[0]) * u, A[2] + (E[2] - A[2]) * u, A[1] + (E[1] - A[1]) * u]; };
    const enge = s => { const a = bei(s - 0.7), b = bei(s), c = bei(s + 0.7), w1 = Math.atan2(b[1] - a[1], b[0] - a[0]), w2 = Math.atan2(c[1] - b[1], c[0] - b[0]); return 0.7 / Math.max(1e-3, Math.abs(dreh(w2 - w1))); }; return { L, bei, enge };
  };
  /* Schiffe drehen um einen Punkt im vorderen Drittel; das Heck schwenkt nach aussen. bei(s) -> [x, z] */
  AV.schiffslage = (bei, s, L) => { const d = L / 6, p = bei(s + d), a = bei(s + d + L * 0.3), e = bei(s + d - L * 0.3), w = Math.atan2(a[1] - e[1], a[0] - e[0]); return { x: p[0] - Math.cos(w) * d, z: p[1] - Math.sin(w) * d, ang: w }; };
  /* Leute und Tiere drehen sich nicht schlagartig um */
  AV.umdrehen = (g, soll, dt, tempo = 3.2) => { if (g.userData.ry === undefined) g.userData.ry = soll; const d = dreh(soll - g.userData.ry); g.userData.ry += klemm(d, -tempo * dt, tempo * dt); g.rotation.y = g.userData.ry; return Math.abs(d) < 0.7; };
})();
