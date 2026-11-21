/* Kern des kleinen Interpreters für U²-Netp (siehe scan-ml.js). Ohne Vite-Importe, damit er auch im Test (Node) läuft. */
const S = 320;
export function makeRunner(tf, GRAPH, W64) {
  let W = null,
    ready = null;
  /* float16 → float32 */
  function halfToFloat(h) {
    const s = (h & 0x8000) >> 15,
      e = (h & 0x7c00) >> 10,
      f = h & 0x03ff;
    if (e === 0) return (s ? -1 : 1) * Math.pow(2, -14) * (f / 1024);
    if (e === 31) return f ? NaN : s ? -Infinity : Infinity;
    return (s ? -1 : 1) * Math.pow(2, e - 15) * (1 + f / 1024);
  }
  function weights() {
    if (W) return W;
    const bin = atob(W64.trim()),
      n = bin.length >> 1,
      out = new Float32Array(n);
    const lut = new Float32Array(65536);
    for (let i = 0; i < 65536; i++) lut[i] = halfToFloat(i);
    for (let i = 0; i < n; i++) out[i] = lut[bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8)];
    W = out;
    return W;
  }
  const slice = ([o, n]) => weights().subarray(o, o + n);

  async function init(backend) {
    if (!ready)
      ready = (async () => {
        try {
          if (!(await tf.setBackend(backend || "webgl"))) await tf.setBackend("cpu");
        } catch (e) {
          await tf.setBackend("cpu");
        }
        await tf.ready();
        const F = {};
        GRAPH.ops.forEach((op, k) => {
          if (op.op === "conv") F[k] = { w: tf.tensor4d(slice(op.w), op.wshape), b: tf.tensor1d(slice(op.b)) };
        });
        return F;
      })();
    return ready;
  }

  /* x: Tensor [1, 320, 320, 3] (normiert) → Tensor [1, 320, 320, 1] */
  async function runGraph(x) {
    const F = await init(),
      env = { [GRAPH.input]: x },
      ops = GRAPH.ops,
      last = {};
    ops.forEach((op, k) =>
      [].concat(op.in).forEach(n => {
        last[n] = k;
      })
    );
    for (let k = 0; k < ops.length; k++) {
      const op = ops[k],
        I = [].concat(op.in).map(n => env[n]);
      let y;
      if (op.op === "conv") {
        const [pt, pl, pb, pr] = op.pads;
        const xp =
          pt || pl || pb || pr
            ? tf.pad(I[0], [
                [0, 0],
                [pt, pb],
                [pl, pr],
                [0, 0]
              ])
            : I[0];
        y = tf.add(tf.conv2d(xp, F[k].w, op.str, "valid", "NHWC", op.dil), F[k].b);
        if (xp !== I[0]) xp.dispose();
      } else if (op.op === "relu") y = tf.relu(I[0]);
      else if (op.op === "sigmoid") y = tf.sigmoid(I[0]);
      else if (op.op === "add") y = tf.add(I[0], I[1]);
      else if (op.op === "concat") y = tf.concat(I, op.axis === 1 ? 3 : op.axis);
      else if (op.op === "resize") y = tf.image.resizeBilinear(I[0], op.size, false, true);
      else if (op.op === "maxpool") {
        const [H, Wd] = [I[0].shape[1], I[0].shape[2]],
          [oh, ow] = op.oshape,
          ph = Math.max(0, (oh - 1) * op.str[0] + op.k[0] - H),
          pw = Math.max(0, (ow - 1) * op.str[1] + op.k[1] - Wd);
        const xp =
          ph || pw
            ? tf.pad(
                I[0],
                [
                  [0, 0],
                  [0, ph],
                  [0, pw],
                  [0, 0]
                ],
                -1e4
              )
            : I[0];
        y = tf.maxPool(xp, op.k, op.str, "valid");
        if (xp !== I[0]) xp.dispose();
      }
      env[op.out] = y;
      [].concat(op.in).forEach(n => {
        if (last[n] === k && n !== GRAPH.input && n !== GRAPH.output && env[n]) {
          env[n].dispose();
          delete env[n];
        }
      });
    }
    return env[GRAPH.output];
  }
  return { init, runGraph };
}
