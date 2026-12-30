// Otisk trupu v hladině. RGB = tři polohy, hodnota je blízkost obrysu.
// Průsečíky trojúhelníků s vodou počítáme jen při stavbě scény.
import { POSES, toWorld } from './tvar.js';

export function waterline(T, low) {
  const size = low ? 160 : 320, scale = size / 640, radius = 30 * scale;
  const pixels = new Uint8Array(size * size * 4);
  const texture = new T.DataTexture(pixels, size, size);
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;

  function segment([ax, az], [bx, bz], channel) {
    const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1;
    const xmax = Math.min(size - 1, Math.max(ax, bx) + radius);
    const zmax = Math.min(size - 1, Math.max(az, bz) + radius);
    for (let z = Math.max(0, Math.ceil(Math.min(az, bz) - radius)); z <= zmax; z++) {
      for (let x = Math.max(0, Math.ceil(Math.min(ax, bx) - radius)); x <= xmax; x++) {
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
        const d = Math.sqrt((x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2);
        const i = (z * size + x) * 4 + channel;
        pixels[i] = Math.max(pixels[i], Math.round(255 * (1 - d / radius)));
      }
    }
  }

  function trace(g) {
    const p = g.attributes.position.array, idx = g.index.array;
    POSES.forEach((pose, channel) => {
      const cut = (a, b) => {
        const t = (-pose.y - p[a + 1]) / (p[b + 1] - p[a + 1]);
        const [x, , z] = toWorld(pose, [p[a] + t * (p[b] - p[a]), 0, p[a + 2] + t * (p[b + 2] - p[a + 2])]);
        return [(x + 130) * scale - .5, (z + 200) * scale - .5];
      };
      for (let i = 0; i < idx.length; i += 3) {
        const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
        const A = p[a + 1] > -pose.y, B = p[b + 1] > -pose.y, C = p[c + 1] > -pose.y;
        if (A === B && B === C) continue;
        segment(A !== B ? cut(a, b) : cut(b, c), A !== C ? cut(a, c) : cut(b, c), channel);
      }
    });
  }
  return { texture, trace, strength: { value: 1 } };
}
