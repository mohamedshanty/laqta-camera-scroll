import { NodeIO } from '@gltf-transform/core';
import fs from 'fs';
const io = new NodeIO();
const doc = await io.read('/tmp/glb_in/camera.glb');
const root = doc.getRoot(); const scene = root.listScenes()[0]; const buf = root.listBuffers()[0];
// swap body texture
const tex = root.listTextures()[1]; tex.setImage(fs.readFileSync('/tmp/glbwork/body_laqta.png'));
const out = [];
for (const node of [...root.listNodes()]) {
  const mesh = node.getMesh(); if (!mesh) continue;
  const prim = mesh.listPrimitives()[0]; const mat = prim.getMaterial();
  const attrs = prim.listSemantics().map(s => [s, prim.getAttribute(s)]);
  const pos = prim.getAttribute('POSITION'); const ia = prim.getIndices().getArray(); const n = pos.getCount();
  const key = new Map(), rep = new Int32Array(n);
  for (let i = 0; i < n; i++) { const p = pos.getElement(i, []); const k = p.map(v => Math.round(v * 1e4)).join(','); if (!key.has(k)) key.set(k, i); rep[i] = key.get(k); }
  const par = new Int32Array(n).map((_, i) => i); const f = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let t = 0; t < ia.length; t += 3) { const a = f(rep[ia[t]]); par[f(rep[ia[t + 1]])] = a; par[f(rep[ia[t + 2]])] = a; }
  const groups = new Map();
  for (let t = 0; t < ia.length; t += 3) { const r = f(rep[ia[t]]); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(t); }
  const list = [...groups.values()].sort((a, b) => b.length - a.length);
  list.forEach((tris, gi) => {
    const remap = new Map(); const idx = [];
    for (const t of tris) for (let k = 0; k < 3; k++) { const v = ia[t + k]; if (!remap.has(v)) remap.set(v, remap.size); idx.push(remap.get(v)); }
    const np = doc.createPrimitive().setMaterial(mat).setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(idx)).setBuffer(buf));
    for (const [s, acc] of attrs) {
      const sz = acc.getElementSize(); const arr = new Float32Array(remap.size * sz); const tmp = [];
      for (const [ov, nv] of remap) { acc.getElement(ov, tmp); for (let k = 0; k < sz; k++) arr[nv * sz + k] = tmp[k]; }
      np.setAttribute(s, doc.createAccessor().setType(acc.getType()).setArray(arr).setBuffer(buf));
    }
    const nm = (mesh.getName().startsWith('cameraLens') ? 'lens_' : 'c') + gi;
    const nn = doc.createNode(nm).setMesh(doc.createMesh(nm).addPrimitive(np));
    scene.addChild(nn); out.push(nm);
  });
  node.dispose(); mesh.dispose();
}
const { prune } = await import('@gltf-transform/functions');
await doc.transform(prune());
await io.write('/tmp/glbwork/split.glb', doc);
console.log(out.length, 'nodes');
