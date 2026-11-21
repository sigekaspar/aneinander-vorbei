/* Wiederholung am Schluss, gemeinsam für «Eine Strasse» und die Kachelwelt.
   Läuft nur auf Klick. Die Runden laufen nacheinander im Zeitraffer; Tempo wählbar; die gefahrenen Wege bleiben als Spur.
   Die Spielart liefert:
     history()        Liste der Zustände vor jeder Runde
     snapshot()       Zustand jetzt (Schluss)
     apply(f)         Zustand f setzen (ohne Animation)
     animTo(f, ms, done)  zu Zustand f gleiten, dann done()
     finish(f)        Schluss wiederherstellen und Schlussmeldung zeigen
     say(t, kind, btns), redraw()
     positions()      [[x, y] | null] pro Fahrzeug (für die Spur)
     drawTrail(paths) Spur zeichnen (paths: Liste von Punktlisten pro Fahrzeug, oder null zum Löschen) */
export function createReplay(o) {
  let T = null,
    fin = null,
    speed = 1,
    paths = null;
  const live = [];
  const SPEEDS = [0.5, 1, 2];
  const btns = () => [
    ["■ Stopp", stop],
    ["🐢 langsamer", () => setSpeed(-1)],
    ["🐇 schneller", () => setSpeed(1)]
  ];
  const text = () => `▶ Wiederholung im Zeitraffer${speed !== 1 ? (speed < 1 ? " · langsam" : " · schnell") : ""}`;
  function setSpeed(d) {
    const i = Math.max(0, Math.min(SPEEDS.length - 1, SPEEDS.indexOf(speed) + d));
    speed = SPEEDS[i];
    if (fin) o.say(text(), "", btns());
  }
  function addPoints() {
    const P = o.positions ? o.positions() : null;
    if (!P) return;
    if (!paths) paths = P.map(() => []);
    P.forEach((p, i) => {
      if (p && paths[i]) paths[i].push(p);
    });
    if (o.drawTrail) o.drawTrail(paths);
  }
  function start() {
    const H = o.history();
    if (o.busy() || T || fin || !H.length) return;
    fin = o.snapshot();
    const frames = H.concat([fin]);
    let k = 0;
    paths = null;
    o.apply(frames[0]);
    o.say(text(), "", btns());
    o.redraw();
    addPoints();
    const next = () => {
      k++;
      if (k >= frames.length) {
        stop();
        return;
      }
      const P = setInterval(addPoints, 60);
      live.push(P); /* auch unterwegs, damit die Spur Kurven folgt */
      o.animTo(frames[k], 650 / speed, () => {
        clearInterval(P);
        addPoints();
        T = setTimeout(next, 200 / speed);
      });
    };
    T = setTimeout(next, 450 / speed);
  }
  function stop() {
    if (!fin) return;
    clearTimeout(T);
    T = null;
    const f = fin;
    for (const i of live.splice(0)) clearInterval(i);
    fin = null;
    o.finish(f); /* Spur bleibt stehen, bis das Level neu geladen wird */
  }
  function reset() {
    clearTimeout(T);
    T = null;
    fin = null;
    paths = null;
    if (o.drawTrail) o.drawTrail(null);
  }
  return {
    start,
    stop,
    reset,
    get running() {
      return !!fin;
    }
  };
}
