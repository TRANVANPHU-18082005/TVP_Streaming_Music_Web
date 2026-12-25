import { useState, useEffect } from "react";
import { calibrateAccentForSurface } from "@/utils/color";

export interface ImageColorResult {
  /** Raw extracted vibrant color (hex), or "" while loading / on CORS failure */
  color: string;
  /** WCAG-calibrated accent safe against dark/media canvases */
  darkAccent: string;
  /** WCAG-calibrated accent safe against light canvases */
  lightAccent: string;
  /** True when the raw image color is considered light */
  isLight: boolean;
}

const EMPTY_RESULT: ImageColorResult = {
  color: "",
  darkAccent: "",
  lightAccent: "",
  isLight: false,
};

/**
 * Extracts a vibrant representative color from an image URL using a hidden Canvas.
 * Uses saturation-weighted sampling so colorful covers do not collapse to muddy gray/brown.
 */
export function useImageColor(imageUrl?: string): ImageColorResult {
  const [result, setResult] = useState<ImageColorResult>(EMPTY_RESULT);

  useEffect(() => {
    if (!imageUrl) {
      setResult(EMPTY_RESULT);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "Anonymous";

    img.onload = () => {
      if (cancelled) return;

      const canvas = document.createElement("canvas");
      canvas.width = Math.min(img.width, 100);
      canvas.height = Math.min(img.height, 100);

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      try {
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let wr = 0,
          wg = 0,
          wb = 0,
          wSum = 0;
        let ar = 0,
          ag = 0,
          ab = 0,
          aCount = 0;

        // Sample every 4th pixel for performance
        const step = 4 * 4;
        for (let i = 0; i < data.length; i += step) {
          if (data[i + 3] < 128) continue;

          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          ar += r;
          ag += g;
          ab += b;
          aCount++;

          const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          if (lum < 0.06 || lum > 0.94) continue;

          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const saturation = max === 0 ? 0 : (max - min) / max;
          const weight = 0.2 + saturation * 2.5;

          wr += r * weight;
          wg += g * weight;
          wb += b * weight;
          wSum += weight;
        }

        let r = 0,
          g = 0,
          b = 0;
        if (wSum > 0) {
          r = Math.floor(wr / wSum);
          g = Math.floor(wg / wSum);
          b = Math.floor(wb / wSum);
        } else if (aCount > 0) {
          r = Math.floor(ar / aCount);
          g = Math.floor(ag / aCount);
          b = Math.floor(ab / aCount);
        } else {
          if (!cancelled) setResult(EMPTY_RESULT);
          return;
        }

        const hex = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
        const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

        if (!cancelled) {
          setResult({
            color: hex,
            darkAccent: calibrateAccentForSurface(hex, "dark"),
            lightAccent: calibrateAccentForSurface(hex, "light"),
            isLight: luminance > 0.6,
          });
        }
      } catch {
        // Fallback for CORS errors
        if (!cancelled) setResult(EMPTY_RESULT);
      }
    };

    img.onerror = () => {
      if (!cancelled) setResult(EMPTY_RESULT);
    };

    img.src = imageUrl;
    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  return result;
}
