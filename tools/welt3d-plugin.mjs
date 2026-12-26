/* Die Dateien in src/welt3d/lib/ sind unverändert aus der 3D-Musterszene übernommen: klassische Skripte, die auf THREE und AV zugreifen.
   Beim Bauen wird jede zu einer Funktion (THREE, AV, AVADR, window), damit nichts global liegt und jede Karte eine frische Zeichenwelt bekommt.
   innerWidth/innerHeight meinen dort das Bild, nicht das Fenster: darum AV.B und AV.HB (setzt die Ansicht). */
export default function welt3d() {
  return {
    name: "welt3d-lib",
    enforce: "pre",
    transform(code, id) {
      if (!/[\\/]welt3d[\\/]lib[\\/][^\\/]+\.js$/.test(id)) return null;
      const t = code
        .replace(/^\uFEFF/, "")
        .replace(/\binnerWidth\b/g, "AV.B")
        .replace(/\binnerHeight\b/g, "AV.HB");
      return { code: `export default function (THREE, AV, AVADR, window) {\n${t}\n}\n`, map: null };
    }
  };
}
