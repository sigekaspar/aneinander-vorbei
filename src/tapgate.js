/* Aneinander vorbei · Antippen, Halten und Scrollen auf dem Touchscreen auseinanderhalten (Baumodus)
   Maus und Stift: wie bisher, sofort.
   Finger:
   - kurz antippen (ohne zu wischen) → wirkt beim Loslassen, wie ein Klick
   - wischen → die Seite scrollt, es passiert nichts auf der Karte
   - kurz halten (HOLD ms), dann ziehen → malen bzw. verschieben; die Seite scrollt dann nicht */
const HOLD = 230,
  SLOP = 10;

export function tapGate(el, down, end) {
  let pend = null,
    acted = false;
  const snap = e => ({
    clientX: e.clientX,
    clientY: e.clientY,
    pointerId: e.pointerId,
    pointerType: e.pointerType,
    target: e.target,
    button: e.button,
    preventDefault() {},
    stopPropagation() {}
  });
  const clear = () => {
    if (pend) clearTimeout(pend.tm);
    pend = null;
  };
  el.addEventListener("pointerdown", e => {
    if (e.pointerType !== "touch") {
      down(e);
      return;
    }
    clear();
    acted = false;
    const s = snap(e);
    pend = {
      s,
      tm: setTimeout(() => {
        if (!pend) return;
        const q = pend.s;
        pend = null;
        acted = true;
        try {
          if (navigator.vibrate) navigator.vibrate(12);
        } catch (er) {
          /* */
        }
        down(q);
      }, HOLD)
    };
  });
  el.addEventListener("pointermove", e => {
    if (pend && e.pointerType === "touch" && Math.hypot(e.clientX - pend.s.clientX, e.clientY - pend.s.clientY) > SLOP) clear();
  });
  el.addEventListener("pointerup", e => {
    if (e.pointerType !== "touch") return;
    if (pend) {
      const q = pend.s;
      clear();
      down(q);
      if (end) end();
    }
    acted = false;
  });
  el.addEventListener("pointercancel", () => {
    clear();
    acted = false;
  });
  /* nach dem Halten: nicht mehr scrollen, sondern malen/ziehen */
  el.addEventListener(
    "touchmove",
    e => {
      if (acted && e.cancelable) e.preventDefault();
    },
    { passive: false }
  );
}
