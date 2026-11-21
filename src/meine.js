/* «Meine»: eigene Levels und angefangene Spiele an einem Ort – spielen, weiterspielen, umbenennen, löschen.
   Angefangene Spiele speichern sich von selbst (beim Wechseln des Levels und beim Verlassen der Seite). */
import { auslagern, einlagern } from "./bildspeicher.js";
import { say } from "./ui.js";
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const clock = g => {
  const m = (g.start || 0) + (g.round || 0);
  return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
};
const day = iso => {
  try {
    return (
      new Date(iso).toLocaleDateString("de-CH", { day: "numeric", month: "numeric" }) +
      " " +
      new Date(iso).toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" })
    );
  } catch (e) {
    return "";
  }
};
/* api: kind, customs() → [{i,name}], load(i), rename(i,name), del(i), add(), snapshot(), apply(game), busy() → Spiel läuft (Runde > 0, nicht fertig), text() */
export function meine(api) {
  const KEY = "av-meine-" + api.kind;
  const read = () => {
    try {
      const a = JSON.parse(localStorage.getItem(KEY) || "[]");
      a.forEach(s => {
        if (s && s.game && typeof s.game.text === "string") s.game.text = einlagern(s.game.text);
      });
      return a;
    } catch (e) {
      return [];
    }
  };
  const write = a => {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify(
          a
            .slice(0, 30)
            .map(s => (s && s.game && typeof s.game.text === "string" ? { ...s, game: { ...s.game, text: auslagern(s.game.text) } } : s))
        )
      );
    } catch (e) {
      /* voll */
    }
  };
  function autosave() {
    if (!api.busy()) return;
    const g = api.snapshot();
    if (!g || !g.text) return;
    const a = read().filter(s => s.game.text !== g.text);
    a.unshift({ when: new Date().toISOString(), game: g });
    write(a);
    if (open) render();
  }
  function forget(text) {
    write(read().filter(s => s.game.text !== text));
    if (open) render();
  }
  function offer() {
    const t = api.text(),
      s = read().find(x => x.game.text === t);
    if (!s || api.busy()) return;
    say(`Hier habt ihr schon gespielt (bis ${clock(s.game)}).`, "", [
      [
        "Weiterspielen",
        () => {
          api.apply(s.game);
          say("Weiter geht's!", "good");
        }
      ],
      [
        "Neu beginnen",
        () => {
          forget(t);
          say("Neu beginnen.", "");
        }
      ]
    ]);
  }
  let open = false,
    sure = null,
    more = 20,
    filt = "";
  const gemeldet = new Set();
  const SA = api.sammlung || null;
  function alle() {
    if (!SA) return "";
    const st = SA.state(),
      pend = SA.pending(),
      list = SA.list().filter(a => !filt || (a.name + " " + (a.autor || "")).toLowerCase().includes(filt.toLowerCase()));
    const stat =
      st === "offline"
        ? `offline${pend ? ` · ${pend} warten aufs Hochladen` : ""}`
        : st === "ok"
          ? pend
            ? "lädt hoch …"
            : "online ✓"
          : "verbinde …";
    return `<div class="mrow mt"><b>Alle Karten</b><span class="meta">${stat}</span><button type="button" class="small" data-m="aload" aria-label="Neu laden">⟳</button></div>
      <div class="mrow"><label class="meta">Dein Name <input type="text" id="mautor" maxlength="40" value="${esc(autorName())}" placeholder="freiwillig"></label><input type="search" id="mfilt" value="${esc(filt)}" placeholder="suchen" aria-label="Karten suchen"></div>
      ${
        list.length
          ? list
              .slice(0, more)
              .map(
                a =>
                  `<div class="mrow" data-id="${esc(a.id)}"><span class="mn">${a.empfohlen ? `<span class="star" title="Empfohlen">★</span> ` : ""}${a.mine ? "✎ " : ""}${esc(a.name)}</span><span class="meta">${esc(a.autor || "")} ${day(a.geaendert)}</span><button type="button" class="small" data-m="aplay">▶ Spielen</button>${api.shareKarte ? `<button type="button" class="small" data-m="aqr" title="Per QR-Code auf ein anderes Gerät">QR</button>` : ""}${a.mine ? "" : `<button type="button" class="small melden" data-m="amelden" title="Diese Karte ist nicht in Ordnung">${sure === "m" + a.id ? "Wirklich melden?" : gemeldet.has(a.id) ? "gemeldet ✓" : "⚑ melden"}</button>`}</div>`
              )
              .join("") +
            (list.length > more ? `<div class="mrow"><button type="button" class="small" data-m="anext">mehr zeigen</button></div>` : "")
          : `<div class="meta">${st === "offline" ? "Ohne Internet sind nur die eigenen Karten da." : "Noch keine Karten. Baut die erste!"}</div>`
      }`;
  }
  const autorName = () => (api.autor ? api.autor.get() : "");
  const box = () => {
    let b = $("meine");
    if (!b) {
      b = document.createElement("div");
      b.id = "meine";
      b.className = "meine box";
      const hd = $("levels").closest("header") || $("levels");
      hd.after(b);
    }
    return b;
  };
  function render() {
    const b = box();
    b.hidden = !open;
    if (!open) return;
    const own = api.customs(),
      saves = read();
    b.innerHTML = `<div class="mhead"><b>Meine</b><span class="meta">${SA ? "eigene Karten gehen in die Sammlung für alle" : "bleibt auf diesem Gerät"}</span>${$("solosave") ? `<button type="button" class="small" data-m="file" title="Spielstand als Datei sichern">⤓ Datei</button><button type="button" class="small" data-m="fload" title="Spielstand aus Datei laden">⤒ Laden</button>` : ""}<button type="button" class="small" data-m="close" aria-label="Schliessen">✕</button></div>
      <div class="mrow mt"><b>Eigene ${api.kind === "welt" ? "Welten" : "Levels"}</b><button type="button" class="small" data-m="add">+ Neu</button></div>
      ${own.length ? own.map(o => `<div class="mrow" data-i="${o.i}"><span class="mn">✎ ${esc(o.name)}</span><button type="button" class="small" data-m="play">▶ Spielen</button>${api.edit ? `<button type="button" class="small" data-m="edit">✎ Bauen</button>` : ""}${api.share ? `<button type="button" class="small" data-m="qr" title="Per QR-Code auf ein anderes Gerät">QR teilen</button>` : ""}<button type="button" class="small" data-m="ren" aria-label="Umbenennen">Name</button><button type="button" class="small" data-m="del" aria-label="Löschen">${sure === "o" + o.i ? "Wirklich?" : "🗑"}</button></div>`).join("") : `<div class="meta">Noch keine. Mit «✎ Bauen» anfangen.</div>`}
      ${alle()}
      <div class="mrow mt"><b>Angefangene Spiele</b></div>
      ${saves.length ? saves.map((s, k) => `<div class="mrow" data-k="${k}"><span class="mn">${esc(s.game.name || "Spiel")} · ${clock(s.game)}</span><span class="meta">${day(s.when)}</span><button type="button" class="small" data-m="go">▶ Weiter</button><button type="button" class="small" data-m="sdel" aria-label="Löschen">${sure === "s" + k ? "Wirklich?" : "🗑"}</button></div>`).join("") : `<div class="meta">Keine. Ein Spiel speichert sich von selbst, wenn ihr mittendrin aufhört.</div>`}`;
    const ma = b.querySelector("#mautor");
    if (ma)
      ma.onchange = () => {
        api.autor.set(ma.value.trim());
      };
    const mf = b.querySelector("#mfilt");
    if (mf)
      mf.oninput = () => {
        filt = mf.value;
        const pos = mf.selectionStart;
        render();
        const n = b.querySelector("#mfilt");
        n.focus();
        try {
          n.setSelectionRange(pos, pos);
        } catch (e) {
          /* */
        }
      };
    b.querySelectorAll("[data-m]").forEach(
      btn =>
        (btn.onclick = () => {
          const m = btn.dataset.m,
            row = btn.closest(".mrow"),
            i = row && row.dataset.i != null ? +row.dataset.i : null,
            k = row && row.dataset.k != null ? +row.dataset.k : null;
          if (m === "close") {
            open = false;
            render();
            return;
          }
          if (m === "file") {
            $("solosave").click();
            return;
          }
          if (m === "fload") {
            $("soloload").click();
            return;
          }
          if (m === "add") {
            autosave();
            api.add();
            render();
            return;
          }
          if (m === "play") {
            autosave();
            api.load(i);
            render();
            return;
          }
          if (m === "qr") {
            api.share(i);
            return;
          }
          if (m === "aqr") {
            const a = SA && SA.list().find(x => x.id === row.dataset.id);
            api.shareKarte(row.dataset.id, a ? a.name : "");
            return;
          }
          if (m === "edit") {
            autosave();
            api.edit(i);
            open = false;
            render();
            return;
          }
          if (m === "aplay") {
            const id = row.dataset.id;
            autosave();
            btn.textContent = "…";
            SA.play(id).then(ok => {
              if (!ok) say("Die Karte lässt sich gerade nicht laden. Ist das Internet da?", "bad");
              open = false;
              render();
            });
            return;
          }
          if (m === "amelden") {
            const id = row.dataset.id;
            if (gemeldet.has(id)) return;
            if (sure !== "m" + id) {
              sure = "m" + id;
              render();
              setTimeout(() => {
                if (sure === "m" + id) {
                  sure = null;
                  render();
                }
              }, 4000);
              return;
            }
            sure = null;
            SA.melden(id, "")
              .then(() => {
                gemeldet.add(id);
                say("Danke! Die Karte wird angeschaut.", "good");
                render();
              })
              .catch(() => say("Melden geht gerade nicht. Ist das Internet da?", "bad"));
            return;
          }
          if (m === "anext") {
            more += 20;
            render();
            return;
          }
          if (m === "aload") {
            SA.refresh();
            return;
          }
          if (m === "ren") {
            const sp = row.querySelector(".mn"),
              old = own.find(o => o.i === i).name;
            sp.innerHTML = `<input type="text" value="${esc(old)}" aria-label="Neuer Name">`;
            const inp = sp.querySelector("input");
            inp.focus();
            inp.select();
            const done = () => {
              const v = inp.value.trim();
              if (v && v !== old) api.rename(i, v);
              render();
            };
            inp.onkeydown = e => {
              if (e.key === "Enter") done();
              if (e.key === "Escape") render();
            };
            inp.onblur = done;
            btn.textContent = "OK";
            btn.onclick = done;
            return;
          }
          if (m === "del") {
            if (sure !== "o" + i) {
              sure = "o" + i;
              render();
              setTimeout(() => {
                if (sure === "o" + i) {
                  sure = null;
                  render();
                }
              }, 3500);
              return;
            }
            sure = null;
            api.del(i);
            render();
            return;
          }
          if (m === "go") {
            const s = saves[k];
            if (!s) return;
            autosave();
            api.apply(s.game);
            say(`Weiter bei ${clock(s.game)}.`, "good");
            render();
            return;
          }
          if (m === "sdel") {
            if (sure !== "s" + k) {
              sure = "s" + k;
              render();
              setTimeout(() => {
                if (sure === "s" + k) {
                  sure = null;
                  render();
                }
              }, 3500);
              return;
            }
            sure = null;
            const a = read();
            a.splice(k, 1);
            write(a);
            render();
          }
        })
    );
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") autosave();
  });
  window.addEventListener("pagehide", autosave);
  return {
    toggle() {
      open = !open;
      sure = null;
      render();
    },
    autosave,
    offer,
    forget,
    render: () => {
      if (open) render();
    }
  };
}
