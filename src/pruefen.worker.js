/* Prüfen im Hintergrund: die Seite bleibt bedienbar */
import { pruefen, setNoYield } from "./pruefen.js";
setNoYield(true);
self.onmessage = async e => {
  const { art, txt, ms } = e.data;
  let r;
  try {
    r = await pruefen(art, txt, { ms });
  } catch (er) {
    r = [{ t: "Prüfen ging nicht: " + er.message, kind: "bad" }];
  }
  self.postMessage(r);
};
