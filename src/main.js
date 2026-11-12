/* Aneinander vorbei · neue Engine (Schritt 1): Startseite und Weiche zu den Spielarten. Läuft offline aus einer Datei. */
import "./style.css";
import "./bau.css";
import * as Strasse from "./modes/strasse.js";
import * as Welt from "./modes/welt.js";

const root = document.getElementById("app");
const store = { get(k, d) { try { const v = localStorage.getItem("av5-" + k); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem("av5-" + k, v); } catch (e) {} } };
export const options = { verkehr: store.get("verkehr", "1") === "1" };

function startPage() {
  document.title = "Aneinander vorbei";
  const go = (k) => `#${k}`;
  const DRUCK = [["1 Spielheft Eine Strasse.pdf", "Spielheft Strasse"], ["2 Spielheft Kachelwelt.pdf", "Spielheft Kachelwelt"], ["3 Fahrzeuge und Karten zum Ausschneiden.pdf", "Fahrzeuge und Karten"], ["4 Bastelbogen zum Falten.pdf", "Bastelbogen"], ["5 Kachel-Sortiment.pdf", "Kachel-Sortiment"]];
  root.innerHTML = `
  <header class="bar"><h1>Aneinander vorbei</h1><span class="meta">Alle Pläne gemeinsam durchbringen.</span></header>
  <div class="doors">
    <section class="door box"><h2>Einzelspiel</h2><p class="meta">Ein Gerät für alle. Ihr sprecht euch ab und gebt das Gerät weiter.</p>
      <div class="opts"><a class="btnlink" href="${go("strasse")}">Eine Strasse</a><a class="btnlink" href="${go("welt")}">Die Kachelwelt</a></div>
      <p class="meta" style="margin-top:12px">Allein: mit Töff, Taxi und Lastwagen Aufträge durch Seebach fahren.</p>
      <div class="opts"><a class="btnlink" href="${go("auftrag")}">Aufträge</a></div></section>
    <section class="door box"><h2>Mehrspiel</h2>
      <div id="multi"><p class="meta">Jedes Kind mit eigenem Gerät, im gleichen WLAN. Dafür auf dem Gerät der Spielleitung «Spiel starten» doppelklicken. Dann öffnet sich diese Seite mit dem Mehrspiel.</p></div></section>
    <section class="door box"><h2>Analog spielen</h2><p class="meta">Ohne Gerät, auf Papier: Spielhefte, Fahrzeuge und Bastelbogen zum Ausdrucken (A4, doppelseitig). Die Karten sind die gleichen wie im Spiel.</p>
      <div class="opts">${DRUCK.map(([f, t]) => `<a class="btnlink" target="_blank" rel="noopener" href="${"Druckvorlagen/" + encodeURIComponent(f)}">${t}</a>`).join("")}</div>
      <p class="meta" style="margin-top:8px">Die PDFs liegen im Ordner «Druckvorlagen» neben dem Spiel.</p></section>
  </div>
  <div class="opts"><button type="button" id="optVerkehr" class="small" aria-pressed="${options.verkehr}">Verkehr in der Kachelwelt: ${options.verkehr ? "an" : "aus"}</button></div>`;
  if (location.protocol.startsWith("http")) fetch("/ping", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(p => { if (!p || !p.ok) return;
    const pp = p.port === 80 ? "" : ":" + p.port, ad = (p.addresses || [])[0];
    document.querySelectorAll('a.btnlink[href^="#"]').forEach(a => a.setAttribute("href", "/" + a.getAttribute("href").slice(1) + "/allein"));
    document.getElementById("multi").innerHTML = `<p class="meta">Dieses Gerät leitet das Spiel. Nach dem Start erscheint ein QR-Code für die anderen Geräte.</p>
      <div class="opts"><a class="btnlink" href="/strasse/leitung">Eine Strasse</a><a class="btnlink" href="/welt/leitung">Die Kachelwelt</a></div>
      <p class="meta" style="margin-top:12px">Gemeinsam eine Welt bauen, alle zusammen oder in Teilen:</p>
      <div class="opts"><a class="btnlink" href="/bauen-strasse/leitung">Strasse bauen</a><a class="btnlink" href="/bauen/leitung">Kachelwelt bauen</a></div>
      <p class="meta">Auf einem anderen Gerät mitspielen: <a href="/strasse">Strasse</a> · <a href="/welt">Kachelwelt</a> · mitbauen: <a href="/bauen-strasse">Strasse</a>, <a href="/bauen">Kachelwelt</a>${ad ? ` (Adresse ${ad}${pp})` : ""}</p>`; }).catch(() => {});
  const b = document.getElementById("optVerkehr");
  b.onclick = () => { options.verkehr = !options.verkehr; store.set("verkehr", options.verkehr ? "1" : "0"); b.textContent = "Verkehr in der Kachelwelt: " + (options.verkehr ? "an" : "aus"); b.setAttribute("aria-pressed", options.verkehr); };
}
function route() {
  const m = location.pathname.replace(/\/+$/, "").match(/\/(strasse|welt|auftrag|bauen|bauen-strasse)(\/leitung|\/allein)?$/);
  const r = m ? m[1] : location.hash.slice(1);
  if (r === "strasse") { document.title = "Aneinander vorbei · Eine Strasse"; Strasse.start(root); }
  else if (r === "welt") { document.title = "Aneinander vorbei · Kachelwelt"; Welt.start(root, options); }
  else if (r === "bauen-strasse") { document.title = "Aneinander vorbei · Gemeinsam bauen"; Strasse.start(root, { bauen: true }); }
  else if (r === "bauen") { document.title = "Aneinander vorbei · Gemeinsam bauen"; Welt.start(root, { ...options, bauen: true }); }
  else if (r === "auftrag") { document.title = "Aneinander vorbei · Aufträge"; Welt.start(root, { ...options, auftrag: true }); }
  else startPage();
  window.scrollTo(0, 0);
}
addEventListener("hashchange", () => location.reload()); route();
