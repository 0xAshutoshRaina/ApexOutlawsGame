import { abs, mix, ROAD } from '../config.js';
import { ramp } from '../race/recovery.js';

export const TILE_LENGTH = 21;
const DRAIN_X = 1.48,
  DRAIN_Y = 0.217,
  PHASE = 0.33;
const RUNOFF = 0.55,
  LEVEL = 0.76,
  DRY = 0.365,
  WET = 0.702;

// The tyre simulation samples the very same packed roughness texture as the road shader.
export const waterShader = `
  float drainage=texture2D(roughnessMap,vRoughnessMapUv*vec2(${DRAIN_X},${DRAIN_Y})+${PHASE}).g;
  float water=smoothstep(${DRY},${WET},1.-roughnessFactor+${RUNOFF}*(${LEVEL}-drainage)+dampness);`;

export function waterSampler(canvas) {
  const n = canvas.width;
  const { data } = canvas.getContext('2d').getImageData(0, 0, n, n);
  const wrap = (i) => ((i % n) + n) % n;
  const green = (x, y) => data[(wrap(x) + wrap(y) * n) * 4 + 1] / 255;
  function roughness(u, v) {
    // CanvasTexture flips Y; linear filtering is centered on half-texels.
    const x = u * n - 0.5,
      y = (1 - v) * n - 0.5;
    const i = Math.floor(x),
      j = Math.floor(y);
    return mix(
      mix(green(i, j), green(i + 1, j), x - i),
      mix(green(i, j + 1), green(i + 1, j + 1), x - i),
      y - j
    );
  }
  return (s, x, dampness) => {
    if (abs(x) >= ROAD) return 0;
    const u = x / (ROAD * 2) + 0.5,
      v = s / TILE_LENGTH;
    const drainage = roughness(u * DRAIN_X + PHASE, v * DRAIN_Y + PHASE);
    return ramp(1 - roughness(u, v) + RUNOFF * (LEVEL - drainage) + dampness, DRY, WET);
  };
}
