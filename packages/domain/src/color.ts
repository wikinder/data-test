import { err, ok, type Result } from "./result";

export interface Rgb {
  readonly red: number;
  readonly green: number;
  readonly blue: number;
}

export interface ColorData {
  readonly canonical: string;
  readonly hex: string;
  readonly rgb: Rgb;
  readonly hsl: { readonly hue: number; readonly saturation: number; readonly lightness: number };
  readonly hsv: { readonly hue: number; readonly saturation: number; readonly value: number };
  readonly relativeLuminance: number;
  readonly contrastWithBlack: number;
  readonly contrastWithWhite: number;
  readonly inverted: string;
  readonly complementary: string;
  readonly cmyk: {
    readonly cyan: number;
    readonly magenta: number;
    readonly yellow: number;
    readonly key: number;
  };
  readonly grayscale: string;
  readonly xyz: { readonly x: number; readonly y: number; readonly z: number };
  readonly lab: { readonly l: number; readonly a: number; readonly b: number };
  readonly lch: { readonly l: number; readonly c: number; readonly h: number };
  readonly hwb: { readonly hue: number; readonly whiteness: number; readonly blackness: number };
  readonly oklab: { readonly l: number; readonly a: number; readonly b: number };
  readonly oklch: { readonly l: number; readonly c: number; readonly h: number };
  readonly ansi256: number;
  /**
   * Simulated appearance under color vision deficiency (Machado et al.
   * 2009 matrices at severity 1.0, applied in sRGB space), as hex colors.
   * Achromatopsia is the same-luminance grayscale.
   */
  /** Hue rotations in HSL space, as hex colors. */
  readonly harmonies: {
    readonly analogous: readonly [string, string];
    readonly splitComplementary: readonly [string, string];
    readonly triadic: readonly [string, string];
    readonly tetradic: readonly [string, string, string];
  };
  /** WCAG 2.x contrast grades against black and white text/background. */
  readonly wcag: {
    readonly onBlack: { readonly aaLarge: boolean; readonly aa: boolean; readonly aaa: boolean };
    readonly onWhite: { readonly aaLarge: boolean; readonly aa: boolean; readonly aaa: boolean };
  };
  readonly colorVision: {
    readonly protanopia: string;
    readonly deuteranopia: string;
    readonly tritanopia: string;
    readonly achromatopsia: string;
  };
}

export type ColorVisionKind = "protanopia" | "deuteranopia" | "tritanopia";

const COLOR_VISION_MATRICES: Readonly<
  Record<ColorVisionKind, readonly (readonly [number, number, number])[]>
> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

export function simulateColorVision(rgb: Rgb, kind: ColorVisionKind): string {
  const matrix = COLOR_VISION_MATRICES[kind];
  const channels = [rgb.red / 255, rgb.green / 255, rgb.blue / 255];
  const simulated = matrix.map((row) =>
    Math.round(
      Math.min(
        1,
        Math.max(
          0,
          row.reduce((acc, coefficient, i) => acc + coefficient * (channels[i] ?? 0), 0),
        ),
      ) * 255,
    ),
  );
  return rgbToHex({ red: simulated[0] ?? 0, green: simulated[1] ?? 0, blue: simulated[2] ?? 0 });
}

const COLOR_PATTERN = /^#?([0-9a-fA-F]{6})$/;

