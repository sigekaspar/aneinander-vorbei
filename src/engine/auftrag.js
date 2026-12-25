/* Einzelspiel «Aufträge»: allein mit Töff (Pizzas), Taxi (Fahrgäste) und Lastwagen (Pakete) durch die grosse Stadt.
   Reine Logik, ohne Zeichnen. Wird von modes/welt.js und vom Test benutzt. */
import * as WE from "./welt.js";
const { fmtTime } = WE;
/* Zeit nach Mitternacht (wie in der Kachelwelt) */
const timeAfter = (t, ref) => (t != null && ref != null && t < ref - 180 ? t + 1440 : t);

export const AUFTRAG_TEXT = `name: Aufträge in Seebach
start: 7:30
geschichte: Du arbeitest allein in Seebach. Mit dem Töff bringst du Pizzas, mit dem Taxi Fahrgäste und mit dem Lastwagen Pakete. Neue Aufträge kommen laufend dazu, manche sind ziemlich seltsam. Der graue Verkehr fährt von selbst.
hinweis: Wähle für jedes Fahrzeug ein Tempo und drücke «Los». Kommt ein Fahrzeug am Abholort an, lädt es ein und fährt zum Ziel weiter. Ist es frei, wählst du bei «Aufträge» den nächsten Auftrag.
karte: 18 13
kachel: 0 0 Berg
kachel: 1 0 Berg
kachel: 2 0 Berg
kachel: 3 0 Berg
kachel: 4 0 Berg
kachel: 5 0 Berg
kachel: 6 0 Wald
kachel: 9 0 Gleis NS
kachel: 12 0 Wasser NS
kachel: 16 0 Berg
kachel: 17 0 Berg
kachel: 0 1 Kiesweg EW tunnel
kachel: 1 1 Kiesweg EW tunnel
kachel: 2 1 Kiesweg EW
kachel: 3 1 Kiesweg EW
kachel: 4 1 Kiesweg EW bis=Gasse
kachel: 5 1 Gasse SW
kachel: 9 1 Gleis NS
kachel: 12 1 Wasser NS
kachel: 15 1 Quartierstrasse S
kachel: 16 1 Berg
kachel: 17 1 Berg
kachel: 0 2 Berg
kachel: 1 2 Berg
kachel: 2 2 Berg
kachel: 5 2 Gasse NS ausweichstelle=E bis=Dorfstrasse
kachel: 7 2 Park
kachel: 9 2 Gleis NS
kachel: 12 2 Wasser NS
kachel: 15 2 Quartierstrasse NS bis=Dorfstrasse
kachel: 17 2 Wald
kachel: 0 3 Dorfstrasse EW
kachel: 1 3 Dorfstrasse ESW quer=Quartierstrasse
kachel: 2 3 Dorfstrasse EW
kachel: 3 3 Dorfstrasse ESW quer=Quartierstrasse
kachel: 4 3 Dorfstrasse EW
kachel: 5 3 Dorfstrasse NESW
kachel: 6 3 Dorfstrasse EW
kachel: 7 3 Dorfstrasse EW
kachel: 8 3 Dorfstrasse EW
kachel: 9 3 Dorfstrasse EW bahn=NS
kachel: 10 3 Dorfstrasse EW
kachel: 11 3 Dorfstrasse EW
kachel: 12 3 Brücke EW
kachel: 13 3 Dorfstrasse EW
kachel: 14 3 Dorfstrasse EW
kachel: 15 3 Dorfstrasse NESW quer=Quartierstrasse
kachel: 16 3 Dorfstrasse EW
kachel: 17 3 Dorfstrasse EW
kachel: 0 4 Stadt
kachel: 1 4 Quartierstrasse NS
kachel: 2 4 Stadt
kachel: 3 4 Quartierstrasse NS
kachel: 4 4 Stadt
kachel: 5 4 Dorfstrasse NS
kachel: 8 4 Parkplatz
kachel: 9 4 Gleis NS
kachel: 10 4 Stadt
kachel: 11 4 Stadt
kachel: 12 4 Wasser NS
kachel: 15 4 Quartierstrasse NS
kachel: 0 5 Stadt
kachel: 1 5 Quartierstrasse NS bis=Hauptstrasse
kachel: 3 5 Quartierstrasse N
kachel: 4 5 Stadt
kachel: 5 5 Dorfstrasse NS bis=Hauptstrasse
kachel: 8 5 Wald
kachel: 9 5 Gleis NS bahnhof=Seebach
kachel: 10 5 Stadt
kachel: 11 5 Stadt
kachel: 12 5 Wasser NS
kachel: 15 5 Quartierstrasse NS bis=Hauptstrasse
kachel: 17 5 Parkplatz
kachel: 0 6 Hauptstrasse EW
kachel: 1 6 Hauptstrasse NEW stop=N quer=Quartierstrasse
kachel: 2 6 Hauptstrasse ESW quer=Quartierstrasse
kachel: 3 6 Hauptstrasse EW busspur=S
kachel: 4 6 Hauptstrasse EW busspur=S
kachel: 5 6 Hauptstrasse NEW stop=N quer=Dorfstrasse
kachel: 6 6 Hauptstrasse ESW quer=Gasse
kachel: 7 6 Hauptstrasse EW busspur=S
kachel: 8 6 Hauptstrasse EW busspur=S
kachel: 9 6 Hauptstrasse EW bahn=NS
kachel: 10 6 Hauptstrasse EW
kachel: 11 6 Hauptstrasse EW
kachel: 12 6 Brücke EW
kachel: 13 6 Hauptstrasse EW
kachel: 14 6 Hauptstrasse ESW quer=Quartierstrasse
kachel: 15 6 Hauptstrasse NEW quer=Quartierstrasse
kachel: 16 6 Hauptstrasse EW
kachel: 17 6 Hauptstrasse EW
kachel: 2 7 Quartierstrasse NS
kachel: 3 7 Stadt
kachel: 4 7 Stadt
kachel: 5 7 Stadt
kachel: 6 7 Gasse NS
kachel: 7 7 Stadt
kachel: 8 7 Stadt
kachel: 9 7 Gleis NS
kachel: 10 7 Stadt
kachel: 11 7 Stadt
kachel: 12 7 Wasser NS
kachel: 14 7 Quartierstrasse NS
kachel: 16 7 Park
kachel: 0 8 Wasser EW
kachel: 1 8 Wasser EW
kachel: 2 8 Brücke NS
kachel: 3 8 Wasser EW
kachel: 4 8 Wasser EW
kachel: 5 8 Wasser EW
kachel: 6 8 Brücke NS
kachel: 7 8 Wasser EW
kachel: 8 8 Wasser EW
kachel: 9 8 Gleis NS brücke
kachel: 10 8 Wasser EW
kachel: 11 8 Wasser EW
kachel: 12 8 Wasser NW
kachel: 13 8 Berg
kachel: 14 8 Quartierstrasse NS tunnel
kachel: 15 8 Berg
kachel: 16 8 Berg
kachel: 17 8 Berg
kachel: 2 9 Quartierstrasse NS
kachel: 3 9 Stadt
kachel: 4 9 Stadt
kachel: 5 9 Stadt
kachel: 6 9 Gasse NS bis=Quartierstrasse
kachel: 7 9 Stadt
kachel: 8 9 Stadt
kachel: 9 9 Gleis NS
kachel: 14 9 Quartierstrasse NS
kachel: 0 10 Quartierstrasse EW
kachel: 1 10 Quartierstrasse EW
kachel: 2 10 Quartierstrasse NEW veloweg=N
kachel: 3 10 Quartierstrasse EW veloweg=N
kachel: 4 10 Quartierstrasse EW veloweg=N
kachel: 5 10 Quartierstrasse EW veloweg=N
kachel: 6 10 Quartierstrasse NEW veloweg=N quer=Gasse
kachel: 7 10 Quartierstrasse EW veloweg=N
kachel: 8 10 Quartierstrasse EW veloweg=N
kachel: 9 10 Quartierstrasse EW bahn=NS
kachel: 10 10 Quartierstrasse EW
kachel: 11 10 Quartierstrasse EW
kachel: 12 10 Quartierstrasse EW
kachel: 13 10 Quartierstrasse EW
kachel: 14 10 Quartierstrasse NEW
kachel: 15 10 Quartierstrasse EW
kachel: 16 10 Quartierstrasse EW
kachel: 17 10 Quartierstrasse EW
kachel: 1 11 Park
kachel: 4 11 Parkplatz
kachel: 7 11 Wald
kachel: 9 11 Gleis NS
kachel: 11 11 Parkplatz
kachel: 15 11 Park
kachel: 17 11 Wald
kachel: 3 12 Wald
kachel: 9 12 Gleis NS
kachel: 14 12 Wald
kachel: 15 12 Wald
ort: Bauer Moser 0 3 N
ort: Bäckerei Krümel 2 3 N
ort: Lädeli 2 3 S
ort: Kirche 4 3 N
ort: Coiffeur Locke 4 3 N
ort: Pfarrhaus 6 3 N
ort: Zuhause Huber 6 3 S
ort: Schulhaus 7 3 S
ort: Turnhalle 7 3 N
ort: Parkplatz Schule 8 3 S
ort: Velogeschäft 10 3 N
ort: Café Seeblick 11 3 N
ort: Bootshaus 13 3 S
ort: Hotel Krone 14 3 N
ort: Zoo 16 3 N
ort: Bauernhof Sonnenhang 17 3 N
ort: Mühle 5 1 E
ort: Steinbruch 3 1 S
ort: Kiesgrube 4 1 S
ort: Bergbeiz 0 1 S
ort: Gärtnerei 1 4 E
ort: Tankstelle 1 5 W
ort: Grosi 3 4 W
ort: Post 5 4 W
ort: Kiosk 5 4 E
ort: Polizeiposten 5 5 E
ort: Garage 0 6 N
ort: Spital 3 6 N
ort: Rathaus 4 6 N
ort: Fabrik 7 6 N
ort: Bahnhof 8 6 N
ort: Kino 10 6 N
ort: Feuerwehr 11 6 N
ort: Rettungswache 13 6 S
ort: Werkhof 16 6 N
ort: Parkplatz Ost 17 6 N
ort: Freibad 2 7 E
ort: Zuhause Keller 2 9 W
ort: Wasserwerk 6 7 W
ort: Gemüsegarten 6 9 E
ort: Minigolf 14 7 E
ort: Altersheim 14 9 W
ort: Campingplatz 15 2 W
ort: Sternwarte 15 2 E
ort: Museum 15 4 W
ort: Bibliothek 15 5 E
ort: Pizzeria 1 10 S
ort: Kindergarten 3 10 S
ort: Parkplatz Süd 4 10 S
ort: Einkaufszentrum 7 10 N
ort: Spielplatz 8 10 S
ort: Parkplatz Stadion 11 10 S
ort: Hallenbad 12 10 N
ort: Stadion 13 10 S
ort: Zuhause Meier 16 10 N
ort: Tierheim 17 10 S
haltestelle: Westtor 3 0 6
haltestelle: Spitalplatz 3 4 6
haltestelle: Stadthaus 3 7 6
haltestelle: Bahnhofplatz 3 10 6
haltestelle: Ostend 3 16 6
haltestelle: Bergli 8 0 3
haltestelle: Lindenplatz 8 4 3
haltestelle: Schule 8 10 3
haltestelle: Seeblick 8 11 3
haltestelle: Zoo Eingang 8 16 3
haltestelle: Westend 5 0 10
haltestelle: Hallenbad 5 12 10
haltestelle: Tierheim Halt 5 16 10
linie: 3 | Westtor, Spitalplatz, Stadthaus, Bahnhofplatz, Ostend
linie: 8 | Bergli, Lindenplatz, Schule, Seeblick, Zoo Eingang
linie: 5 | Westend, Hallenbad, Tierheim Halt
zug: S3 | 7:36 | 9 0 → 9 12 | alle 40
zug: S12 | 7:56 | 9 12 → 9 0 | alle 40
verkehr: Velo | Kiosk → Bahnhof | 7:32
verkehr: Auto | Bäckerei Krümel → Kino | 7:35 | alle 20 bis 8:20
verkehr: Auto | Spital → Zoo | 7:40 | alle 20 bis 8:20
verkehr: Töff | Fabrik → Zoo | 7:45
verkehr: Auto | Kirche → Werkhof | 7:50 | alle 20 bis 8:20
verkehr: Bus | Garage → Rettungswache | 7:38 | alle 25 bis 8:20
sperrung: 4 10 7:37 7:44 seite=S unfall
fussgänger: 7 3 7:33 schritte=5 pause=7
schiff: 12 0 → 0 8 7:41 pause=8
fahrzeug: Pizzakurier | Pizza Napoli | Pizzeria → Freibad | | Zwei Pizzas für den Bademeister.
fahrzeug: Auto | Taxi Blitz | Bahnhof → Hotel Krone | | Ein Gast mit drei Koffern und einem Papagei.
fahrzeug: Lastwagen | Paketdienst | Post → Zoo | | Ein Paket mit 100 Bananen für die Affen.`;

