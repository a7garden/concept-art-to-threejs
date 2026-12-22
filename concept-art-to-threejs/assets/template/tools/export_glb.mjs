// Export assets to GLB in Node (no browser needed).
//   node tools/export_glb.mjs                 exports/<id>.glb for every asset
//   node tools/export_glb.mjs --id tree       one asset
//   node tools/export_glb.mjs --variants      also exports/<id>_v<n>.glb
//   node tools/export_glb.mjs --scene         also exports/scene.glb (all scene.json instances)
//   node tools/export_glb.mjs --gltf          .gltf (JSON, embedded buffers) instead of .glb
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { ROOT, buildAsset, loadManifest, loadScene, parseArgs } from './_load.mjs';
import { stats } from '../src/lib/kit.js';

// GLTFExporter uses FileReader to turn Blobs into ArrayBuffers / data URLs. Node has Blob but not FileReader.
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) { blob.arrayBuffer().then((b) => { this.result = b; this.onload?.({ target: this }); this.onloadend?.({ target: this }); }); }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((b) => {
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(b).toString('base64')}`;
        this.onload?.({ target: this }); this.onloadend?.({ target: this });
      });
    }
  };
}

const args = parseArgs();
const manifest = await loadManifest();
const scene = args.scene ? await loadScene().catch((e) => {
  console.error(e.message);
  process.exit(1);
}) : null;
const OUT = join(ROOT, 'exports');
await mkdir(OUT, { recursive: true });
const exporter = new GLTFExporter();
const ext = args.gltf ? 'gltf' : 'glb';

async function save(obj, name) {
  const res = await exporter.parseAsync(obj, { binary: !args.gltf, onlyVisible: true });
  const data = args.gltf ? JSON.stringify(res) : Buffer.from(res);
  const file = join(OUT, `${name}.${ext}`);
  await writeFile(file, data);
  const s = stats(obj);
  console.log(`  exports/${name}.${ext}  ${(data.length / 1024).toFixed(1)} KB  ${s.triangles} tris  ${s.size.map((v) => v.toFixed(2)).join('x')} m`);
}

const targets = args.id ? manifest.assets.filter((a) => a.id === args.id) : manifest.assets;
if (args.id && !targets.length) { console.error(`no asset "${args.id}"`); process.exit(1); }
let failed = false;
for (const a of targets) {
  try {
    await save(await buildAsset(manifest, a), a.id);
    if (args.variants) for (let v = 1; v < (a.variants ?? 1); v++) await save(await buildAsset(manifest, a, { seed: 1 + v, variant: v }), `${a.id}_v${v}`);
  } catch (e) { failed = true; console.error(`  ${a.id}: ${e.message}`); }
}
if (scene) {
  const root = new THREE.Group();
  root.name = manifest.project || 'scene';
  for (const inst of scene.instances || []) {
    const a = manifest.assets.find((x) => x.id === inst.asset);
    if (!a) { console.error(`  scene: unknown asset ${inst.asset}`); failed = true; continue; }
    const obj = await buildAsset(manifest, a, { seed: inst.seed ?? 1, variant: inst.variant ?? 0 });
    obj.position.fromArray(inst.pos ?? [0, 0, 0]);
    obj.rotation.y = THREE.MathUtils.degToRad(inst.rotY ?? 0);
    const sc = inst.scale ?? 1;
    Array.isArray(sc) ? obj.scale.fromArray(sc) : obj.scale.setScalar(sc);
    root.add(obj);
  }
  await save(root, 'scene');
}
process.exit(failed ? 1 : 0);
