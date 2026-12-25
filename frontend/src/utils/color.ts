export interface Palette {
  hex: string;
  r: (opacity: number) => string;
  heroGradient: string;
  hslChannels: string;
  glowShadow: string;
}

export type RgbTuple = [number, number, number];

const DARK_SURFACE_RGB: RgbTuple = [9, 11, 18]; // #090b12
const LIGHT_SURFACE_RGB: RgbTuple = [248, 250, 252]; // #f8fafc

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function rgbToHex([r, g, b]: RgbTuple): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl([r, g, b]: RgbTuple): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  if (max === min) return [0, 0, l];

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  switch (max) {
    case rn:
      h = (gn - bn) / d + (gn < bn ? 6 : 0);
      break;
    case gn:
      h = (bn - rn) / d + 2;
      break;
    default:
      h = (rn - gn) / d + 4;
      break;
  }
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): RgbTuple {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

export function parseColorToRgb(color: string): RgbTuple | null {
  const trimmed = color.trim();
  if (!trimmed) return null;

  const hex3 = /^#?([a-f\d])([a-f\d])([a-f\d])$/i.exec(trimmed);
  if (hex3) {
    return [
      parseInt(hex3[1] + hex3[1], 16),
      parseInt(hex3[2] + hex3[2], 16),
      parseInt(hex3[3] + hex3[3], 16),
    ];
  }

  const hex6 = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(trimmed);
  if (hex6) {
    return [
      parseInt(hex6[1], 16),
      parseInt(hex6[2], 16),
      parseInt(hex6[3], 16),
    ];
  }

  const rgbMatch = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(trimmed);
  if (rgbMatch) {
    return [
      clamp(Math.round(Number(rgbMatch[1])), 0, 255),
      clamp(Math.round(Number(rgbMatch[2])), 0, 255),
      clamp(Math.round(Number(rgbMatch[3])), 0, 255),
    ];
  }

  const hslMatch = /^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%/i.exec(trimmed);
  if (hslMatch) {
    const h = (((Number(hslMatch[1]) % 360) + 360) % 360) / 360;
    const s = clamp(Number(hslMatch[2]) / 100, 0, 1);
    const l = clamp(Number(hslMatch[3]) / 100, 0, 1);
    return hslToRgb(h, s, l);
  }

  // Bare CSS custom-property HSL triplet, e.g. "258 90% 56%" or "258 90% 56% / 0.5"
  const bareHslMatch = /^([\d.]+)(?:deg)?\s+([\d.]+)%\s+([\d.]+)%(?:\s*\/\s*[\d.]+%?)?$/i.exec(trimmed);
  if (bareHslMatch) {
    const h = (((Number(bareHslMatch[1]) % 360) + 360) % 360) / 360;
    const s = clamp(Number(bareHslMatch[2]) / 100, 0, 1);
    const l = clamp(Number(bareHslMatch[3]) / 100, 0, 1);
    return hslToRgb(h, s, l);
  }

  return null;
}

export function relativeLuminance([r, g, b]: RgbTuple): number {
  const linearize = (channel: number) => {
    const srgb = clamp(channel / 255, 0, 1);
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

export function contrastRatio(a: RgbTuple, b: RgbTuple): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Returns whether light or dark foreground ink achieves stronger contrast
 * against a given background color.
 */
export function getContrastInk(color: string): "light" | "dark" {
  const rgb = parseColorToRgb(color);
  if (!rgb) return "light";
  const lightInkContrast = contrastRatio(rgb, [255, 255, 255]);
  const darkInkContrast = contrastRatio(rgb, DARK_SURFACE_RGB);
  return darkInkContrast > lightInkContrast ? "dark" : "light";
}

/**
 * Guarantees a dynamic cover/AI color meets WCAG contrast against a dark or light surface.
 * Dark purple, black, gray, white, and pastel colors are lifted/deepened automatically.
 */
export function calibrateAccentForSurface(
  rawColor: string | undefined,
  surface: "dark" | "light",
  options?: { minContrast?: number; fallback?: string },
): string {
  const fallback = options?.fallback ?? "hsl(var(--primary))";
  const minContrast = options?.minContrast ?? 5.5;
  const trimmed = rawColor?.trim();

  if (!trimmed || trimmed === "primary") return fallback;

  const rgb = parseColorToRgb(trimmed);
  if (!rgb) return fallback;

  const refBg = surface === "dark" ? DARK_SURFACE_RGB : LIGHT_SURFACE_RGB;
  let [h, s, l] = rgbToHsl(rgb);

  if (s < 0.14) {
    // Near-achromatic (black / gray / white): keep clean neutral rather than muddy gray
    s = Math.min(s, 0.12);
    l = surface === "dark" ? Math.max(l, 0.78) : Math.min(l, 0.34);
  } else if (surface === "dark") {
    s = Math.max(s, 0.48);
    l = clamp(l, 0.66, 0.84);
  } else {
    s = Math.max(s, 0.45);
    l = clamp(l, 0.24, 0.44);
  }

  let candidate = hslToRgb(h, s, l);
  let guard = 0;
  while (contrastRatio(candidate, refBg) < minContrast && guard < 24) {
    l = surface === "dark" ? Math.min(0.94, l + 0.03) : Math.max(0.14, l - 0.03);
    candidate = hslToRgb(h, s, l);
    guard += 1;
    if ((surface === "dark" && l >= 0.94) || (surface === "light" && l <= 0.14)) {
      break;
    }
  }

  return rgbToHex(candidate);
}

export function hexToRgba(hex: string, opacity: number): string {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m
    ? `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${opacity})`
    : `rgba(139,92,246,${opacity})`;
}

export function hexToHslChannels(hex: string): string {
  hex = hex.replace(/^#/, "");
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  let h = 0,
    s;
  const l = (max + min) / 2;

  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

const DEFAULT_PALETTE_RGB: RgbTuple = [124, 58, 237]; // #7c3aed

function resolvePaletteRgb(color: string): RgbTuple {
  const direct = parseColorToRgb(color);
  if (direct) return direct;

  if (typeof document !== "undefined") {
    const cssPrimary = getCssVariable("--primary");
    const parsedPrimary = parseColorToRgb(cssPrimary);
    if (parsedPrimary) return parsedPrimary;
  }

  return DEFAULT_PALETTE_RGB;
}

export function buildPalette(color: string): Palette {
  const rgb = resolvePaletteRgb(color);
  const hex = rgbToHex(rgb);
  const [h, s, l] = rgbToHsl(rgb);
  const hslChannels = `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
  const r = (op: number) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${op})`;
  return {
    hex,
    r,
    hslChannels,
    heroGradient: `linear-gradient(180deg, ${r(0.62)} 0%, ${r(0.22)} 48%, transparent 100%)`,
    glowShadow: `0 8px 28px -6px ${r(0.55)}`,
  };
}

function colorWithOpacity(color: string, opacity: number) {
  if (color.startsWith("#")) {
    return hexToRgba(color, opacity);
  }

  if (color.startsWith("hsl")) {
    return color.replace("hsl(", "hsla(").replace(")", ` / ${opacity})`);
  }

  return color;
}

function extractHslChannels(color: string) {
  if (color.startsWith("hsl")) {
    return color.replace("hsl(", "").replace(")", "");
  }

  return hexToHslChannels(color);
}

export function buildPaletteWithColor(color: string): Palette {
  const r = (opacity: number) => colorWithOpacity(color, opacity);

  return {
    hex: color,
    r,
    hslChannels: extractHslChannels(color),
    heroGradient: `
      linear-gradient(
        180deg,
        ${r(0.62)} 0%,
        ${r(0.22)} 48%,
        transparent 100%
      )
    `,
    glowShadow: `0 8px 28px -6px ${r(0.55)}`,
  };
}

export function getCssVariable(name: string) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

export function getThemePrimary() {
  return getComputedStyle(document.documentElement)
    .getPropertyValue("--color-primary")
    .trim();
}
