/* Aneinander vorbei · Einscannen (Fotos von Zeichnungen, Ausgeschnittenem und Gegenständen)
   Ablauf: Foto → mit dem Finger einkreisen → sauber ausgeschnitten (ausschneiden.js) → wenn nötig radieren oder malen → «Was ist das?» → übernehmen.
   - Gezeichnet: Papier, Licht und Schatten weg, Striche und Farben bleiben, auch bei Lücken im Umriss.
   - Ausgeschnitten: Figur aus farbigem Papier, auch auf bemaltem Papier.
   - Gegenstand: eingebaute Bilderkennung (U²-Netp, läuft ohne Internet, siehe scan-ml.js), an den Kanten im Foto nachgezogen.
   Ergebnis: PNG mit dünnem schwarzem Rand (wie ein Aufkleber). Läuft ganz im Browser. */
import { abstand, imKreis, saeubern, stuecke, trennen, weich } from "./ausschneiden.js";
const MAXW = 850,
  OUT = 380;
/* Dauer der Bilderkennung messen und auf dem Gerät merken («⚑ Problem» schickt sie mit) */
let mlZeit = "";
export function mlMerken(ms, be) {
  const t = `Bilderkennung ${(ms / 1000).toFixed(1).replace(".", ",")} s (${be === "webgl" ? "mit Grafikkarte" : "ohne Grafikkarte"})`;
  try {
    localStorage.setItem("av-bilderkennung", JSON.stringify({ ms: Math.round(ms), be, t: Date.now() }));
  } catch (e) {
    /* voll */
  }
  return t;
}
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function loadImage(file) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file),
      img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      ok(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      no(new Error("Bild"));
    };
    img.src = url;
  });
}

/* Ausschnitt des Fotos auf Arbeitsgrösse bringen. box = [links, oben, breit, hoch] in Punkten des Fotos */
function work(img, box = [0, 0, img.width, img.height]) {
  const sc = Math.min(1, MAXW / Math.max(box[2], box[3])),
    w = Math.max(8, Math.round(box[2] * sc)),
    h = Math.max(8, Math.round(box[3] * sc)),
    c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.imageSmoothingQuality = "high";
  x.drawImage(img, ...box, 0, 0, w, h);
  return { c, w, h, d: x.getImageData(0, 0, w, h).data, box };
}

/* Bilderkennung gibt eine grobe Wahrscheinlichkeit (320 Punkte breit). Hier an die Kanten im Foto angepasst (Guided Filter) und getrennt */
export function maskFromProb(W, prob, kreis, strength = 50) {
  const { w, h, d } = W,
    n = w * h,
    innen = kreis && imKreis(kreis, w, h),
    ab = kreis && abstand(innen, w, h),
    I = new Float32Array(n),
    p = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    I[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
    p[i] = !ab || ab[i] < (Math.max(w, h) * 0.03) ** 2 ? prob[i] : 0;
  }
  const r = Math.max(2, Math.round(Math.max(w, h) / 90)),
    mal = (a, b) => a.map((v, i) => v * b[i]),
    mI = weich(I, w, h, r),
    mp = weich(p, w, h, r),
    mII = weich(mal(I, I), w, h, r),
    mIp = weich(mal(I, p), w, h, r),
    A = mI.map((m, i) => (mIp[i] - m * mp[i]) / (mII[i] - m * m + 0.0008)),
    B = mp.map((m, i) => m - A[i] * mI[i]),
    mA = weich(A, w, h, r),
    mB = weich(B, w, h, r),
    t = 0.3 + strength / 250,
    m = new Uint8Array(n);
  for (let i = 0; i < n; i++) m[i] = mA[i] * I[i] + mB[i] > t ? 1 : 0;
  /* nur das grösste Stück, kleine Löcher zu */
  const S = stuecke(m, w, h),
    g = S.L.reduce((a, s, k) => (s && (!a || s.n > S.L[a].n) ? k : a), 0),
    leer = m.map((a, i) => (g && S.nr[i] === g ? 0 : 1)),
    L = stuecke(leer, w, h);
  return leer.map((a, i) => (a && L.L[L.nr[i]].n > n * 0.002 ? 0 : 1));
}

