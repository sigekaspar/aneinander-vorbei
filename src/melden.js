/* «⚑ Problem melden»: klein und ohne Unterbruch.
   Ein Tipp öffnet ein kleines Feld beim Knopf (nie von selbst). Das Spiel läuft weiter.
   Mitgeschickt werden die Welt als Text, ein Bild der Karte und die Version. Danach schliesst sich das Feld sofort. */
import { rpc } from "./sammlung.js";
import { VERSION } from "./update.js";

/* Bild der Karte (SVG) als JPEG, höchstens 1200 px breit */
export async function mapShot(svg, maxW = 1200) {
  if (!svg) return "";
  try {
    const r = svg.getBoundingClientRect(),
      vb = svg.viewBox && svg.viewBox.baseVal,
      w0 = vb && vb.width ? vb.width : r.width,
      h0 = vb && vb.height ? vb.height : r.height;
    const k = Math.min(1, maxW / Math.max(1, w0)),
      W = Math.max(1, Math.round(w0 * k)),
      H = Math.max(1, Math.round(h0 * k));
    const cl = svg.cloneNode(true);
    cl.setAttribute("width", W);
    cl.setAttribute("height", H);
    cl.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const st = document.createElementNS("http://www.w3.org/2000/svg", "style");
    st.textContent = "text{font-family:sans-serif}";
    cl.insertBefore(st, cl.firstChild);
    const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(cl));
    const img = await new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = no;
      i.src = url;
    });
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const x = c.getContext("2d");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, W, H);
    x.drawImage(img, 0, 0, W, H);
    return c.toDataURL("image/jpeg", 0.72);
  } catch (e) {
    return "";
  }
}

/* Knopf einsetzen. info() gibt { art, seite, inhalt } zurück. */
export function attachMelden(btn, info) {
  if (!btn) return;
  btn.onclick = async () => {
    const old = document.querySelector(".meldpop");
    if (old) {
      old.remove();
      return;
    }
    const shot = mapShot(document.getElementById("map")); /* gleich jetzt, so wie es aussieht */
    const d = document.createElement("div");
    d.className = "meldpop box";
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-label", "Problem melden");
    d.innerHTML = `<b>⚑ Problem melden</b><label class="meta" for="meldTx">Was stimmt nicht? (darf leer bleiben)</label>
      <textarea id="meldTx" rows="2" maxlength="500" placeholder="z. B. Baum auf dem Gleis"></textarea>
      <div class="frow"><button type="button" class="go" data-s>Senden</button><button type="button" class="small" data-x>Abbrechen</button></div>
      <p class="meta">Geschickt werden die Karte als Bild und die Welt. Keine Namen von dir.</p>`;
    document.body.appendChild(d);
    const r = btn.getBoundingClientRect(),
      w = Math.min(320, innerWidth - 16);
    d.style.width = w + "px";
    d.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + "px";
    d.style.top = Math.max(8, r.top - d.offsetHeight - 8) + "px";
    const close = () => d.remove();
    d.querySelector("[data-x]").onclick = close;
    d.querySelector("[data-s]").onclick = async () => {
      const I = (info && info()) || {},
        text = d.querySelector("#meldTx").value.trim();
      close();
      flash(btn, "⏳");
      try {
        let ml = "";
        try {
          const o = JSON.parse(localStorage.getItem("av-bilderkennung") || "null");
          if (o && o.ms) ml = ` · Bilderkennung ${(o.ms / 1000).toFixed(1)} s ${o.be || ""}`;
        } catch (e) {
          /* leer */
        }
        await rpc("problem_melden", {
          art: I.art || "",
          seite: (I.seite || "") + " · " + location.pathname + ml,
          text,
          inhalt: I.inhalt || "",
          bild: await shot,
          version: String(VERSION)
        });
        flash(btn, "✓", "Danke! Die Meldung ist unterwegs.");
      } catch (e) {
        flash(btn, "✗", "Senden ging nicht (kein Internet?). Später nochmals versuchen.");
      }
    };
  };
}

function flash(btn, ic, tip) {
  const lb = btn.dataset.ic || (btn.dataset.ic = btn.firstChild ? btn.firstChild.textContent : "⚑");
  if (btn.firstChild) btn.firstChild.textContent = ic;
  btn.title = tip || btn.title;
  if (tip) {
    const t = document.createElement("div");
    t.className = "meldtoast";
    t.setAttribute("role", "status");
    t.textContent = tip;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }
  if (ic !== "⏳")
    setTimeout(() => {
      if (btn.firstChild) btn.firstChild.textContent = lb;
      btn.title = "Problem melden";
    }, 2600);
}
