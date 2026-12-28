/** Build-time colour parsing, used to pick a readable foreground for `primary`. */

type Rgb = [number, number, number];

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** `50%` → 0.5 × `full`; a bare number is returned as is. */
function num(token: string, full: number): number {
  return token.endsWith("%") ? (parseFloat(token) / 100) * full : parseFloat(token);
}

/** CSS `<angle>` (`deg`, `turn`, `rad`, `grad`, or bare degrees) → degrees. */
function angleToDegrees(token: string): number {
  const n = parseFloat(token);
  if (token.endsWith("turn")) return n * 360;
  if (token.endsWith("grad")) return n * 0.9;
  if (token.endsWith("rad")) return (n * 180) / Math.PI;
  return n;
}

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

function hslToRgb(h: number, s: number, l: number): Rgb {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}

/** OKLCH → linear sRGB (Björn Ottosson's OKLab matrices). */
function oklchToLinear(l: number, c: number, h: number): Rgb {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    clamp(4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z),
    clamp(-1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z),
    clamp(-0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z),
  ];
}

/** Linear-light sRGB of a hex, `rgb()`, `hsl()` or `oklch()` colour; else undefined. */
function toLinear(color: string): Rgb | undefined {
  const value = color.trim().toLowerCase();
  const hex = /^#([0-9a-f]{3,8})$/.exec(value)?.[1];
  if (hex && [3, 4, 6, 8].includes(hex.length)) {
    const full = hex.length < 6 ? [...hex].map((d) => d + d).join("") : hex;
    return [0, 2, 4].map((i) => linear(parseInt(full.slice(i, i + 2), 16) / 255)) as Rgb;
  }
  const fn = /^(rgba?|hsla?|oklch)\(([^()]*)\)$/.exec(value);
  if (!fn) return undefined;
  const [a, b, c] = fn[2]!.split("/")[0]!.split(/[\s,]+/).filter(Boolean);
  if (a === undefined || b === undefined || c === undefined) return undefined;
  let rgb: Rgb;
  if (fn[1] === "oklch") rgb = oklchToLinear(num(a, 1), num(b, 0.4), angleToDegrees(c));
  else if (fn[1]!.startsWith("hsl")) {
    const h = ((angleToDegrees(a) % 360) + 360) % 360;
    rgb = hslToRgb(h, clamp(parseFloat(b) / 100), clamp(parseFloat(c) / 100)).map(linear) as Rgb;
  } else rgb = [a, b, c].map((t) => linear(clamp(num(t, 255) / 255))) as Rgb;
  return rgb.every(Number.isFinite) ? rgb : undefined;
}

/** WCAG contrast of white and of black text on `color`; undefined when it cannot be parsed. */
export function contrastOn(color: string): { white: number; black: number } | undefined {
  const rgb = toLinear(color);
  if (!rgb) return undefined;
  const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  return { white: 1.05 / (lum + 0.05), black: (lum + 0.05) / 0.05 };
}

/** White when it reaches WCAG AA on `color`, else whichever of white and black is stronger. */
export function readableOn(color: string): "#fff" | "#000" | undefined {
  const c = contrastOn(color);
  return c && (c.white >= 4.5 || c.white >= c.black ? "#fff" : "#000");
}
