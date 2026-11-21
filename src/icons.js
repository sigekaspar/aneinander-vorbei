/* Eigene, handgezeichnete Symbole statt Emoji.
   Ein Wächter ersetzt bekannte Emoji in Knöpfen, Menüs und Hinweisen durch kleine Strichzeichnungen
   (24 × 24, Stiftstrich in der Textfarbe, leicht zittrig wie mit Bleistift). In der Karte (SVG) bleibt alles, wie es ist. */
const S = 'stroke="currentColor" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';
const F = c => `fill="${c}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"`;
const P = {
  "🗂": `<path ${F("#ffe39a")} d="M3 7.5l.2 11.3 17.6-.2-.3-9.8-8.4.1-1.9-2.2H3.3z"/><path ${S} d="M3.4 10.6l17-.2"/>`,
  "📁": `<path ${F("#ffe39a")} d="M2.8 6.6h6.4l2 2.3h9.9l-.3 10.4H3z"/>`,
  "🔍": `<circle ${S} cx="10" cy="10" r="5.8"/><path ${S} d="M14.4 14.6l5.8 5.6"/><path ${S} d="M7.6 8.4c.6-1 1.5-1.5 2.6-1.5" stroke-width="1.3"/>`,
  "🔊": `<path ${F("#fff")} d="M3.5 9.4h3.6l4.6-3.9.2 13-4.7-3.8H3.6z"/><path ${S} d="M15.2 9c1.2 1.6 1.2 4.2 0 5.9M17.9 6.6c2.4 3 2.5 7.6 0 10.8"/>`,
  "🔇": `<path ${F("#fff")} d="M3.5 9.4h3.6l4.6-3.9.2 13-4.7-3.8H3.6z"/><path ${S} d="M15.4 9.5l5 5M20.3 9.4l-4.8 5.2"/>`,
  "👮": `<path ${F("#ffd23f")} d="M6.3 21c-.2-4.4 2.4-6.6 5.8-6.6s6 2.3 5.8 6.5"/><circle ${F("#fff")} cx="12" cy="9.6" r="3.6"/><path ${F("#3d6fd6")} d="M7.6 6.6c1.4-2.6 7.4-2.8 8.9 0l-.4 1.3H8z"/><path ${S} d="M17.6 15.4l3-3.4M6.4 15.4l-3-3.4"/>`,
  "💬": `<path ${F("#fff")} d="M4 5.3c5.4-.6 11.2-.6 16.2.2.6 3.1.5 6.3-.1 9.2-3.4.5-6.4.6-9 .4L6 19.3l.6-4.2c-1-.1-2-.2-2.8-.4-.5-3.1-.5-6.3.2-9.4z"/>`,
  "👆": `<path ${F("#fff")} d="M9.6 12.4V4.6c0-1.6 2.6-1.6 2.6 0v6.2l5.4.9c1.6.3 2.4 1.5 2.1 3l-1 4.9H9.9l-4-4.3c-.9-1 .4-2.5 1.6-1.6z"/>`,
  "🍕": `<path ${F("#ffcf6b")} d="M4 6.2c5.4-2.6 11-2.6 16.2 0L12.1 21z"/><path ${S} d="M4.6 7.5c5-2.2 9.8-2.2 14.9 0" stroke="#c0392b"/><circle cx="10.2" cy="10" r="1.3" fill="#d6453a"/><circle cx="14" cy="12.6" r="1.2" fill="#d6453a"/><circle cx="12" cy="16" r="1" fill="#d6453a"/>`,
  "🗑": `<path ${F("#fff")} d="M6 7.4l1 13.2h10l1.1-13.2"/><path ${S} d="M4.2 7.2h15.6M9.6 7V4.6h4.8V7M10 10.6l.3 7M14 10.6l-.3 7"/>`,
  "🏁": `<path ${S} d="M5 21V3.6"/><path ${F("#fff")} d="M5.2 4c4.4-1.6 7.4 1.6 13.8-.2l-.2 8.6c-6 1.8-9-1.4-13.6.2z"/><path fill="currentColor" d="M5.4 4.2h3.4v3.6H5.4zM12.2 4.6h3.4v3.4h-3.4zM8.8 7.8h3.4v3.6H8.8zM15.6 7.8h3.2v3.4h-3.2z"/>`,
  "⛰": `<path ${F("#e7e0cf")} d="M2.6 19.6l6.2-11.4 3.4 5.2 2.6-3.6 6.8 9.8z"/><path ${S} d="M7.1 11.4l1.7 1.3 1.6-1.2"/>`,
  "🪨": `<path ${F("#c9c4ba")} d="M4 17.6c-.8-3.6 1.2-7.6 5-9.2 3.4-1.4 7.6-.6 9.6 2.2 1.6 2.4 1.6 5.4.4 7.2-4.8.8-10 .8-15 0z"/><path ${S} d="M10 11.6c1.4.2 2.4 1 2.8 2.2" stroke-width="1.3"/>`,
  "🧽": `<path ${F("#ffe066")} d="M4 8.6l12.6-2.4 3.6 9.4-12.8 2.8z"/><circle cx="9.4" cy="11.6" r=".9" fill="currentColor"/><circle cx="13.6" cy="10.8" r=".9" fill="currentColor"/><circle cx="12.4" cy="14.4" r=".9" fill="currentColor"/>`,
  "🛤": `<path ${S} d="M8.6 2.8L6.6 21.2M15.4 2.8l2 18.4M7.6 6.4h8.8M7.2 10.6h9.6M6.8 14.8h10.4M6.4 19h11.2"/>`,
  "🛣": `<path ${F("#e9e9e9")} d="M8.6 2.8h6.8l4.8 18.4H3.8z"/><path ${S} d="M12 4.6v2.6M12 10v2.8M12 15.6v3.6" stroke-width="1.5"/>`,
  "🚸": `<path ${F("#ffd23f")} d="M12 2.8l9.4 16.8H2.6z"/><circle cx="10.2" cy="9.6" r="1.2" fill="currentColor"/><circle cx="14" cy="10.4" r="1" fill="currentColor"/><path ${S} d="M10 11.4l-.6 3.4-1.6 2.6M10.2 13.2l1.6 1.6M13.8 12l.2 3-1 2.2M14 13.4l1.4 1.4" stroke-width="1.4"/>`,
  "🚨": `<path ${F("#ef4b3a")} d="M6.4 18.6c-.2-6.4 2-9.6 5.6-9.6s5.8 3.2 5.6 9.6z"/><path ${S} d="M4.2 19h15.6M12 3.2v2.4M5.2 6.4l1.6 1.6M18.8 6.4l-1.6 1.6"/>`,
  "🚧": `<path ${F("#fff")} d="M3 7.4h18v6.4H3z"/><path fill="#ef8a1a" d="M5 7.6l3.6 6H11l-3.6-6zM12 7.6l3.6 6H18l-3.6-6z"/><path ${S} d="M6 13.8v6.4M18 13.8v6.4"/>`,
  "🚗": `<path ${F("#ef6b5a")} d="M3.2 16.2v-3.4l2.6-.6 2.2-3.8c2.6-.8 5.6-.8 8.2 0l2.4 3.8 2.2.6v3.4z"/><circle ${F("#fff")} cx="7.4" cy="16.6" r="1.9"/><circle ${F("#fff")} cx="16.6" cy="16.6" r="1.9"/><path ${S} d="M8.6 12h7" stroke-width="1.4"/>`,
  "🚕": `<path ${F("#ffd23f")} d="M3.2 16.2v-3.4l2.6-.6 2.2-3.8c2.6-.8 5.6-.8 8.2 0l2.4 3.8 2.2.6v3.4z"/><path ${F("#fff")} d="M10 6.2h4v2.2h-4z"/><circle ${F("#fff")} cx="7.4" cy="16.6" r="1.9"/><circle ${F("#fff")} cx="16.6" cy="16.6" r="1.9"/>`,
  "🚌": `<path ${F("#4fa3e6")} d="M3.4 5.8c5.6-.8 11.6-.8 17.2 0l.2 11.6H3.2z"/><path ${F("#fff")} d="M5.4 8.2h13.2v3.6H5.4z"/><circle ${F("#fff")} cx="7.6" cy="17.8" r="1.6"/><circle ${F("#fff")} cx="16.4" cy="17.8" r="1.6"/>`,
  "🚋": `<path ${S} d="M7.4 2.8l4.6 2.6 4.6-2.6"/><path ${F("#ef6b5a")} d="M4.4 6.6h15.2l.4 11.4H4z"/><path ${F("#fff")} d="M6.4 8.8h4.6v3.6H6.4zM13 8.8h4.6v3.6H13z"/><path ${S} d="M6.6 21l2-3M17.4 21l-2-3"/>`,
  "🚂": `<path ${F("#7a8a9a")} d="M3 17.2V10h9.6V6.2h6.6v11z"/><path ${F("#fff")} d="M14.4 7.8h3.2v3.2h-3.2z"/><path ${S} d="M5.6 10V5.6h3v4.4"/><circle ${F("#fff")} cx="7" cy="18.4" r="2"/><circle ${F("#fff")} cx="15.6" cy="18.4" r="2"/>`,
  "🚏": `<path ${S} d="M12 9.6V21.4M8.4 21.4h7.2"/><circle ${F("#ffd23f")} cx="12" cy="6.4" r="4"/><path ${S} d="M10.4 5.4h3.2M10.4 7.4h3.2" stroke-width="1.3"/>`,
  "🖌": `<path ${F("#ffcf6b")} d="M14.6 3.4l6 6-6.8 5.6-4.8-4.8z"/><path ${F("#ef6b5a")} d="M8.8 10.4l4.8 4.8c-1 3.2-3.6 5.4-9.8 5.6.4-6 2-9.4 5-10.4z"/>`,
  "✏": `<path ${F("#ffd23f")} d="M15.8 3.8l4.4 4.4L8.6 19.8l-5.4 1 1-5.4z"/><path ${S} d="M13.6 6l4.4 4.4M4.2 15.4l4.4 4.4"/>`,
  "🕳": `<ellipse ${F("#555")} cx="12" cy="14" rx="8.6" ry="4.4"/><path ${S} d="M5 12.4c2.6-1.4 11.2-1.6 14 0" stroke-width="1.3"/>`,
  "🔥": `<path ${F("#ff8a2a")} d="M12 21.2c-4.4 0-7-3-6.6-6.8.4-3.4 3-4.8 3.4-8.6 2.2 1.4 3 3.6 2.8 5.2 1.4-1.6 2-4.4 1.4-7.8 4 2.8 6.6 7 6 11.2-.4 3.8-3 6.8-7 6.8z"/><path ${F("#ffd23f")} d="M12.2 20.6c-1.8 0-2.8-1.2-2.6-2.8.2-1.4 1.4-2 1.6-3.6 1.6 1 2.8 2.6 2.4 4.2-.2 1.4-.6 2.2-1.4 2.2z"/>`,
  "📷": `<path ${F("#fff")} d="M3 8.2h4l1.8-2.6h6.4L17 8.2h4v11H3z"/><circle ${S} cx="12" cy="13.6" r="3.4"/>`,
  "📦": `<path ${F("#d9a86c")} d="M3.4 7.6L12 3.6l8.6 4v9.4L12 21l-8.6-4z"/><path ${S} d="M3.6 7.8L12 11.6l8.4-3.8M12 11.6V21M7.6 5.6l8.4 4"/>`,
  "👍": `<path ${F("#fff")} d="M7.6 10.6l3.8-6.6c1.6-.2 2.6.8 2.2 2.4l-.8 3.2h5.6c1.4 0 2.2 1.2 1.8 2.6l-1.8 6.6c-.3 1-1.1 1.6-2.2 1.6H7.6zM3.4 10.6h4.2v9.8H3.4z"/>`,
  "🏠": `<path ${F("#ef6b5a")} d="M2.8 11.4L12 3.6l9.2 7.8"/><path ${F("#fff")} d="M5.2 10.2v10.4h13.6V10.2"/><path ${F("#a8d0f0")} d="M10 20.6v-5.4h4v5.4"/>`,
  "🏘": `<path ${F("#fff")} d="M2.6 20.6v-8.2l4.6-4.2 4.6 4.2v8.2zM11.8 20.6V9.6l4.8-4.4 4.8 4.4v11z"/><path ${S} d="M6 20.6v-3.4h2.4v3.4M15.4 13h2.4" stroke-width="1.4"/>`,
  "🌳": `<path ${F("#7cc66a")} d="M12 3.4c3.2 0 5.4 2.4 5.2 5 2 .8 2.8 3 2 4.8-.8 2-3 2.8-5 2.4h-4.4c-2.2.4-4.4-.4-5.2-2.4-.8-1.8 0-4 2-4.8-.2-2.6 2-5 5.4-5z"/><path ${S} d="M12 13v8.2M12 16.2l-2.4-2"/>`,
  "🌲": `<path ${F("#3e9a5a")} d="M12 2.6l5.4 7.6h-2.6l4.4 6.2H5l4.4-6.2H6.8z"/><path ${S} d="M12 16.4v4.8"/>`,
  "🌊": `<path ${S} d="M2.8 9.2c2.4-2.2 4.2-2.2 6.4 0s4.2 2.2 6.4 0 4.2-2.2 6 0M2.8 14c2.4-2.2 4.2-2.2 6.4 0s4.2 2.2 6.4 0 4.2-2.2 6 0M2.8 18.8c2.4-2.2 4.2-2.2 6.4 0s4.2 2.2 6.4 0 4.2-2.2 6 0" stroke="#3a8ad0"/>`,
  "⛴": `<path ${F("#fff")} d="M2.8 14.4h18.4l-2.8 4.8H5.6z"/><path ${F("#ef6b5a")} d="M6.4 14.4V10h11.2v4.4"/><path ${S} d="M10.4 10V6.6h3.4V10"/>`,
  "⬇": `<path ${S} d="M12 3.6v14M6.2 12.2l5.8 6.4 5.8-6.4M4.6 21h14.8"/>`,
  "⚄": `<rect ${F("#fff")} x="3.6" y="3.6" width="16.8" height="16.8" rx="3.4" transform="rotate(-6 12 12)"/><circle cx="8.2" cy="8.4" r="1.4" fill="currentColor"/><circle cx="15.8" cy="7.6" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="8.2" cy="16.4" r="1.4" fill="currentColor"/><circle cx="15.8" cy="15.6" r="1.4" fill="currentColor"/>`,
  "⚠": `<path ${F("#ffd23f")} d="M12 3l9.6 17H2.4z"/><path ${S} d="M12 9.4v5.2"/><circle cx="12" cy="17.4" r="1.1" fill="currentColor"/>`
};
/* Zwei Varianten-Selektoren (Emoji-Darstellung) gleich mit ersetzen */
const KEYS = Object.keys(P).sort((a, b) => b.length - a.length);
const RE = new RegExp("(" + KEYS.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\uFE0F?", "g");
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "SELECT", "OPTION", "TITLE"]);
export function icon(e, cls = "hico") {
  const p = P[e];
  return p ? `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" filter="url(#handzitter)">${p}</svg>` : e;
}
function inSvg(n) {
  for (let p = n.parentNode; p; p = p.parentNode) {
    if (p.namespaceURI === "http://www.w3.org/2000/svg") return true;
    if (p.nodeType !== 1) break;
    if (SKIP.has(p.nodeName) || (p.classList && (p.classList.contains("noico") || p.classList.contains("hicx")))) return true;
  }
  return false;
}
function swapText(t) {
  const s = t.nodeValue;
  RE.lastIndex = 0;
  if (!RE.test(s) || inSvg(t)) return;
  RE.lastIndex = 0;
  const frag = document.createDocumentFragment();
  let last = 0,
    m;
  while ((m = RE.exec(s))) {
    if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
    const sp = document.createElement("span");
    sp.className = "hicw";
    sp.innerHTML = icon(m[1]) + `<span class="hicx">${m[1]}</span>`;
    frag.appendChild(sp);
    /* das Emoji bleibt als unsichtbarer Text da (Vorlesen, Suchen) */ last = m.index + m[0].length;
  }
  if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
  t.parentNode.replaceChild(frag, t);
}
export function iconize(root) {
  if (!root) return;
  if (root.nodeType === 3) {
    swapText(root);
    return;
  }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT),
    list = [];
  while (w.nextNode()) list.push(w.currentNode);
  list.forEach(swapText);
}
/* Wächter: neue Knöpfe und Texte werden gleich umgestellt */
export function startIcons() {
  if (typeof document === "undefined" || document.getElementById("handzitterdefs")) return;
  const d = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  d.id = "handzitterdefs";
  d.setAttribute("width", "0");
  d.setAttribute("height", "0");
  d.style.position = "absolute";
  d.innerHTML =
    '<filter id="handzitter" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="3"/><feDisplacementMap in="SourceGraphic" scale=".9"/></filter>';
  document.body.appendChild(d);
  const st = document.createElement("style");
  st.textContent =
    ".hicw{display:inline-flex;vertical-align:-.18em;line-height:1}.hico{width:1.25em;height:1.25em;overflow:visible}.hicx{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}";
  document.head.appendChild(st);
  iconize(document.body);
  let q = [];
  let pend = false;
  const mo = new MutationObserver(ms => {
    ms.forEach(m => {
      const t = m.type === "characterData" ? m.target.parentNode : m.target;
      if (!t || t.namespaceURI === "http://www.w3.org/2000/svg" || (t.closest && t.closest("svg,textarea,select"))) return;
      if (m.type === "characterData") q.push(m.target);
      else
        m.addedNodes.forEach(n => {
          if (n.namespaceURI !== "http://www.w3.org/2000/svg") q.push(n);
        });
    });
    if (q.length && !pend) {
      pend = true;
      requestAnimationFrame(flush);
    }
  });
  const flush = () => {
    pend = false;
    const l = q;
    q = [];
    mo.disconnect();
    l.forEach(n => {
      if (n.isConnected) iconize(n);
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });
}