/* Aufträge: typ, ab wann sichtbar, von (abholen), nach (abgeben), bis wann, Text. Die ersten drei haben die Fahrzeuge schon beim Start. */
export const JOBS = [
  ["pizza", "7:30", "Pizzeria", "Freibad", "7:40", "Zwei Pizzas für den Bademeister."],
  ["taxi", "7:30", "Bahnhof", "Hotel Krone", "7:50", "Ein Gast mit drei Koffern und einem Papagei."],
  ["paket", "7:30", "Post", "Zoo", "7:48", "Ein Paket mit 100 Bananen für die Affen."],
  ["taxi", "7:38", "Spital", "Bahnhof", "8:12", "Eine Ärztin muss auf den Zug. Sie hat noch den Kittel an."],
  ["pizza", "7:40", "Pizzeria", "Sternwarte", "8:20", "Der Sternengucker will eine Pizza, rund wie der Mond."],
  ["paket", "7:42", "Museum", "Bibliothek", "8:05", "Ein Dinosaurierknochen für die Bibliothek. Vorsicht, schwer!"],
  ["taxi", "7:48", "Campingplatz", "Kino", "8:35", "Zwei Camper wollen ins Kino. Im Pyjama."],
  ["paket", "7:52", "Werkhof", "Schulhaus", "8:25", "Neue Stühle. Die alten wackeln."],
  ["pizza", "7:55", "Pizzeria", "Grosi", "8:40", "Grosi bestellt eine Pizza mit extra viel Käse."],
  ["taxi", "8:02", "Altersheim", "Minigolf", "8:55", "Drei Grosis wollen Minigolf spielen. Sie sind sehr gut."],
  ["paket", "8:05", "Bäckerei Krümel", "Fabrik", "8:45", "Kisten mit Brot für die Kantine."],
  ["pizza", "8:08", "Pizzeria", "Tierheim", "8:58", "Pizza für den Tierpfleger. Ohne Salami, die Hunde schauen zu."]
];
export const END = "9:00";
export const TYP = {
  pizza: {
    key: "pizza",
    n: "Pizza",
    pick: "Pizza abholen",
    drop: "Pizza abgeben",
    picked: "hat die Pizza abgeholt",
    done: "hat die Pizza gebracht"
  },
  taxi: {
    key: "auto",
    n: "Fahrgast",
    pick: "Fahrgast abholen",
    drop: "Fahrgast absetzen",
    picked: "hat den Fahrgast eingeladen",
    done: "hat den Fahrgast abgesetzt"
  },
  paket: {
    key: "lastwagen",
    n: "Paket",
    pick: "Paket abholen",
    drop: "Paket abgeben",
    picked: "hat das Paket geladen",
    done: "hat das Paket abgegeben"
  }
};
export const typOf = v => (v.key === "pizza" ? "pizza" : v.key === "lastwagen" ? "paket" : "taxi");

