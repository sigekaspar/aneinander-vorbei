import onnx, numpy as np, onnxruntime as ort, json
from onnx import numpy_helper, helper
m = onnx.load("/tmp/conv/u2netp.onnx")
G = m.graph
init = {i.name: numpy_helper.to_array(i) for i in G.initializer}
consts = {}
for n in G.node:
    if n.op_type == "Constant":
        consts[n.output[0]] = numpy_helper.to_array(n.attribute[0].t)
# Formen aller Zwischenergebnisse: alle Ausgänge als Graph-Ausgänge hinzufügen
INT = set(consts)
for n in G.node:
    if n.op_type in ("Shape","Gather","Unsqueeze","Slice","Cast","Constant") or (n.op_type=="Concat" and all(i in INT for i in n.input)): INT.add(n.output[0])
want = [n.output[0] for n in G.node if n.op_type in ("Resize","MaxPool")]
m2 = onnx.load("/tmp/conv/u2netp.onnx")
for nm in want: m2.graph.output.append(helper.make_tensor_value_info(nm, onnx.TensorProto.FLOAT, None))
s = ort.InferenceSession(m2.SerializeToString(), providers=["CPUExecutionProvider"])
x = np.random.rand(1,3,320,320).astype(np.float32)
outs = s.run(None, {"input.1": x}); names = [o.name for o in s.get_outputs()]; shp = {n: o.shape for n, o in zip(names, outs)}
ops = []; W = []; off = 0
def addw(a):
    global off
    a = a.astype(np.float16).ravel(); W.append(a); o = off; off += a.size; return [o, int(a.size)]
for n in G.node:
    t = n.op_type; at = {a.name: helper.get_attribute_value(a) for a in n.attribute}
    if t in ("Constant","Shape","Gather","Unsqueeze","Slice","Cast") or n.output[0] in INT: continue
    if t == "Conv":
        w = init[n.input[1]]; b = init[n.input[2]] if len(n.input) > 2 else np.zeros(w.shape[0], np.float32)
        assert at.get("group",1) == 1
        ops.append({"op":"conv","in":n.input[0],"out":n.output[0],"w":addw(np.transpose(w,(2,3,1,0))),"wshape":[int(w.shape[2]),int(w.shape[3]),int(w.shape[1]),int(w.shape[0])],"b":addw(b),"pads":[int(p) for p in at.get("pads",[0,0,0,0])],"dil":[int(d) for d in at.get("dilations",[1,1])],"str":[int(d) for d in at.get("strides",[1,1])]})
    elif t == "MaxPool":
        ops.append({"op":"maxpool","in":n.input[0],"out":n.output[0],"k":[int(k) for k in at["kernel_shape"]],"str":[int(k) for k in at["strides"]],"ceil":int(at.get("ceil_mode",0)),"oshape":[int(v) for v in shp[n.output[0]][2:]]})
    elif t == "Resize":
        ops.append({"op":"resize","in":n.input[0],"out":n.output[0],"size":[int(v) for v in shp[n.output[0]][2:]],"sizes_in":list(n.input),"mode":at.get("mode",b"nearest").decode() if isinstance(at.get("mode"),bytes) else at.get("mode"),"ct":(at.get("coordinate_transformation_mode",b"half_pixel").decode() if isinstance(at.get("coordinate_transformation_mode"),bytes) else at.get("coordinate_transformation_mode"))})
    elif t == "Concat": ops.append({"op":"concat","in":list(n.input),"out":n.output[0],"axis":int(at["axis"])})
    elif t in ("Add","Relu","Sigmoid"): ops.append({"op":t.lower(),"in":list(n.input) if t=="Add" else n.input[0],"out":n.output[0]})
    else: raise Exception("unbekannt "+t)
blob = np.concatenate(W).astype(np.float16)
open("/tmp/conv/out/u2netp.f16","wb").write(blob.tobytes())
json.dump({"input":"input.1","output":G.output[0].name,"ops":ops,"n":int(blob.size)}, open("/tmp/conv/out/u2netp.json","w"))
print(len(ops), blob.size, set(o.get("mode") for o in ops if o["op"]=="resize"), set(o.get("ct") for o in ops if o["op"]=="resize"), set(o.get("ceil") for o in ops if o["op"]=="maxpool"))
# Referenz für die Prüfung in JS
ref = s.run([G.output[0].name], {"input.1": x})[0]
np.save("/tmp/conv/out/x.npy", x); np.save("/tmp/conv/out/ref.npy", ref)
