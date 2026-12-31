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
  d.querySelector("#pruefX").onclick = () => d.remove();
  return d;
}

/* Knopf «Prüfen» (ausführlich, im Hintergrund) */
let running = null;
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
  showPruefen(r, btn);
  if (onDone) onDone();
}
