/* Wandelt jede Druckseite (.page) in eine saubere SVG um: echter Text (bearbeitbar), Kästen als Rechtecke,
   Grafiken als Gruppen, alles mit Namen (serif:id = Ebenenname in Affinity). Wird von tools/affinity.py eingespielt. */
(() => {
  const MM = 25.4 / 96;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const f = n => (Math.round(n * 100) / 100).toString();
  function col(c) { // rgb(a) → [hex, alpha]
    const m = /rgba?\(([^)]+)\)/.exec(c || ""); if (!m) return ["none", 0];
    const v = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number); const a = v.length > 3 ? v[3] : 1;
    return ["#" + v.slice(0, 3).map(x => Math.round(x).toString(16).padStart(2, "0")).join(""), a];
  }
  const fill = c => { const [h, a] = col(c); return a <= 0 ? null : `fill="${h}"${a < 1 ? ` fill-opacity="${f(a)}"` : ""}`; };
  const fam = s => s.split(",")[0].replace(/["']/g, "").trim();
  const cv = document.createElement("canvas").getContext("2d"), MET = {};
  function metrics(cs) { const k = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if (!MET[k]) { cv.font = k; const m = cv.measureText("Hg"); MET[k] = [m.fontBoundingBoxAscent, m.fontBoundingBoxDescent]; } return MET[k]; }
  const short = s => (s || "").replace(/\s+/g, " ").trim().slice(0, 42);

  window.__pageToSVG = function (pageEl, pageNo) {
    const P = pageEl.getBoundingClientRect(), ox = P.left, oy = P.top;
    let uid = 0; const used = new Set(), graphics = [];
    const nameAttr = s => { let b = short(s) || "Element", n = b, k = 2; while (used.has(n)) n = b + " " + k++; used.add(n);
      return ` id="e${++uid}" serif:id="${esc(n)}"`; };

    function textLines(node, cs) {
      const out = [], re = /\S+/g, r = document.createRange(), lines = []; let m;
      while ((m = re.exec(node.data))) { r.setStart(node, m.index); r.setEnd(node, m.index + m[0].length);
        const rs = r.getClientRects(); if (!rs.length) continue;
        let parts = [[rs[0], m[0]]];
        if (rs.length > 1) { parts = []; let cur = null; // Wort über zwei Zeilen (Trennstrich): Zeichen für Zeichen aufteilen
          for (let k = 0; k < m[0].length; k++) { r.setStart(node, m.index + k); r.setEnd(node, m.index + k + 1); const c = r.getClientRects()[0]; if (!c) continue;
            if (cur && Math.abs(cur[0].top - c.top) < 2) cur[1] += m[0][k]; else { cur = [c, m[0][k]]; parts.push(cur); } } }
        for (const [q, w] of parts) { if (q.width === 0 && q.height === 0) continue;
          const key = Math.round(q.top); let L = lines.find(l => Math.abs(l.key - key) < 2);
          if (!L) { L = { key, top: q.top, h: q.height, left: q.left, words: [] }; lines.push(L); }
          L.left = Math.min(L.left, q.left); L.words.push([q.left, w]); } }
      const [asc, desc] = metrics(cs), F = fill(cs.color) || 'fill="#000"';
      const tt = cs.textTransform, ls = parseFloat(cs.letterSpacing) || 0;
      for (const L of lines) { L.words.sort((a, b) => a[0] - b[0]);
        let t = L.words.map(w => w[1]).join(" "); if (tt === "uppercase") t = t.toUpperCase();
        const base = L.top + (L.h - (asc + desc)) / 2 + asc;
        out.push(`<text x="${f(L.left - ox)}" y="${f(base - oy)}" font-family="${esc(fam(cs.fontFamily))}" font-size="${f(parseFloat(cs.fontSize))}"${+cs.fontWeight >= 600 ? ' font-weight="700"' : ""}${cs.fontStyle === "italic" ? ' font-style="italic"' : ""}${ls ? ` letter-spacing="${f(ls)}"` : ""} ${F} xml:space="preserve">${esc(t)}</text>`); }
      return out;
    }

    function boxShapes(el, cs, R) {
      const out = [], x = R.left - ox, y = R.top - oy, w = R.width, h = R.height;
      if (w <= 0 || h <= 0) return out;
      let rx = cs.borderTopLeftRadius; rx = rx.endsWith("%") ? Math.min(w, h) * parseFloat(rx) / 100 : parseFloat(rx) || 0; rx = Math.min(rx, w / 2, h / 2);
      // Leuchtstift-Hintergrund (Titel)
      if (/linear-gradient/.test(cs.backgroundImage)) {
        for (const q of el.getClientRects()) out.push(`<rect x="${f(q.left - ox)}" y="${f(q.top - oy + q.height * .6)}" width="${f(q.width)}" height="${f(q.height * .32)}" fill="#ffd23a" fill-opacity="0.75"/>`);
      }
      const bg = fill(cs.backgroundColor);
      const S = ["Top", "Right", "Bottom", "Left"].map(s => ({ w: parseFloat(cs["border" + s + "Width"]) || 0, st: cs["border" + s + "Style"], c: cs["border" + s + "Color"] }));
      const vis = S.map(s => s.w > 0 && s.st !== "none" && s.st !== "hidden" && col(s.c)[1] > 0);
      const dash = s => s.st === "dashed" ? ` stroke-dasharray="${f(s.w * 3)} ${f(s.w * 2)}"` : s.st === "dotted" ? ` stroke-dasharray="${f(s.w)} ${f(s.w * 1.6)}" stroke-linecap="round"` : "";
      const stroke = s => { const [hx, a] = col(s.c); return `stroke="${hx}"${a < 1 ? ` stroke-opacity="${f(a)}"` : ""} stroke-width="${f(s.w)}"${dash(s)}`; };
      const same = vis.every(v => v) && S.every(s => s.w === S[0].w && s.st === S[0].st && s.c === S[0].c);
      if (same) { const b = S[0].w;
        out.push(`<rect x="${f(x + b / 2)}" y="${f(y + b / 2)}" width="${f(w - b)}" height="${f(h - b)}"${rx ? ` rx="${f(Math.max(0, rx - b / 2))}"` : ""} ${bg || 'fill="none"'} ${stroke(S[0])}/>`); }
      else {
        if (bg) out.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${rx ? ` rx="${f(rx)}"` : ""} ${bg}/>`);
        const seg = [[x, y, x + w, y], [x + w, y, x + w, y + h], [x, y + h, x + w, y + h], [x, y, x, y + h]];
        S.forEach((s, i) => { if (!vis[i]) return; const [a, b, c, d] = seg[i], o = s.w / 2, dx = i === 1 ? -o : i === 3 ? o : 0, dy = i === 0 ? o : i === 2 ? -o : 0;
          out.push(`<line x1="${f(a + dx)}" y1="${f(b + dy)}" x2="${f(c + dx)}" y2="${f(d + dy)}" ${stroke(s)}/>`); });
      }
      return out;
    }

    function graphicName(svg) {
      const box = svg.closest(".box,.card"), tr = svg.closest("tr");
      if (tr) { const c = [...tr.cells].filter(td => !td.querySelector("svg")).map(td => td.textContent.trim()).find(Boolean); if (c) return short(c); }
      if (box) { const h = box.querySelector("h3,h2"); if (h) return short(h.textContent); const b = box.querySelector("b"); if (b) return short(b.textContent); }
      const h1 = pageEl.querySelector("header h1"); return short((h1 ? h1.textContent : "Seite " + pageNo) + " Bild");
    }

    function embed(svg) {
      const R = svg.getBoundingClientRect(); if (R.width < 1 || R.height < 1) return [];
      const n = ++uid, cl = svg.cloneNode(true), so = svg.querySelectorAll("*"), sc = cl.querySelectorAll("*");
      so.forEach((e, i) => { const c = sc[i];
        if (e.tagName === "text" || e.tagName === "tspan" || e.hasAttribute("class")) { const s = getComputedStyle(e);
          if (e.tagName === "text" || e.tagName === "tspan") { c.setAttribute("font-family", fam(s.fontFamily)); c.setAttribute("font-size", f(parseFloat(s.fontSize))); if (+s.fontWeight >= 600) c.setAttribute("font-weight", "700"); }
          if (!e.hasAttribute("fill") && s.fill && s.fill !== "none") { const [h, a] = col(s.fill); if (a > 0) c.setAttribute("fill", h); }
          c.removeAttribute("class"); }
        if (getComputedStyle(e).display === "none") c.remove(); });
      // ids eindeutig machen
      const ids = [...cl.querySelectorAll("[id]")].map(e => e.id); let inner = cl.innerHTML;
      for (const id of ids) { const nid = `g${n}_${id}`; inner = inner.split(`id="${id}"`).join(`id="${nid}"`).split(`url(#${id})`).join(`url(#${nid})`).split(`href="#${id}"`).join(`href="#${nid}"`); }
      const vb = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width ? svg.viewBox.baseVal : { x: 0, y: 0, width: R.width, height: R.height };
      const s = Math.min(R.width / vb.width, R.height / vb.height), tx = R.left - ox + (R.width - vb.width * s) / 2 - vb.x * s, ty = R.top - oy + (R.height - vb.height * s) / 2 - vb.y * s;
      let clip = false; try { const bb = svg.getBBox(); clip = bb.x < vb.x - .5 || bb.y < vb.y - .5 || bb.x + bb.width > vb.x + vb.width + .5 || bb.y + bb.height > vb.y + vb.height + .5; } catch (e) { clip = true; }
      const name = graphicName(svg);
      const cdef = clip ? `<clipPath id="clip${n}"><rect x="${f(vb.x)}" y="${f(vb.y)}" width="${f(vb.width)}" height="${f(vb.height)}"/></clipPath>` : "";
      graphics.push({ name, wmm: R.width * MM, hmm: R.height * MM, vb: `${vb.x} ${vb.y} ${vb.width} ${vb.height}`, inner: cl.innerHTML });
      return [`<g${nameAttr("Grafik: " + name)} transform="translate(${f(tx)} ${f(ty)}) scale(${f(s * 10000) / 10000})"${clip ? ` clip-path="url(#clip${n})"` : ""}>${cdef}${inner}</g>`];
    }

    function walk(el) {
      const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") return [];
      if (el instanceof SVGSVGElement) return embed(el);
      const R = el.getBoundingClientRect(), shapes = boxShapes(el, cs, R), kids = [];
      for (const ch of el.childNodes) {
        if (ch.nodeType === 3) { const t = textLines(ch, cs); if (t.length) kids.push(t.length > 1 ? `<g${nameAttr("Text: " + ch.data)}>${t.join("")}</g>` : t[0].replace("<text", `<text${nameAttr(ch.data)}`)); }
        else if (ch.nodeType === 1) kids.push(...walk(ch));
      }
      const cls = el.classList, named = el.tagName === "SECTION" || el.tagName === "HEADER" || el.tagName === "TABLE" || el.tagName === "TR" || cls.contains("box") || cls.contains("card") || cls.contains("step") || cls.contains("tip") || cls.contains("foot") || cls.contains("chip") || cls.contains("n") || cls.contains("dot");
      if (!shapes.length && !named) return kids;
      if (!shapes.length && kids.length <= 1) return kids;
      const label = el.tagName === "HEADER" ? "Titel" : el.tagName === "TABLE" ? "Tabelle" : cls.contains("foot") ? "Fusszeile" : cls.contains("tip") ? "Tipp" : cls.contains("dot") ? "Punkt" : cls.contains("n") ? "Nummer " + el.textContent.trim() :
        (cls.contains("box") || cls.contains("card") ? "Kasten: " : el.tagName === "TR" ? "Zeile: " : cls.contains("step") ? "Schritt: " : "") + (el.querySelector("h3,h2,b,th") || el).textContent;
      return [`<g${nameAttr(label)}>${shapes.join("")}${kids.join("")}</g>`];
    }

    const body = walk(pageEl);
    const W = P.width, H = P.height;
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:serif="http://www.serif.com/" width="${f(W * MM)}mm" height="${f(H * MM)}mm" viewBox="0 0 ${f(W)} ${f(H)}">
<!-- Aneinander vorbei · Seite ${pageNo}. Schriften: Patrick Hand, Atkinson Hyperlegible (Ordner Schriften). 1 Einheit = 1/96 Zoll. -->
${body.join("\n")}
</svg>`;
    return { svg, graphics };
  };
})();
