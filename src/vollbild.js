/* Vollbild für Handys und Tablets: Knopf ⛶ in der Kopf- bzw. Werkzeugleiste.
   Der Wunsch wird gemerkt: Nach dem Wechsel auf eine andere Seite geht das Vollbild beim ersten Antippen wieder an
   (Browser erlauben Vollbild nur nach einem Tippen).
   iPhone kennt kein Vollbild für Webseiten: dort erklärt der Knopf, wie man das Spiel auf den Home-Bildschirm legt. */
const KEY = "av5-vollbild";
const get = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch (e) {
    return false;
  }
};
const set = v => {
  try {
    localStorage.setItem(KEY, v ? "1" : "0");
  } catch (e) {}
};
const D = document;
let weg = false; /* Seite wird verlassen: Vollbild endet dabei von selbst, der Wunsch bleibt */
try {
  addEventListener("pagehide", () => (weg = true));
  addEventListener("beforeunload", () => (weg = true));
} catch (e) {}
export const kann = () => !!(D.fullscreenEnabled || D.webkitFullscreenEnabled);
export const ist = () => !!(D.fullscreenElement || D.webkitFullscreenElement);
export const ein = () => {
  const e = D.documentElement,
    f = e.requestFullscreen || e.webkitRequestFullscreen;
  if (!f) return Promise.resolve(false);
  try {
    return Promise.resolve(f.call(e, { navigationUI: "hide" }))
      .then(() => true)
      .catch(() => false);
  } catch (er) {
    return Promise.resolve(false);
  }
};
export const aus = () => {
  const f = D.exitFullscreen || D.webkitExitFullscreen;
  try {
    if (f && ist()) return Promise.resolve(f.call(D)).catch(() => {});
  } catch (e) {}
  return Promise.resolve();
};
/* nur auf Geräten mit Finger (Handy, Tablet); am Computer gibt es F11 */
export const zeigen = () => {
  try {
    return matchMedia("(pointer: coarse)").matches;
  } catch (e) {
    return false;
  }
};
const iphoneHinweis = () => {
  let h = D.getElementById("vollhint");
  if (h) return h.remove();
  h = D.createElement("div");
  h.id = "vollhint";
  h.className = "box vollhint";
  h.setAttribute("role", "status");
  h.innerHTML = `<b>Vollbild auf dem iPhone</b><p>Unten auf <b>Teilen</b> (□↑) tippen, dann <b>«Zum Home-Bildschirm»</b>. Das Spiel startet dann vom Home-Bildschirm aus ohne Adressleiste.</p><button type="button" class="small">OK</button>`;
  h.querySelector("button").onclick = () => h.remove();
  D.body.appendChild(h);
};
const label = b => {
  const v = ist();
  b.setAttribute("aria-pressed", v);
  b.setAttribute("aria-label", v ? "Vollbild beenden" : "Vollbild");
  b.title = v ? "Vollbild beenden" : "Vollbild";
};
/* Knopf einsetzen (vor dem Element «vor», sonst am Ende von «parent») */
export function vollbildKnopf(parent, vor) {
  if (!parent || !zeigen()) return null;
  const b = D.createElement("button");
  b.type = "button";
  b.id = "vollbild";
  b.className = "vollbild";
  b.innerHTML = `⛶<span class="lb"> Vollbild</span>`;
  label(b);
  b.onclick = () => {
    if (!kann()) return iphoneHinweis();
    if (ist()) {
      set(false);
      aus();
    } else {
      set(true);
      ein();
    }
  };
  ["fullscreenchange", "webkitfullscreenchange"].forEach(ev =>
    D.addEventListener(ev, () => {
      label(b);
      if (!ist() && !weg) set(false); /* selber verlassen (Zurück-Geste, Esc): nicht wieder von selbst an */
    })
  );
  if (vor && vor.parentNode === parent) parent.insertBefore(b, vor);
  else parent.appendChild(b);
  return b;
}
/* Gemerkter Wunsch: beim ersten Tippen wieder ins Vollbild */
export function vollbildMerken() {
  if (!get() || !kann() || ist() || !zeigen()) return;
  const go = ev => {
    if (ev.target && ev.target.closest && ev.target.closest("#vollbild")) return;
    D.removeEventListener("pointerup", go, true);
    if (get() && !ist()) ein();
  };
  D.addEventListener("pointerup", go, true);
}
