import { PNG } from "pngjs";

/** A channel delta above this counts a pixel as different (absorbs AA noise). */
export const CHANNEL_TOLERANCE = 8;

export interface PixelDiff {
  /** Share of pixels that differ, 0..1. 1 when the sizes differ. */
  ratio: number;
  sizeMismatch: boolean;
  /** Red where pixels differ, faded original elsewhere. Null unless asked for. */
  diffPng: Buffer | null;
}

/**
 * Compare two PNG buffers pixel by pixel. Byte-identical files differ on no
 * pixel, so they are never decoded. The diff image is only encoded when
 * `withImage` is set, which the report asks for on the examples it shows.
 */
export function diffPng(a: Buffer, b: Buffer, withImage = true): PixelDiff {
  if (a.equals(b)) return { ratio: 0, sizeMismatch: false, diffPng: null };
  const left = PNG.sync.read(a);
  const right = PNG.sync.read(b);
  if (left.width !== right.width || left.height !== right.height) {
    return { ratio: 1, sizeMismatch: true, diffPng: null };
  }
  const total = left.width * left.height;
  if (total === 0) return { ratio: 0, sizeMismatch: false, diffPng: null };

  const out = withImage ? new PNG({ width: left.width, height: left.height }) : null;
  let differing = 0;
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    const dr = Math.abs(left.data[o]! - right.data[o]!);
    const dg = Math.abs(left.data[o + 1]! - right.data[o + 1]!);
    const db = Math.abs(left.data[o + 2]! - right.data[o + 2]!);
    const da = Math.abs(left.data[o + 3]! - right.data[o + 3]!);
    const differs = Math.max(dr, dg, db, da) > CHANNEL_TOLERANCE;
    if (differs) differing++;
    if (!out) continue;
    if (differs) {
      out.data[o] = 255;
      out.data[o + 1] = 0;
      out.data[o + 2] = 0;
      out.data[o + 3] = 255;
    } else {
      // Faded reference so the diff image keeps the element's context.
      out.data[o] = left.data[o]! * 0.3 + 178;
      out.data[o + 1] = left.data[o + 1]! * 0.3 + 178;
      out.data[o + 2] = left.data[o + 2]! * 0.3 + 178;
      out.data[o + 3] = 255;
    }
  }
  return {
    ratio: differing / total,
    sizeMismatch: false,
    diffPng: out ? PNG.sync.write(out) : null,
  };
}
