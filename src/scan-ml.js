/* Aneinander vorbei · Bilderkennung zum Freistellen (Gegenstände)
   Modell: U²-Netp (Qin et al. 2020, Apache-2.0), 320 × 320, Gewichte als float16 im Spiel eingebaut (2,2 MB).
   Läuft ohne Internet mit TensorFlow.js (WebGL, sonst CPU). Kleiner eigener Interpreter für die wenigen Bausteine des Modells:
   Faltung, ReLU, Max-Pooling, bilineares Vergrössern, Verketten, Addieren, Sigmoid.
   Erzeugt mit tools/u2netp-export.py aus dem ONNX-Modell. */
import * as tf from "@tensorflow/tfjs-core";
import "@tensorflow/tfjs-backend-cpu";
import "@tensorflow/tfjs-backend-webgl";
import GRAPH from "./models/u2netp.json";
import { makeRunner } from "./scan-ml-core.js";
import W64 from "./models/u2netp.f16.b64?raw";

/* Wahrscheinlichkeit «gehört zum Gegenstand» pro Pixel, in der Grösse des Bildes (canvas) */
const R = makeRunner(tf, GRAPH, W64),
  S = 320;
export const backend = () => {
  try {
    return tf.getBackend();
  } catch (e) {
    return "";
  }
};
export async function saliency(canvas) {
  await R.init();
  const w = canvas.width,
    h = canvas.height;
  const x = tf.tidy(() => {
    const im = tf.image.resizeBilinear(tf.cast(tf.browser.fromPixels(canvas), "float32"), [S, S], false, true),
      mx = tf.max(im),
      n = tf.div(im, tf.maximum(mx, 1e-6));
    return tf.expandDims(tf.div(tf.sub(n, tf.tensor1d([0.485, 0.456, 0.406])), tf.tensor1d([0.229, 0.224, 0.225])), 0);
  });
  const d = await R.runGraph(x);
  x.dispose();
  const p = tf.tidy(() => {
    const mn = tf.min(d),
      mx = tf.max(d),
      q = tf.div(tf.sub(d, mn), tf.maximum(tf.sub(mx, mn), 1e-6));
    return tf.reshape(tf.image.resizeBilinear(q, [h, w], false, true), [h * w]);
  });
  const out = await p.data();
  d.dispose();
  p.dispose();
  return out;
}
