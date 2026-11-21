import PruefWorker from "./pruefen.worker.js?worker&inline";
/* Testmodus: Kasten mit dem Ergebnis und Knopf-Ablauf */
import { pruefen } from "./pruefen.js";
/* Kleines Fenster mit dem Ergebnis */
export function showPruefen(list, anchor) {
  let d = document.getElementById("pruefbox");
  if (d) d.remove();
  d = document.createElement("div");
  d.id = "pruefbox";
  d.className = "box pruefbox";
  d.setAttribute("role", "status");
  d.innerHTML = `<b>🔍 Prüfen</b><ul>${list.map(m => `<li class="${m.kind}">${m.kind === "good" ? "✓" : m.kind === "warn" ? "…" : "✗"} ${m.t.replace(/[<>&]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c])}</li>`).join("")}</ul><button type="button" class="small" id="pruefX">OK</button>`;
  document.body.appendChild(d);
  if (anchor) {
    const r = anchor.getBoundingClientRect();
    d.style.top = Math.min(innerHeight - 40, r.bottom + 6) + "px";
  }
  d.querySelector("#pruefX").onclick = () => {
    d.remove();
    window.dispatchEvent(new CustomEvent("av-pruefen", { detail: [] }));
  };
  window.dispatchEvent(new CustomEvent("av-pruefen", { detail: list })); /* die Spielart markiert die Stellen auf der Karte */
  return d;
}
export function busyPruefen(anchor) {
  return showPruefen([{ t: "Ich probiere aus …", kind: "warn" }], anchor);
}

/* Knopf «Prüfen» (ausführlich, im Hintergrund) und schnelle Prüfung beim «Fertig» */
let running = null,
  lastOk = null;
/* Wurde genau dieser Leveltext schon erfolgreich geprüft? */
export const checkedOk = (art, txt) => !!lastOk && lastOk.art === art && lastOk.txt === txt;
function inWorker(art, txt, ms) {
  let w;
  try {
    w = new PruefWorker();
  } catch (e) {
    return { done: pruefen(art, txt, { ms }), stop() {} };
  }
  const done = new Promise(res => {
    w.onmessage = e => {
      res(e.data);
      w.terminate();
    };
    w.onerror = () => {
      w.terminate();
      res(pruefen(art, txt, { ms: Math.min(ms, 8000) }));
    };
  });
  w.postMessage({ art, txt, ms });
  return { done, stop: () => w.terminate() };
}
export async function runCheck(art, txt, btn, quick, say, onDone) {
  if (running) return;
  if (quick) {
    running = inWorker(art, txt, 3000);
    const r = await running.done;
    running = null;
    const b = r.filter(m => m.kind === "bad");
    if (b.length) {
      showPruefen(r, null);
      say && say("Beim Prüfen ist etwas aufgefallen – siehe Kasten.", "bad");
    } else if (r.some(m => m.kind === "good")) {
      lastOk = { art, txt };
      say && say(r.find(m => m.kind === "good").t, "good");
    }
    return;
  }
  const MS = 45000,
    t0 = Date.now();
  running = inWorker(art, txt, MS);
  const job = running;
  const box = showPruefen([{ t: "Ich probiere aus …", kind: "warn" }], btn);
  const li = box.querySelector("li"),
    x = box.querySelector("#pruefX");
  x.textContent = "Abbrechen";
  let stopped = false;
  x.onclick = () => {
    stopped = true;
    job.stop();
    box.remove();
    running = null;
  };
  const tick = setInterval(() => {
    if (li.isConnected) li.textContent = `… Ich probiere aus (${Math.round((Date.now() - t0) / 1000)} von höchstens ${MS / 1000} s)`;
  }, 1000);
  const r = await job.done;
  clearInterval(tick);
  if (stopped) return;
  running = null;
  if (r.some(m => m.kind === "good") && !r.some(m => m.kind === "bad")) lastOk = { art, txt };
  showPruefen(r, btn);
  if (onDone) onDone();
}

/* Prüfen läuft beim Bauen mit: kurz nach jeder Änderung im Hintergrund (Worker), ohne Kasten.
   Ergebnis geht an onResult({busy}) bzw. onResult({list}); Stellen werden auf der Karte markiert. */
let autoJob = null,
  autoT = null,
  autoLast = null /* {txt, list}: zuletzt fertig geprüft */,
  autoWant = null; /* Text, der gerade geprüft wird oder gleich drankommt */
export function autoCheck(art, txt, onResult) {
  if (txt === autoWant) return; /* läuft schon */
  autoWant = txt;
  clearTimeout(autoT);
  if (autoJob) autoJob.stop();
  autoJob = null;
  if (autoLast && autoLast.txt === txt) {
    autoWant = null;
    onResult({ list: autoLast.list }); /* schon geprüfter Stand */
    return;
  }
  onResult({ busy: true }); /* altes Ergebnis gilt nicht mehr */
  autoT = setTimeout(() => {
    if (running) {
      autoWant = null;
      onResult(null); /* die ausführliche Prüfung läuft gerade */
      return;
    }
    const job = inWorker(art, txt, 10000);
    autoJob = job;
    job.done.then(r0 => {
      if (autoJob !== job) return;
      autoJob = null;
      autoWant = null;
      const r = r0.filter(m => !/noch kein Fahrzeug/.test(m.t)); /* beim Bauen kein Problem, das kommt noch */
      if (r.some(m => m.kind === "good") && !r.some(m => m.kind === "bad")) lastOk = { art, txt };
      autoLast = { txt, list: r };
      window.__avAuto = r; /* für die Tests */
      onResult({ list: r });
      window.dispatchEvent(new CustomEvent("av-pruefen", { detail: r }));
    });
  }, 1200);
}
export function stopAutoCheck() {
  clearTimeout(autoT);
  if (autoJob) autoJob.stop();
  autoJob = null;
  autoLast = null;
  autoWant = null;
  window.dispatchEvent(new CustomEvent("av-pruefen", { detail: [] }));
}
