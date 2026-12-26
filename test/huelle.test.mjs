/* Hülle für das Spiel als Datei: das Spiel muss unverändert darin stecken, und die Hülle darf es nicht vorzeitig beenden */
import assert from "node:assert";
import { huelle } from "../src/handy-huelle.js";
const spiel =
  '<!DOCTYPE html><html><head><title>ä «x»</title></head><body><script>const a = "</" + "script>", b = `${1}\\n$&`;</script>\u2028\u2029</body></html>';
for (const probe of [false, true]) {
  const h = huelle(spiel, probe),
    skript = h.slice(h.indexOf("<script>") + 8, h.lastIndexOf("</script>"));
  assert(!skript.includes("</script"), "Skript der Hülle endet zu früh");
  new Function(skript); /* gültiges JavaScript */
  assert.strictEqual(new Function(skript.match(/const SPIEL = .*;/)[0] + "return SPIEL;")(), spiel);
  assert.strictEqual(h.includes('search: "?offline"'), probe);
}
assert.throws(() => huelle("kein Spiel"));
console.log("Hülle ok");
