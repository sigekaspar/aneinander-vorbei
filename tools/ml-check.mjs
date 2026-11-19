import * as tf from "@tensorflow/tfjs-core"; import "@tensorflow/tfjs-backend-cpu";
import { makeRunner } from "../src/scan-ml-core.js";
import fs from "fs";
const G = JSON.parse(fs.readFileSync("/home/claude/aneinander-vorbei/src/models/u2netp.json")), W64 = fs.readFileSync("/home/claude/aneinander-vorbei/src/models/u2netp.f16.b64", "utf8");
globalThis.atob = s => Buffer.from(s, "base64").toString("binary");
function npy(p) { const b = fs.readFileSync(p), hl = b.readUInt16LE(8), h = b.slice(10, 10 + hl).toString(), shape = h.match(/\((.*?)\)/)[1].split(",").filter(Boolean).map(Number); return { shape, data: new Float32Array(b.buffer.slice(b.byteOffset + 10 + hl, b.byteOffset + b.length)) }; }
const X = npy(""+(process.env.ML_DIR || "/tmp/conv/out") + "/x.npy"), REF = npy("" + (process.env.ML_DIR || "/tmp/conv/out") + "/ref.npy");
const R = makeRunner(tf, G, W64); await R.init("cpu");
const x = tf.transpose(tf.tensor4d(X.data, X.shape), [0, 2, 3, 1]);
const t0 = Date.now(); const y = await R.runGraph(x); const yd = await y.data(); console.log("ms", Date.now() - t0, y.shape);
let md = 0; for (let i = 0; i < yd.length; i++) md = Math.max(md, Math.abs(yd[i] - REF.data[i])); console.log("max diff", md);