export function parseColor(input: string): Result<ColorData> {
  const match = COLOR_PATTERN.exec(input);
  if (!match?.[1])
    return err("Expected a six-digit hexadecimal color, with or without a leading #.");
  const hex = match[1].toLowerCase();
  const rgb = {
    red: Number.parseInt(hex.slice(0, 2), 16),
    green: Number.parseInt(hex.slice(2, 4), 16),
    blue: Number.parseInt(hex.slice(4, 6), 16),
  };
  const hsl = rgbToHsl(rgb);
  const hsv = rgbToHsv(rgb);
  const luminance = relativeLuminance(rgb);
  return ok({
    canonical: `#${hex}`,
    hex,
    rgb,
    hsl,
    hsv,
    relativeLuminance: luminance,
    contrastWithBlack: contrastRatio(luminance, 0),
    contrastWithWhite: contrastRatio(1, luminance),
    inverted: rgbToHex({ red: 255 - rgb.red, green: 255 - rgb.green, blue: 255 - rgb.blue }),
    complementary: hslToHex({
      hue: mod(hsl.hue + 180, 360),
      saturation: hsl.saturation,
      lightness: hsl.lightness,
    }),
    cmyk: rgbToCmyk(rgb),
    grayscale: grayscaleHex(luminance),
    xyz: rgbToXyz(rgb),
    lab: xyzToLab(rgbToXyz(rgb)),
    lch: labToLch(xyzToLab(rgbToXyz(rgb))),
    hwb: rgbToHwb(rgb),
    oklab: rgbToOklab(rgb),
    oklch: oklabToOklch(rgbToOklab(rgb)),
    ansi256: rgbToAnsi256(rgb),
    harmonies: {
      analogous: [rotateHue(hsl, -30), rotateHue(hsl, 30)],
      splitComplementary: [rotateHue(hsl, 150), rotateHue(hsl, 210)],
      triadic: [rotateHue(hsl, 120), rotateHue(hsl, 240)],
      tetradic: [rotateHue(hsl, 90), rotateHue(hsl, 180), rotateHue(hsl, 270)],
    },
    wcag: {
      onBlack: wcagGrades(contrastRatio(luminance, 0)),
      onWhite: wcagGrades(contrastRatio(1, luminance)),
    },
    colorVision: {
      protanopia: simulateColorVision(rgb, "protanopia"),
      deuteranopia: simulateColorVision(rgb, "deuteranopia"),
      tritanopia: simulateColorVision(rgb, "tritanopia"),
      achromatopsia: grayscaleHex(luminance),
    },
  });
}

function rotateHue(hsl: ColorData["hsl"], degrees: number): string {
  return hslToHex({ ...hsl, hue: mod(hsl.hue + degrees, 360) });
}

/** WCAG thresholds: AA large text 3:1, AA normal text 4.5:1, AAA 7:1. */
export function wcagGrades(ratio: number): ColorData["wcag"]["onBlack"] {
  return { aaLarge: ratio >= 3, aa: ratio >= 4.5, aaa: ratio >= 7 };
}

export function rgbToHex(rgb: Rgb): string {
  return `#${[rgb.red, rgb.green, rgb.blue]
    .map((channel) => clampChannel(channel).toString(16).padStart(2, "0"))
    .join("")}`;
}

export function relativeLuminance(rgb: Rgb): number {
  return 0.2126 * linearize(rgb.red) + 0.7152 * linearize(rgb.green) + 0.0722 * linearize(rgb.blue);
}

