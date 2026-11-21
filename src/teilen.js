/* Eigenes Level per QR-Code teilen.
   Der QR-Code enthält die Adresse des Spiel-Servers im WLAN und das Level selbst (gepackt), z.B.
   http://192.168.1.20:8080/welt?level=z… – oder bei Karten aus der Online-Sammlung nur deren Nummer (?karte=…).
   Das andere Gerät öffnet die Adresse, das Level landet bei «Meine» und startet. */
import qrcode from "qrcode-generator";
import { say } from "./ui.js";

const b64u = bytes => {
  let s = "";
  bytes.forEach(b => {
    s += String.fromCharCode(b);
  });
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const unb64u = t => {
  const s = atob(t.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, c => c.charCodeAt(0));
};
async function pipe(bytes, stream) {
  const r = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await r.arrayBuffer());
}
export async function packen(text) {
  const raw = new TextEncoder().encode(text);
  try {
    if (typeof CompressionStream !== "undefined") return "z" + b64u(await pipe(raw, new CompressionStream("deflate-raw")));
  } catch (e) {
    /* ohne Packen */
  }
  return "t" + b64u(raw);
}
export async function auspacken(code) {
  if (!code) return null;
  const k = code[0],
    data = unb64u(code.slice(1));
  if (k === "z") return new TextDecoder().decode(await pipe(data, new DecompressionStream("deflate-raw")));
  if (k === "t") return new TextDecoder().decode(data);
  return null;
}

/* Adresse, die andere Geräte im WLAN erreichen */
async function basis() {
  if (!location.protocol.startsWith("http")) return null;
  try {
    const p = await (await fetch("/ping", { cache: "no-store" })).json();
    const a = (p.addresses || [])[0];
    if (a) return `http://${a}${p.port === 80 ? "" : ":" + p.port}/`;
  } catch (e) {
    /* */
  }
  return location.hostname === "localhost" || location.hostname === "127.0.0.1" ? null : location.origin + "/";
}

function fenster(titel, url, hinweis) {
  let d = document.getElementById("teilendlg");
  if (d) d.remove();
  d = document.createElement("dialog");
  d.id = "teilendlg";
  d.className = "box teilen";
  let svg = "";
  try {
    const q = qrcode(0, url.length > 1200 ? "L" : "M");
    q.addData(url);
    q.make();
    svg = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  } catch (e) {
    svg = "";
  }
  d.innerHTML = `<h2>${titel}</h2>${svg ? `<div class="qrbig" role="img" aria-label="QR-Code zum Teilen">${svg}</div>` : `<p>Der QR-Code wäre zu gross.</p>`}
    <p class="meta">${hinweis}</p><div class="opts"><button type="button" class="small" id="teilenCopy">Adresse kopieren</button><button type="button" class="go" id="teilenOk">Fertig</button></div>`;
  document.body.appendChild(d);
  d.querySelector("#teilenOk").onclick = () => {
    d.close();
    d.remove();
  };
  d.querySelector("#teilenCopy").onclick = () => {
    try {
      navigator.clipboard.writeText(url);
      say("Adresse kopiert.", "good");
    } catch (e) {
      /* */
    }
  };
  try {
    d.showModal();
  } catch (e) {
    d.setAttribute("open", "");
  }
}
const NOSERVER =
  "Teilen per QR-Code geht, wenn das Spiel über den Server läuft (Startseite → Mehrspiel). Dann sind alle Geräte im gleichen WLAN.";
/* eigenes Level (Text) teilen */
export async function teilenLevel(kind, text) {
  const b = await basis();
  if (!b) {
    say(NOSERVER, "bad");
    return;
  }
  const url = `${b}${kind}/allein?level=${await packen(text)}`,
    name = (text.match(/^name:\s*(.*)$/m) || [, "Level"])[1];
  if (url.length > 2900) {
    say("Diese Welt ist zu gross für einen QR-Code. Teilt sie über «Alle Karten» (online).", "bad");
    return;
  }
  fenster(
    `«${name}» teilen`,
    url,
    "Mit dem anderen Gerät scannen (gleiches WLAN). Das Level öffnet sich dort und liegt danach bei «Meine»."
  );
}
/* Karte aus der Online-Sammlung teilen (kurzer Code) */
export async function teilenKarte(kind, id, name) {
  const b = await basis();
  if (!b) {
    say(NOSERVER, "bad");
    return;
  }
  fenster(
    `«${name || "Karte"}» teilen`,
    `${b}${kind}/allein?karte=${encodeURIComponent(id)}`,
    "Mit dem anderen Gerät scannen. Die Karte kommt aus der Sammlung, dafür braucht das Gerät Internet."
  );
}
/* beim Start: geteiltes Level in der Adresse? → {text} oder {karte} */
export async function empfangen() {
  const q = new URLSearchParams(location.search),
    lv = q.get("level"),
    ka = q.get("karte");
  if (!lv && !ka) return null;
  try {
    history.replaceState(null, "", location.pathname + location.hash);
  } catch (e) {
    /* */
  }
  if (ka) return { karte: ka };
  try {
    const t = await auspacken(lv);
    return t ? { text: t } : null;
  } catch (e) {
    say("Das geteilte Level liess sich nicht lesen.", "bad");
    return null;
  }
}