/* Ergebnis: sauber, zugeschnitten, dünner dunkler Rand. T = { maske, P } */
export function render(W, T, schere) {
  const R = saeubern(W, T, schere);
  if (!R) return null;
  const [x0, y0, x1, y1] = R.box,
    cw = x1 - x0 + 1,
    ch = y1 - y0 + 1,
    f = Math.min(1, OUT / Math.max(cw, ch)),
    sw = Math.max(4, Math.round(cw * f)),
    sh = Math.max(4, Math.round(ch * f)),
    pad = 4,
    neu = (b, h) => {
      const c = document.createElement("canvas");
      c.width = b;
      c.height = h;
      return [c, c.getContext("2d")];
    },
    [m, mx] = neu(cw, ch),
    [sil, sl] = neu(sw, sh),
    [o, ox] = neu(sw + pad * 2, sh + pad * 2);
  mx.putImageData(new ImageData(R.o, W.w, W.h), -x0, -y0);
  sl.imageSmoothingQuality = ox.imageSmoothingQuality = "high";
  sl.drawImage(m, 0, 0, sw, sh);
  sl.globalCompositeOperation = "source-in";
  sl.fillStyle = "#1d1d1d";
  sl.fillRect(0, 0, sw, sh);
  for (let a = 0; a < 16; a++) ox.drawImage(sil, pad + Math.cos((a / 8) * Math.PI) * 1.8, pad + Math.sin((a / 8) * Math.PI) * 1.8);
  ox.drawImage(m, pad, pad, sw, sh);
  return { url: o.toDataURL("image/png") };
}

