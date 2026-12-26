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
  /** Nearest CSS named color by CIE76 Lab distance; deltaE 0 is exact. */
  readonly nearestNamedColor: {
    readonly name: string;
    readonly hex: string;
    readonly deltaE: number;
  };
  readonly colorVision: {
    readonly protanopia: string;
    readonly deuteranopia: string;
    readonly tritanopia: string;
    readonly achromatopsia: string;
  };
  /** YIQ (NTSC) components. */
  readonly yiq: { readonly y: number; readonly i: number; readonly q: number };
  /** YCbCr (JPEG, full range) components. */
  readonly ycbcr: { readonly y: number; readonly cb: number; readonly cr: number };
  /** Mixes with white / black / 50% gray at 25%, 50%, 75%, as hex colors. */
  readonly tints: readonly [string, string, string];
  readonly shades: readonly [string, string, string];
  readonly tones: readonly [string, string, string];
  /** Nearest web-safe color (channels multiples of 51) and whether exact. */
  readonly websafe: { readonly hex: string; readonly exact: boolean };
  /** RGB channels as percentages 0-100. */
  readonly rgbPercent: readonly [number, number, number];
  /** Three nearest CSS named colors by CIE76 Lab distance. */
  readonly nearestNamedColors: readonly {
    readonly name: string;
    readonly hex: string;
    readonly deltaE: number;
  }[];
  /** Basic hue name (red, orange, ..., magenta) or "achromatic". */
  readonly hueName: string;
  readonly isGrayscale: boolean;
  /** CIE76 delta E against pure black and pure white. */
  readonly deltaEBlack: number;
  readonly deltaEWhite: number;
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
    nearestNamedColor: nearestNamedColor(rgb),
    colorVision: {
      protanopia: simulateColorVision(rgb, "protanopia"),
      deuteranopia: simulateColorVision(rgb, "deuteranopia"),
      tritanopia: simulateColorVision(rgb, "tritanopia"),
      achromatopsia: grayscaleHex(luminance),
    },
    yiq: rgbToYiq(rgb),
    ycbcr: rgbToYcbcr(rgb),
    tints: mixScale(rgb, { red: 255, green: 255, blue: 255 }),
    shades: mixScale(rgb, { red: 0, green: 0, blue: 0 }),
    tones: mixScale(rgb, { red: 128, green: 128, blue: 128 }),
    websafe: nearestWebsafe(rgb),
    rgbPercent: [rgb.red / 2.55, rgb.green / 2.55, rgb.blue / 2.55],
    nearestNamedColors: nearestNamedColors(rgb, 3),
    hueName: hueNameOf(hsl.hue, hsl.saturation),
    isGrayscale: rgb.red === rgb.green && rgb.green === rgb.blue,
    deltaEBlack: deltaETo(rgb, { red: 0, green: 0, blue: 0 }),
    deltaEWhite: deltaETo(rgb, { red: 255, green: 255, blue: 255 }),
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

/**
 * The 148 CSS Color 4 named colors (name:rrggbb), from the W3C
 * specification table. Nearest is by CIE76 distance in Lab (D65).
 */
const NAMED_COLORS =
  "aliceblue:f0f8ff antiquewhite:faebd7 aqua:00ffff aquamarine:7fffd4 azure:f0ffff beige:f5f5dc bisque:ffe4c4 black:000000 blanchedalmond:ffebcd blue:0000ff blueviolet:8a2be2 brown:a52a2a burlywood:deb887 cadetblue:5f9ea0 chartreuse:7fff00 chocolate:d2691e coral:ff7f50 cornflowerblue:6495ed cornsilk:fff8dc crimson:dc143c cyan:00ffff darkblue:00008b darkcyan:008b8b darkgoldenrod:b8860b darkgray:a9a9a9 darkgreen:006400 darkgrey:a9a9a9 darkkhaki:bdb76b darkmagenta:8b008b darkolivegreen:556b2f darkorange:ff8c00 darkorchid:9932cc darkred:8b0000 darksalmon:e9967a darkseagreen:8fbc8f darkslateblue:483d8b darkslategray:2f4f4f darkslategrey:2f4f4f darkturquoise:00ced1 darkviolet:9400d3 deeppink:ff1493 deepskyblue:00bfff dimgray:696969 dimgrey:696969 dodgerblue:1e90ff firebrick:b22222 floralwhite:fffaf0 forestgreen:228b22 fuchsia:ff00ff gainsboro:dcdcdc ghostwhite:f8f8ff gold:ffd700 goldenrod:daa520 gray:808080 green:008000 greenyellow:adff2f grey:808080 honeydew:f0fff0 hotpink:ff69b4 indianred:cd5c5c indigo:4b0082 ivory:fffff0 khaki:f0e68c lavender:e6e6fa lavenderblush:fff0f5 lawngreen:7cfc00 lemonchiffon:fffacd lightblue:add8e6 lightcoral:f08080 lightcyan:e0ffff lightgoldenrodyellow:fafad2 lightgray:d3d3d3 lightgreen:90ee90 lightgrey:d3d3d3 lightpink:ffb6c1 lightsalmon:ffa07a lightseagreen:20b2aa lightskyblue:87cefa lightslategray:778899 lightslategrey:778899 lightsteelblue:b0c4de lightyellow:ffffe0 lime:00ff00 limegreen:32cd32 linen:faf0e6 magenta:ff00ff maroon:800000 mediumaquamarine:66cdaa mediumblue:0000cd mediumorchid:ba55d3 mediumpurple:9370db mediumseagreen:3cb371 mediumslateblue:7b68ee mediumspringgreen:00fa9a mediumturquoise:48d1cc mediumvioletred:c71585 midnightblue:191970 mintcream:f5fffa mistyrose:ffe4e1 moccasin:ffe4b5 navajowhite:ffdead navy:000080 oldlace:fdf5e6 olive:808000 olivedrab:6b8e23 orange:ffa500 orangered:ff4500 orchid:da70d6 palegoldenrod:eee8aa palegreen:98fb98 paleturquoise:afeeee palevioletred:db7093 papayawhip:ffefd5 peachpuff:ffdab9 peru:cd853f pink:ffc0cb plum:dda0dd powderblue:b0e0e6 purple:800080 rebeccapurple:663399 red:ff0000 rosybrown:bc8f8f royalblue:4169e1 saddlebrown:8b4513 salmon:fa8072 sandybrown:f4a460 seagreen:2e8b57 seashell:fff5ee sienna:a0522d silver:c0c0c0 skyblue:87ceeb slateblue:6a5acd slategray:708090 slategrey:708090 snow:fffafa springgreen:00ff7f steelblue:4682b4 tan:d2b48c teal:008080 thistle:d8bfd8 tomato:ff6347 turquoise:40e0d0 violet:ee82ee wheat:f5deb3 white:ffffff whitesmoke:f5f5f5 yellow:ffff00 yellowgreen:9acd32";

