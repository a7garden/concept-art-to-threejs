// _example_lantern.js - reference pattern for an asset module. Files starting with "_" are ignored by tools.
// Copy this file to src/assets/<id>.js, register <id> in assets.json, then replace the body.
//
// Contract (every asset module):
//   export function build({ seed, variant, palette, style, asset }) -> THREE.Object3D
//   - meters, Y-up, front faces +Z
//   - pivot at base center (finalize() does this)
//   - deterministic: same seed + variant -> identical result
//   - MeshStandardMaterial only (use mat()/materials()), no textures
//   - give every part a meaningful name; mark parts that must stay separate with userData.keep = true
import { rng, materials, group, part, box, cyl, lathe, finalize } from '../lib/kit.js';

export function build({ seed = 1, variant = 0, palette = {}, style = {} } = {}) {
  const r = rng(seed);
  const M = materials(style);
  const metal = M(palette.metal ?? '#2f3238', { roughness: 0.5, metalness: 0.6 });
  const stone = M(palette.stone ?? '#8d8a83');
  const glow = M(palette.glow ?? '#ffcc66', { emissive: palette.glow ?? '#ffcc66', emissiveIntensity: 2 });

  const root = group('lantern_post');
  const height = variant === 1 ? 3.2 : r.vary(2.6, 0.05);

  part(root, box(0.5, 0.25, 0.5, { r: 0.03 }), stone, 'base');
  part(root, cyl(0.05, 0.07, height, 10), metal, 'pole', { pos: [0, 0.25, 0] });

  const head = group('head', { pos: [0, 0.25 + height, 0] });
  head.userData.keep = true; // stays a separate node (e.g. to animate flicker)
  part(head, lathe([[0.12, -0.36], [0.2, -0.3], [0.2, -0.05], [0.24, 0], [0.02, 0.18]], 8), metal, 'cage');
  part(head, cyl(0.15, 0.15, 0.24, 8), glow, 'glass', { pos: [0, -0.3, 0] });
  root.add(head);

  return finalize(root);
}
