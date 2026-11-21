/* Sprechblasen: kurzer Text aus einem Fahrzeug, alle sehen ihn 8 Sekunden lang (Draufsicht und Cockpit). */
export const SAETZE = ["Fahr du zuerst!", "Ich warte.", "Achtung!", "Danke 👍", "Ich fahre jetzt.", "Platz da, bitte!"];
const BUB = new Map(),
  subs = new Set();
export const LIFE = 8000;
export function sayFrom(i, text) {
  const t = String(text || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  if (!t) return;
  BUB.set(i, { text: t, t0: performance.now() });
  subs.forEach(f => {
    try {
      f();
    } catch (e) {
      /* */
    }
  });
  setTimeout(
    () =>
      subs.forEach(f => {
        try {
          f();
        } catch (e) {
          /* */
        }
      }),
    LIFE + 50
  );
}
export function bubble(i) {
  const b = BUB.get(i);
  if (!b) return null;
  if (performance.now() - b.t0 > LIFE) {
    BUB.delete(i);
    return null;
  }
  return b;
}
export function onChange(f) {
  subs.add(f);
  return () => subs.delete(f);
}
export function clear() {
  BUB.clear();
}
/* Kleines Fenster zum Schreiben: Schnellsätze und eigenes Feld. send(text) wird aufgerufen. */
export function chatBox(anchor, send) {
  let box = document.getElementById("chatbox");
  if (box) {
    box.remove();
    return;
  }
  box = document.createElement("div");
  box.id = "chatbox";
  box.className = "chatbox box";
  box.innerHTML = `<div class="cbq">${SAETZE.map(s => `<button type="button" class="small">${s}</button>`).join("")}</div>
    <form class="cbf"><input id="chatin" maxlength="60" placeholder="eigener Text …" aria-label="Eigener Text" autocomplete="off"><button type="submit" class="small">Senden</button><button type="button" class="small" data-x aria-label="Schliessen">✕</button></form>`;
  document.body.appendChild(box);
  const r = anchor.getBoundingClientRect(),
    w = Math.min(340, innerWidth - 16);
  box.style.width = w + "px";
  box.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + "px";
  const top = r.top - 8 - box.offsetHeight;
  box.style.top = (top > 8 ? top : r.bottom + 8) + scrollY + "px";
  const done = t => {
    send(t);
    box.remove();
  };
  box.querySelectorAll(".cbq button").forEach(b => (b.onclick = () => done(b.textContent)));
  box.querySelector("form").onsubmit = e => {
    e.preventDefault();
    const v = box.querySelector("#chatin").value.trim();
    if (v) done(v);
  };
  box.querySelector("[data-x]").onclick = () => box.remove();
  setTimeout(() => {
    const off = e => {
      if (!box.contains(e.target) && e.target !== anchor) {
        box.remove();
        document.removeEventListener("pointerdown", off, true);
      }
    };
    document.addEventListener("pointerdown", off, true);
  }, 0);
}