export function nearestNamedColor(rgb: Rgb): ColorData["nearestNamedColor"] {
  const lab = xyzToLab(rgbToXyz(rgb));
  let best = { name: "black", hex: "000000", deltaE: Number.POSITIVE_INFINITY };
  for (const entry of NAMED_COLORS.split(" ")) {
    const [name, hex] = entry.split(":") as [string, string];
    const candidate = {
      red: Number.parseInt(hex.slice(0, 2), 16),
      green: Number.parseInt(hex.slice(2, 4), 16),
      blue: Number.parseInt(hex.slice(4, 6), 16),
    };
    const other = xyzToLab(rgbToXyz(candidate));
    const deltaE = Math.hypot(lab.l - other.l, lab.a - other.a, lab.b - other.b);
    if (deltaE < best.deltaE) best = { name, hex, deltaE };
  }
  return best;
}

function rgbToYiq(rgb: Rgb): ColorData["yiq"] {
  return {
    y: 0.299 * rgb.red + 0.587 * rgb.green + 0.114 * rgb.blue,
    i: 0.596 * rgb.red - 0.274 * rgb.green - 0.322 * rgb.blue,
    q: 0.211 * rgb.red - 0.523 * rgb.green + 0.312 * rgb.blue,
  };
}

function rgbToYcbcr(rgb: Rgb): ColorData["ycbcr"] {
  return {
    y: 0.299 * rgb.red + 0.587 * rgb.green + 0.114 * rgb.blue,
    cb: 128 - 0.168736 * rgb.red - 0.331264 * rgb.green + 0.5 * rgb.blue,
    cr: 128 + 0.5 * rgb.red - 0.418688 * rgb.green - 0.081312 * rgb.blue,
  };
}

function mixScale(rgb: Rgb, target: Rgb): readonly [string, string, string] {
  const mix = (t: number): string =>
    rgbToHex({
      red: Math.round(rgb.red + (target.red - rgb.red) * t),
      green: Math.round(rgb.green + (target.green - rgb.green) * t),
      blue: Math.round(rgb.blue + (target.blue - rgb.blue) * t),
    });
  return [mix(0.25), mix(0.5), mix(0.75)];
}

function nearestWebsafe(rgb: Rgb): ColorData["websafe"] {
  const snapped = {
    red: Math.round(rgb.red / 51) * 51,
    green: Math.round(rgb.green / 51) * 51,
    blue: Math.round(rgb.blue / 51) * 51,
  };
  return {
    hex: rgbToHex(snapped),
    exact: snapped.red === rgb.red && snapped.green === rgb.green && snapped.blue === rgb.blue,
  };
}

function deltaETo(rgb: Rgb, other: Rgb): number {
  const a = xyzToLab(rgbToXyz(rgb));
  const b = xyzToLab(rgbToXyz(other));
  return Math.hypot(a.l - b.l, a.a - b.a, a.b - b.b);
}

function nearestNamedColors(rgb: Rgb, count: number): ColorData["nearestNamedColors"] {
  const lab = xyzToLab(rgbToXyz(rgb));
  const scored: { name: string; hex: string; deltaE: number }[] = [];
  for (const entry of NAMED_COLORS.split(" ")) {
    const [name, hex] = entry.split(":") as [string, string];
    const candidate = {
      red: Number.parseInt(hex.slice(0, 2), 16),
      green: Number.parseInt(hex.slice(2, 4), 16),
      blue: Number.parseInt(hex.slice(4, 6), 16),
    };
    const other = xyzToLab(rgbToXyz(candidate));
    scored.push({
      name,
      hex,
      deltaE: Math.hypot(lab.l - other.l, lab.a - other.a, lab.b - other.b),
    });
  }
  return scored.toSorted((a, b) => a.deltaE - b.deltaE).slice(0, count);
}

function hueNameOf(hue: number, saturation: number): string {
  if (saturation < 0.05) return "achromatic";
  const names = [
    "red",
    "orange",
    "yellow",
    "chartreuse",
    "green",
    "spring green",
    "cyan",
    "azure",
    "blue",
    "violet",
    "magenta",
    "rose",
  ] as const;
  return names[Math.floor(((hue + 15) % 360) / 30)]!;
}
