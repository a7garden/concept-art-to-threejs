import { rng, materials, group, part, blob, gradient, scatter, finalize } from '../lib/kit.js';

export function build({ seed = 1, palette = {}, style = {} } = {}) {
  const r = rng(seed);
  const M = materials(style);
  // vertex-color gradient: mossy bottom -> stone top (material color stays white)
  const rockMat = M('#ffffff', { vertexColors: true, flat: true });
  const root = group('rock_cluster');
  const spots = scatter(r.int(3, 5), { w: 1.6, d: 1.2, minDist: 0.55, rand: r });
  spots.forEach(([x, z], i) => {
    const s = i === 0 ? 0.75 : r.range(0.3, 0.5);
    const g = blob(s, { seed: seed * 31 + i, detail: 1, amount: 0.35, squash: [r.vary(1, 0.2), r.range(0.6, 0.85), r.vary(1, 0.2)] });
    gradient(g, palette.moss ?? '#5d6f3d', palette.stone ?? '#9a958c', { power: 0.5 });
    part(root, g, rockMat, 'rock', { pos: [i === 0 ? 0 : x, s * 0.45, i === 0 ? 0 : z], rot: [0, r.range(0, 6.28), 0] });
  });
  return finalize(root);
}
