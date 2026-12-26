/* Update-Prüfung: Gibt es im öffentlichen Download-Repo eine neuere Version?
   Dann erscheint auf der Startseite ein Hinweis mit dem passenden Download (Windows, Mac, Linux, Android oder Spieldatei). */
/* global __AV_VERSION__ */
import { wo } from "./adresse.js";
export const VERSION = typeof __AV_VERSION__ !== "undefined" ? __AV_VERSION__ : "lokal";
export const REPO = "sigekaspar/aneinander-vorbei-download";
const FILES = {
  win32: "Aneinander-vorbei-Windows.exe",
  "darwin-arm64": "Aneinander-vorbei-Mac-Apple-Silicon.zip",
  "darwin-x64": "Aneinander-vorbei-Mac-Intel.zip",
  linux: "Aneinander-vorbei-Linux.tar.gz",
  android: "Aneinander-vorbei-Android.apk",
  html: "Aneinander-vorbei.html"
};
const HOW = {
  win32: "Herunterladen und die alte .exe damit ersetzen.",
  darwin: "Herunterladen, entpacken und das alte Programm ersetzen.",
  linux: "Herunterladen, entpacken und das alte Programm ersetzen.",
  android: "Herunterladen und öffnen – Android installiert die neue App über die alte (Daten bleiben).",
  html: "Herunterladen und die alte Spieldatei ersetzen."
};
export function whichFile(p) {
  if (!p || !p.platform) return "html";
  if (p.platform === "darwin") return p.arch === "arm64" ? "darwin-arm64" : "darwin-x64";
  return FILES[p.platform] ? p.platform : "html";
}
export function newer(relName, mine) {
  const m = String(relName || "").match(/Bau (\d+)/);
  return !!m && /^\d+$/.test(String(mine)) && +m[1] > +mine ? +m[1] : 0;
}
export function checkUpdate(box) {
  if (!box || VERSION === "lokal" || !/^https?:|^file:/.test(wo.protocol)) return;
  let seen = null;
  try {
    seen = localStorage.getItem("av-update-weg");
  } catch (e) {
    /* egal */
  }
  const ping = location.protocol.startsWith("http")
    ? fetch("/ping", { cache: "no-store" })
        .then(r => (r.ok ? r.json() : null))
        .catch(() => null)
    : Promise.resolve(null);
  Promise.all([
    fetch(`https://api.github.com/repos/${REPO}/releases/tags/neuste`, { cache: "no-store" }).then(r => (r.ok ? r.json() : null)),
    ping
  ])
    .then(([rel, p]) => {
      const n = rel && newer(rel.name, VERSION);
      if (!n || seen === String(n) || !box.isConnected) return;
      const k = whichFile(p),
        a = (rel.assets || []).find(x => x.name === FILES[k]),
        url = a ? a.browser_download_url : rel.html_url;
      box.hidden = false;
      box.innerHTML = `<b>Neue Version da (Bau ${n}).</b> Du hast Bau ${VERSION}. <a class="btnlink" href="${url}" target="_blank" rel="noopener">⬇ Herunterladen</a> <span class="meta">${HOW[k.split("-")[0]]}</span> <button type="button" class="small" aria-label="Hinweis schliessen">✕</button>`;
      box.querySelector("button").onclick = () => {
        box.hidden = true;
        try {
          localStorage.setItem("av-update-weg", String(n));
        } catch (e) {
          /* egal */
        }
      };
    })
    .catch(() => {});
}