/* ---------- Dialog ---------- */
const ROLES = [
  ["schmuck", "🌳", "Schmuck", "steht in der Landschaft"],
  ["fahrzeug", "🚗", "Fahrzeug", "fährt mit den Regeln der gewählten Art"],
  ["ort", "🏠", "Haus / Ort", "wird das Haus eines Orts"],
  ["hindernis", "🪨", "Hindernis", "sperrt eine Spur"]
];
/* opts: { fest: "fahrzeug" (ohne Auswahl) } oder { roles: true, vehTypes: [[key, name]], places: [name] } */
export function openScanner(onDone, opts = {}) {
  mlZeit = "";
  const dlg = document.createElement("div");
  dlg.className = "scanwrap";
  dlg.innerHTML = `<div class="scan box" role="dialog" aria-label="Einscannen">
    <div class="scanhead"><b class="hand">Einscannen</b><button type="button" class="small" data-x>Schliessen</button></div>
    <div class="seg scanmode" role="group" aria-label="Was fotografierst du?"><button type="button" data-mode="flach" aria-pressed="true">✏ Gezeichnet</button><button type="button" data-mode="schnitt" aria-pressed="false">✂ Ausgeschnitten</button><button type="button" data-mode="ding" aria-pressed="false">🧸 Gegenstand</button></div>
    <p class="meta" data-tip>Zeichnung auf hellem Papier von oben fotografieren. Schatten stören nicht.</p>
    <div class="opts"><label class="btnlink">📷 Foto aufnehmen<input type="file" accept="image/*" capture="environment" hidden data-f></label>
      <label class="btnlink">Bild wählen<input type="file" accept="image/*" hidden data-f></label></div>
    <p data-m style="margin:0"></p>
    <div class="scanprev" hidden>
      <div class="scanimg"><canvas data-cv aria-label="Foto: einkreisen, radieren, malen"></canvas><img alt="Vorschau" data-p hidden></div>
      <div class="seg scantools" role="group" aria-label="Werkzeug"><button type="button" data-t="kreis" aria-pressed="true">⭕ Einkreisen</button><button type="button" data-t="erase" aria-pressed="false">🧽 Radierer</button><button type="button" data-t="paint" aria-pressed="false">🖌 Pinsel</button><button type="button" data-t="front" aria-pressed="false" hidden>➜ Wo ist vorne?</button></div>
      <div class="frow" data-br hidden><span class="lab">Grösse</span><input type="range" min="3" max="40" value="12" data-bs aria-label="Pinselgrösse"><button type="button" class="small" data-undo>↶ Zurück</button></div>
      <label class="frow"><span class="lab">Hintergrund weg</span><input type="range" min="0" max="100" value="50" data-s></label>
      ${
        opts.roles
          ? `<div><b>Was ist das?</b><div class="scanroles">${ROLES.map(([k, ic, n, s]) => `<button type="button" class="scanrole" data-r="${k}" aria-pressed="${k === "schmuck"}"><span class="ic">${ic}</span><b>${n}</b><small>${s}</small></button>`).join("")}</div>
        <div class="frow" data-vt hidden><label for="scFor" class="lab">Für</label><select id="scFor"><option value="-1">ein neues Fahrzeug</option>${(opts.vehicles || []).map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join("")}</select>
          <select id="scVeh" aria-label="Art">${(opts.vehTypes || []).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join("")}</select><span class="meta">Grösse und Tempo kommen von der Art.</span></div>
        <div class="frow" data-pl hidden><label for="scPl" class="lab">Für den Ort</label>${(opts.places || []).length ? `<select id="scPl">${opts.places.map(n => `<option>${esc(n)}</option>`).join("")}</select>` : `<span class="meta">Zuerst einen Ort setzen (Pinsel «🏠 Ort»).</span>`}</div>
        <p class="meta" data-hi hidden>Nach «Übernehmen» auf die Strasse tippen, wo das Hindernis stehen soll.</p></div>`
          : ""
      }
      <label class="frow"><span class="lab">Name</span><input data-n placeholder="z. B. Lastwagen von Lea" maxlength="30"></label>
      <div class="opts"><button type="button" class="go" data-ok>Übernehmen</button></div></div></div>`;
  document.body.appendChild(dlg);
  const q = s => dlg.querySelector(s),
    cv = q("[data-cv]"),
    cx = cv.getContext("2d");
  let bild = null /* ganzes Foto */,
    W = null /* was gerade zu sehen ist: ganzes Foto oder Ausschnitt */,
    T = null /* { maske, P } */,
    kreis = null /* im Ausschnitt */,
    zug = null /* Kreis, der gerade gezogen wird */,
    fertig = null,
    mode = "flach",
    tool = "kreis",
    role = "schmuck",
    front = null,
    undo = [],
    prob = null,
    lauf = 0;
  const close = () => dlg.remove();
  q("[data-x]").onclick = close;
  dlg.onclick = e => {
    if (e.target === dlg) close();
  };
  const msg = t => {
    q("[data-m]").textContent = t || "";
  };
  const tips = {
    flach: "Zeichnung auf hellem Papier von oben fotografieren. Schatten stören nicht.",
    schnitt: "Ausgeschnittene Figur aus farbigem Papier flach hinlegen, am besten auf weisses Papier, und von oben fotografieren.",
    ding: "Gegenstand vor eine ruhige, helle Wand oder auf ein Tuch stellen und von vorne fotografieren. Für ein Fahrzeug: von oben fotografieren."
  };
  const setPressed = (sel, attr, v) =>
    dlg.querySelectorAll(sel).forEach(b => b.setAttribute("aria-pressed", String(b.dataset[attr] === v)));
  /* Foto: was bleibt, ist hell, der Rest blass. Beim Einkreisen das ganze Foto */
  function draw() {
    if (!W) return;
    const { w, h } = W,
      M = T?.maske;
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    cx.drawImage(W.c, 0, 0);
    if (M && kreis) {
      const id = cx.getImageData(0, 0, w, h),
        D = id.data;
      for (let i = 0; i < w * h; i++) if (!M[i]) for (let k = 0; k < 3; k++) D[i * 4 + k] = D[i * 4 + k] * 0.25 + 183;
      cx.putImageData(id, 0, 0);
    }
    if (M && kreis) {
      cx.fillStyle = "#e8414f";
      const s = Math.max(1, Math.round(w / 350));
      for (let y = 1; y < h - 1; y++)
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          if (M[i] && (!M[i - 1] || !M[i + 1] || !M[i - w] || !M[i + w])) cx.fillRect(x, y, s, s);
        }
    }
    if (zug) {
      cx.strokeStyle = "#2f6fc0";
      cx.lineWidth = Math.max(3, w / 120);
      cx.lineJoin = cx.lineCap = "round";
      cx.beginPath();
      zug.forEach(p => cx.lineTo(...p));
      cx.stroke();
    }
    const c = front != null && role === "fahrzeug" && centroid();
    if (c) {
      const L = Math.max(w, h) * 0.18,
        e = [c[0] + Math.cos(front) * L, c[1] + Math.sin(front) * L];
      cx.strokeStyle = cx.fillStyle = "#2f6fc0";
      cx.lineWidth = Math.max(3, w / 120);
      cx.beginPath();
      cx.moveTo(...c);
      cx.lineTo(...e);
      cx.stroke();
      cx.beginPath();
      cx.arc(...e, Math.max(5, w / 70), 0, 7);
      cx.fill();
    }
  }
  /* fertiges Bild darunter zeigen */
  function zeige() {
    fertig = T && render(W, T, mode === "flach" ? 0.014 : 0.005);
    const p = q("[data-p]");
    p.hidden = !fertig || !kreis;
    if (fertig) p.src = fertig.url;
    q("[data-ok]").disabled = !fertig;
    draw();
    msg(
      !fertig
        ? "Nichts gefunden. Kreise es nochmals ein oder male es mit dem Pinsel an."
        : kreis
          ? "Ist etwas zu viel oder fehlt etwas? Dann hilf mit Radierer oder Pinsel nach."
          : "Kreise mit dem Finger ein, was du ausschneiden willst."
    );
  }
  function centroid() {
    let sx = 0,
      sy = 0,
      n = 0;
    for (let i = 0; i < W.w * W.h; i++)
      if (T?.maske[i]) {
        sx += i % W.w;
        sy += (i / W.w) | 0;
        n++;
      }
    return n ? [sx / n, sy / n] : null;
  }
  async function cut() {
    if (!W) return;
    const nr = ++lauf,
      s = +q("[data-s]").value;
    msg("Einen Moment …");
    q("[data-ok]").disabled = true;
    await new Promise(r => setTimeout(r, 30));
    if (nr !== lauf) return;
    let t = null;
    try {
      t = mode !== "ding" ? trennen(W, kreis, s, mode === "schnitt") : null;
      if (!t && mode !== "flach") {
        if (!prob) {
          msg("Die Bilderkennung schaut das Foto an …");
          const t0 = performance.now(),
            V = W,
            ML = await import("./scan-ml.js"),
            p = await ML.saliency(V.c);
          mlZeit = mlMerken(performance.now() - t0, ML.backend());
          if (nr !== lauf) return;
          prob = p;
        }
        t = { maske: maskFromProb(W, prob, kreis, s), P: null };
      }
    } catch (e) {
      if (nr !== lauf) return;
      t = trennen(W, kreis, s); /* ohne Bilderkennung */
    }
    T = t;
    undo = [];
    zeige();
    if (mlZeit && mode === "ding") q("[data-m]").textContent += " · " + mlZeit;
  }
  function werkzeug(t) {
    tool = t;
    setPressed("[data-t]", "t", t);
    q("[data-br]").hidden = t !== "erase" && t !== "paint";
  }
  /* zurück zum ganzen Foto */
  function ganz() {
    W = work(bild);
    kreis = prob = T = null;
    front = null;
    werkzeug("kreis");
    draw();
  }
  /* eingekreist: diesen Teil aus dem Foto in voller Schärfe holen */
  function eingekreist(K) {
    const X = K.map(p => p[0]),
      Y = K.map(p => p[1]),
      z = W.box[2] / W.w,
      l = Math.max(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)) * 0.08,
      x0 = Math.max(0, Math.min(...X) - l),
      y0 = Math.max(0, Math.min(...Y) - l),
      x1 = Math.min(W.w, Math.max(...X) + l),
      y1 = Math.min(W.h, Math.max(...Y) + l);
    W = work(bild, [x0 * z, y0 * z, (x1 - x0) * z, (y1 - y0) * z]);
    const g = W.w / (x1 - x0);
    kreis = K.map(p => [(p[0] - x0) * g, (p[1] - y0) * g]);
    prob = T = null;
    werkzeug(role === "fahrzeug" ? "front" : "");
    draw();
    cut();
  }
  const pt = e => {
    const r = cv.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * W.w), Math.round(((e.clientY - r.top) / r.height) * W.h)];
  };
  function brush(p, on) {
    const R = Math.round((+q("[data-bs]").value * W.w) / 400);
    for (let dy = -R; dy <= R; dy++)
      for (let dx = -R; dx <= R; dx++) {
        if (dx * dx + dy * dy > R * R) continue;
        const x = p[0] + dx,
          y = p[1] + dy;
        if (x >= 0 && y >= 0 && x < W.w && y < W.h) {
          T.maske[y * W.w + x] = on ? 1 : 0;
        }
      }
  }
  let drawing = false,
    lastP = null;
  cv.style.touchAction = "none";
  cv.addEventListener("pointerdown", e => {
    if (!W) return;
    e.preventDefault();
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (er) {
      /* */
    }
    if (tool === "kreis") {
      if (kreis) ganz();
      zug = [pt(e)];
      T = null;
      return;
    }
    const p = pt(e);
    if (tool === "front") {
      const c = centroid();
      if (c) {
        front = Math.atan2(p[1] - c[1], p[0] - c[0]);
        draw();
        msg("Vorne ist markiert (blauer Pfeil).");
      }
      return;
    }
    if (!tool) return;
    T = T || { maske: new Uint8Array(W.w * W.h), P: null };
    undo.push(T.maske.slice());
    if (undo.length > 12) undo.shift();
    drawing = true;
    lastP = p;
    brush(p, tool === "paint");
    draw();
  });
  cv.addEventListener("pointermove", e => {
    if (zug) {
      zug.push(pt(e));
      draw();
      return;
    }
    if (!drawing) return;
    const p = pt(e),
      steps = Math.max(1, Math.ceil(Math.hypot(p[0] - lastP[0], p[1] - lastP[1]) / 3));
    for (let k = 1; k <= steps; k++)
      brush(
        [Math.round(lastP[0] + ((p[0] - lastP[0]) * k) / steps), Math.round(lastP[1] + ((p[1] - lastP[1]) * k) / steps)],
        tool === "paint"
      );
    lastP = p;
    draw();
  });
  ["pointerup", "pointercancel"].forEach(ev =>
    cv.addEventListener(ev, () => {
      if (zug) {
        const K = zug,
          weit = a => Math.max(...K.map(p => p[a])) - Math.min(...K.map(p => p[a]));
        zug = null;
        if (ev === "pointerup" && K.length > 5 && Math.min(weit(0), weit(1)) > W.w / 25) eingekreist(K);
        else cut();
      }
      if (drawing) {
        drawing = false;
        zeige();
      }
    })
  );
  dlg.querySelectorAll("[data-mode]").forEach(
    b =>
      (b.onclick = () => {
        mode = b.dataset.mode;
        setPressed("[data-mode]", "mode", mode);
        q("[data-tip]").textContent = tips[mode];
        cut();
      })
  );
  /* Von einem Fahrzeug aus geöffnet: Was es ist, steht schon fest, nur «Wo ist vorne?» braucht es noch */
  if (opts.fest) {
    role = opts.fest;
    q("[data-t=front]").hidden = role !== "fahrzeug";
  }
  dlg.querySelectorAll("[data-t]").forEach(
    b =>
      (b.onclick = () => {
        werkzeug(b.dataset.t);
        if (tool === "kreis" && kreis) {
          ganz();
          msg("Kreise mit dem Finger ein, was du ausschneiden willst.");
        }
        if (tool === "front") msg("Tippe auf die Vorderseite des Fahrzeugs.");
      })
  );
  const vf = q("#scFor");
  if (vf)
    vf.onchange = () => {
      q("#scVeh").hidden = +vf.value >= 0;
    };
  dlg.querySelectorAll("[data-r]").forEach(
    b =>
      (b.onclick = () => {
        role = b.dataset.r;
        setPressed("[data-r]", "r", role);
        q("[data-vt]").hidden = role !== "fahrzeug";
        q("[data-t=front]").hidden = role !== "fahrzeug";
        q("[data-pl]").hidden = role !== "ort";
        q("[data-hi]").hidden = role !== "hindernis";
        if (role === "fahrzeug" && front == null) {
          werkzeug("front");
          msg("Tippe auf die Vorderseite des Fahrzeugs.");
        }
        draw();
      })
  );
  q("[data-undo]").onclick = () => {
    if (undo.length) {
      T.maske = undo.pop();
      zeige();
    }
  };
  q("[data-s]").onchange = () => cut();
  dlg.querySelectorAll("[data-f]").forEach(
    inp =>
      (inp.onchange = async () => {
        const f = inp.files && inp.files[0];
        if (!f) return;
        try {
          const img = await loadImage(f);
          bild = img;
          q("[data-tip]").hidden = true;
          ganz();
          q(".scanprev").hidden = false;
          await cut();
        } catch (e) {
          msg("Das Bild konnte nicht geöffnet werden.");
        }
      })
  );
  q("[data-ok]").onclick = () => {
    if (!fertig) return;
    if (role === "fahrzeug" && front == null) {
      werkzeug("front");
      msg("Zuerst antippen, wo beim Fahrzeug vorne ist.");
      return;
    }
    if (role === "ort" && !q("#scPl")) {
      msg("Zuerst einen Ort setzen, dann das Bild für den Ort einscannen.");
      return;
    }
    const deg = front == null ? 0 : Math.round((front * 180) / Math.PI);
    onDone({
      url: fertig.url,
      name: q("[data-n]").value.trim(),
      role,
      veh: role === "fahrzeug" ? (q("#scVeh")?.value ?? null) : null,
      target: role === "fahrzeug" && q("#scFor") ? +q("#scFor").value : -1,
      place: role === "ort" && q("#scPl") ? q("#scPl").value : null,
      front: deg,
      mode
    });
    close();
  };
}