/* Alle Aufträge als Zustand */
/* Auswahl: welche Fahrzeugarten (pizza/taxi/paket) und welche Aufträge (ids) gespielt werden. Nicht gewählte Aufträge sind «aus». */
export function filterText(txt, sel) {
  if (!sel || !sel.typen) return txt;
  const keep = k => sel.typen.includes(k === "pizzakurier" ? "pizza" : k === "lastwagen" ? "paket" : "taxi");
  return txt
    .split("\n")
    .filter(l => {
      if (!l.startsWith("fahrzeug:")) return true;
      const k = l.slice(9).trim().split(/[\s|]/)[0].toLowerCase();
      return keep(k);
    })
    .join("\n");
}
/* Die Logik der Aufträge für eine Engine: Kachelwelt (src/engine/welt.js) oder Wabenwelt (src/engine/wabe.js).
   Beide haben dieselben Bausteine (routeFrom, bodyAt, touch, OPP, npcActive, parseTime). */
export function auftragLogik(E) {
  const { routeFrom, bodyAt, touch, OPP, npcActive, parseTime } = E;
  const jobsOf = W => (W && W.jobs && W.jobs.length ? W.jobs : JOBS);
  const endOf = W => (W && W.feierabend) || END;
  function newJobs(W, until, sel) {
    const J = jobsOf(W).map((j, k) => ({
      id: k,
      typ: j[0],
      at: timeAfter(parseTime(j[1]), W.start),
      from: j[2],
      to: j[3],
      until: until && until[k] != null ? until[k] : timeAfter(parseTime(j[4]), W.start),
      text: j[5],
      state: "neu",
      veh: null,
      picked: false,
      doneAt: null,
      star: false
    }));
    if (sel)
      J.forEach(j => {
        if ((sel.typen && !sel.typen.includes(j.typ)) || (sel.jobs && !sel.jobs.includes(j.id))) j.state = "aus";
      });
    // die ersten drei sind schon unterwegs
    W.vehicles.forEach((v, i) => {
      const j = J.find(q => q.state === "neu" && q.typ === typOf(v) && q.at <= W.start);
      if (j) {
        j.state = "unterwegs";
        j.veh = i;
        j.picked = true;
        v.job = j.id;
      }
    });
    return J;
  }
  /* Nach dem Einlesen: Fahrzeuge bleiben am Ziel stehen, Namen anpassen */
  function prepare(W, J) {
    W.vehicles.forEach((v, i) => {
      v.offS = null;
      if (v.key === "auto") v.label = "Taxi";
      if (v.key === "lastwagen") v.label = "Lastwagen";
      if (v.key === "pizza") v.label = "Pizza-Töff";
      const j = J.find(q => q.veh === i && q.state === "unterwegs");
      if (j) {
        v.deadline = j.until;
        v.intent = j.text;
      } else {
        v.job = null;
        v.deadline = null;
        v.intent = "Frei: wartet beim Start auf den nächsten Auftrag.";
      }
    });
  }

  const offen = (J, clock) => J.filter(j => j.state === "neu" && j.at <= clock);
  const frei = (W, S, i) => {
    const v = W.vehicles[i];
    return S[i].arrived && !(v.job != null);
  };

  /* Wo steht das Fahrzeug? Kachel, Eingangsseite und Weg in der Kachel */
  function whereIs(v, st) {
    const segs = v.route.segs.filter(sg => sg.entry && sg.s0 != null);
    let seg = null;
    for (const sg of segs) if (st.s >= sg.s0 - 1e-6 && st.s <= sg.s0 + sg.n + 1e-6) seg = sg;
    if (!seg) seg = segs[segs.length - 1];
    return { seg, tile: seg.tile, entry: seg.entry, frac: Math.max(0, Math.min(seg.n, st.s - seg.s0)) };
  }

  /* Neuer Weg für Fahrzeug i zum Ort «name». Steht es, darf es wenden (kürzerer Weg). Gibt neue Zustände oder {error}. */
  function retarget(W, S, N, i, name) {
    const v = W.vehicles[i],
      st = S[i],
      w = whereIs(v, st),
      Q = W.places[name];
    if (Q.x === w.tile.x && Q.y === w.tile.y) return { S, same: true };
    const a = routeFrom(W, w.tile, w.entry, [Q]),
      b = routeFrom(W, w.tile, null, [Q]);
    let r = a.error ? b : b.error ? a : b.goalS + 4 < a.goalS ? b : a;
    if (r.error) return { error: r.error };
    /* Rezept für den Weg (Mehrspiel: die anderen Geräte rechnen ihn damit genau gleich nach) */
    const rr0 = v.rr;
    v.rr = { x: w.tile.x, y: w.tile.y, e: r === a ? w.entry : null, n: name };
    const turned = r === b && !(r.exit0 === OPP[w.entry]);
    const straight = !turned && r.exit0 === OPP[w.entry] && w.seg.n === 5;
    const tries = (straight ? [w.frac - 5] : []).concat([-2.5, -3.5, -1.5, -0.5, 0]);
    const old = { route: v.route, stops: v.stops, goal: v.goal };
    v.route = r;
    v.goal = r.goalS;
    v.stops = [];
    const others = W.vehicles.map((o, k) => (k === i || S[k].gone ? null : bodyAt(o, S[k].s, S[k].ln || 0))).filter(Boolean);
    (W.traffic || []).forEach((o, k) => {
      if (N && N[k] && npcActive(N[k])) others.push(bodyAt(o, N[k].s));
    });
    let s0 = null;
    for (const s of tries) {
      const s1 = Math.max(-5, Math.min(0, s)),
        B = bodyAt(v, s1, 0);
      if (B.ok && !others.some(o => touch(B, o))) {
        s0 = s1;
        break;
      }
    }
    if (s0 == null) {
      Object.assign(v, old);
      v.rr = rr0;
      return { error: "Hier ist gerade kein Platz zum Losfahren. Eine Runde warten." };
    }
    return { S: S.map((q, k) => (k === i ? { ...q, s: s0, arrived: false, stopIdx: 0, ln: 0 } : q)), turned };
  }

  /* Auftrag jid an Fahrzeug i geben: zuerst zum Abholort, dann (nach dem Abholen) zum Ziel. */
  function assign(W, S, N, J, i, jid) {
    const v = W.vehicles[i],
      j = J[jid];
    if (j.state !== "neu") return { error: "Diesen Auftrag hat schon jemand." };
    if (TYP[j.typ].key !== v.key)
      return { error: `Das kann nur ${j.typ === "pizza" ? "der Töff" : j.typ === "taxi" ? "das Taxi" : "der Lastwagen"}.` };
    let r = retarget(W, S, N, i, j.from),
      picked = false;
    if (r.same) {
      picked = true;
      r = retarget(W, S, N, i, j.to);
    }
    if (r.error) return r;
    v.from = picked ? j.from : v.to;
    v.to = picked ? j.to : j.from;
    v.via = [v.from, v.to];
    v.deadline = j.until;
    v.intent = j.text;
    v.job = j.id;
    v.pending = null;
    j.state = "unterwegs";
    j.veh = i;
    j.picked = picked;
    return { S: r.S, picked, turned: r.turned };
  }

  /* Nach einer Runde: abgeholt? abgegeben? Ändert J und die Wege. Gibt {S, msgs}. */
  function afterRound(W, before, S, N, J, clock) {
    const msgs = [];
    W.vehicles.forEach((v, i) => {
      const j = v.job != null ? J[v.job] : null;
      if (!j) return;
      const T = TYP[j.typ];
      const nowArr = S[i].arrived && !before[i].arrived;
      if (nowArr && !j.picked) {
        j.picked = true;
        msgs.push({ i, t: `${v.person} ${T.picked} (${j.from}). Jetzt nach ${j.to}.`, kind: "pick" });
        v.pending = j.to;
      } else if (nowArr && j.picked) {
        j.state = "fertig";
        j.doneAt = clock;
        j.star = clock <= j.until;
        v.lastJob = j.id;
        v.job = null;
        msgs.push({
          i,
          t: `${v.person} ${T.done}: ${j.to}${j.star ? ", rechtzeitig." : `, ${clock - j.until} Min. zu spät.`}`,
          kind: "done",
          star: j.star
        });
      }
      if (v.pending && S[i].arrived) {
        const r = retarget(W, S, N, i, v.pending);
        if (!r.error) {
          S = r.S;
          v.from = j.from;
          v.to = v.pending;
          v.via = [v.from, v.to];
          v.pending = null;
        } else if (nowArr) msgs.push({ i, t: `${v.person}: ${r.error}`, kind: "wait" });
      }
    });
    return { S, msgs };
  }

  function score(J) {
    const done = J.filter(j => j.state === "fertig"),
      stars = done.filter(j => j.star).length;
    return { done: done.length, stars, all: J.filter(j => j.state !== "aus").length };
  }
  function over(J, clock, W) {
    const act = J.filter(j => j.state !== "aus");
    return clock >= timeAfter(parseTime(endOf(W)), W.start) || (act.length > 0 && act.every(j => j.state === "fertig"));
  }
  /* Weg aus dem Rezept v.rr neu rechnen (nur Wabenwelt: Kacheln heissen dort «x,y») */
  function wegAus(W, v) {
    const q = v.rr,
      t = q && W.tiles[q.x + "," + q.y],
      Q = q && W.places[q.n];
    if (!t || !Q) return false;
    const r = routeFrom(W, t, q.e, [Q]);
    if (r.error) return false;
    v.route = r;
    v.goal = r.goalS;
    v.stops = [];
    return true;
  }
  return { jobsOf, endOf, newJobs, prepare, offen, frei, assign, afterRound, score, over, wegAus, retarget };
}
export const { jobsOf, endOf, newJobs, prepare, offen, frei, assign, afterRound, score, over } = auftragLogik(WE);
export { fmtTime };