export function contrastRatio(firstLuminance: number, secondLuminance: number): number {
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

export function rgbToCmyk(rgb: Rgb): ColorData["cmyk"] {
  const red = rgb.red / 255;
  const green = rgb.green / 255;
  const blue = rgb.blue / 255;
  const key = 1 - Math.max(red, green, blue);
  if (key === 1) return { cyan: 0, magenta: 0, yellow: 0, key: 1 };
  return {
    cyan: (1 - red - key) / (1 - key),
    magenta: (1 - green - key) / (1 - key),
    yellow: (1 - blue - key) / (1 - key),
    key,
  };
}

/** Gray with the same WCAG relative luminance, re-encoded to sRGB. */
function grayscaleHex(luminance: number): string {
  const srgb = luminance <= 0.0031308 ? luminance * 12.92 : 1.055 * luminance ** (1 / 2.4) - 0.055;
  const channel = Math.round(srgb * 255);
  return rgbToHex({ red: channel, green: channel, blue: channel });
}

function rgbToHsl(rgb: Rgb): ColorData["hsl"] {
  const { hue, max, min, delta } = hueComponents(rgb);
  const lightness = (max + min) / 2;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  return { hue, saturation: clamp01(saturation), lightness };
}

function rgbToHsv(rgb: Rgb): ColorData["hsv"] {
  const { hue, max, delta } = hueComponents(rgb);
  return { hue, saturation: max === 0 ? 0 : delta / max, value: max };
}

function hueComponents(rgb: Rgb): { hue: number; max: number; min: number; delta: number } {
  const red = rgb.red / 255;
  const green = rgb.green / 255;
  const blue = rgb.blue / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  let hue = 0;
  if (delta !== 0) {
    if (max === red) hue = 60 * mod((green - blue) / delta, 6);
    else if (max === green) hue = 60 * ((blue - red) / delta + 2);
    else hue = 60 * ((red - green) / delta + 4);
  }
  return { hue: mod(hue, 360), max, min, delta };
}

function hslToHex(hsl: ColorData["hsl"]): string {
  const chroma = (1 - Math.abs(2 * hsl.lightness - 1)) * hsl.saturation;
  const secondary = chroma * (1 - Math.abs(mod(hsl.hue / 60, 2) - 1));
  const match = hsl.lightness - chroma / 2;
  let components: readonly [number, number, number];
  if (hsl.hue < 60) components = [chroma, secondary, 0];
  else if (hsl.hue < 120) components = [secondary, chroma, 0];
  else if (hsl.hue < 180) components = [0, chroma, secondary];
  else if (hsl.hue < 240) components = [0, secondary, chroma];
  else if (hsl.hue < 300) components = [secondary, 0, chroma];
  else components = [chroma, 0, secondary];
  return rgbToHex({
    red: Math.round((components[0] + match) * 255),
    green: Math.round((components[1] + match) * 255),
    blue: Math.round((components[2] + match) * 255),
  });
}

function linearize(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function clampChannel(channel: number): number {
  return Math.min(255, Math.max(0, Math.round(channel)));
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function mod(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

/** CIE XYZ (D65) from sRGB, scaled so white Y is 1. */
export function rgbToXyz(rgb: Rgb): ColorData["xyz"] {
  const r = linearize(rgb.red);
  const g = linearize(rgb.green);
  const b = linearize(rgb.blue);
  return {
    x: 0.4124564 * r + 0.3575761 * g + 0.1804375 * b,
    y: 0.2126729 * r + 0.7151522 * g + 0.072175 * b,
    z: 0.0193339 * r + 0.119192 * g + 0.9503041 * b,
  };
}

/** CIE L*a*b* (D65 white point). */
export function xyzToLab(xyz: ColorData["xyz"]): ColorData["lab"] {
  const fx = labF(xyz.x / 0.95047);
  const fy = labF(xyz.y / 1);
  const fz = labF(xyz.z / 1.08883);
  return { l: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

/** CIE LCh(ab) from L*a*b*. */
export function labToLch(lab: ColorData["lab"]): ColorData["lch"] {
  return {
    l: lab.l,
    c: Math.hypot(lab.a, lab.b),
    h: mod((Math.atan2(lab.b, lab.a) * 180) / Math.PI, 360),
  };
}

function labF(t: number): number {
  return t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t) / 116 + 16 / 116;
}

export function rgbToHwb(rgb: Rgb): ColorData["hwb"] {
  const { hue, max, min } = hueComponents(rgb);
  return { hue, whiteness: min, blackness: 1 - max };
}

/** Oklab (Björn Ottosson) from sRGB. */
export function rgbToOklab(rgb: Rgb): ColorData["oklab"] {
  const r = linearize(rgb.red);
  const g = linearize(rgb.green);
  const b = linearize(rgb.blue);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

export function oklabToOklch(oklab: ColorData["oklab"]): ColorData["oklch"] {
  return {
    l: oklab.l,
    c: Math.hypot(oklab.a, oklab.b),
    h: mod((Math.atan2(oklab.b, oklab.a) * 180) / Math.PI, 360),
  };
}

/** Nearest xterm 256-color palette index (6x6x6 cube or grayscale ramp). */
function ansiCubeIndex(channel: number): number {
  return channel < 48 ? 0 : channel < 115 ? 1 : Math.min(5, Math.round((channel - 35) / 40));
}

function ansiCubeValue(index: number): number {
  return index === 0 ? 0 : 55 + index * 40;
}

export function rgbToAnsi256(rgb: Rgb): number {
  const cube = ansiCubeIndex;
  const cubeValue = ansiCubeValue;
  const [ri, gi, bi] = [cube(rgb.red), cube(rgb.green), cube(rgb.blue)];
  const cubeDistance =
    (cubeValue(ri) - rgb.red) ** 2 +
    (cubeValue(gi) - rgb.green) ** 2 +
    (cubeValue(bi) - rgb.blue) ** 2;
  const grayIndex = Math.round(((rgb.red + rgb.green + rgb.blue) / 3 - 8) / 10);
  const clampedGray = Math.min(23, Math.max(0, grayIndex));
  const grayValue = 8 + clampedGray * 10;
  const grayDistance =
    (grayValue - rgb.red) ** 2 + (grayValue - rgb.green) ** 2 + (grayValue - rgb.blue) ** 2;
  return grayDistance < cubeDistance ? 232 + clampedGray : 16 + 36 * ri + 6 * gi + bi;
}
