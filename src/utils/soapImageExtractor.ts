import { SOAP_PRODUCTS, SoapId } from '../data/products';

export interface ExtractedSoapAssets {
  frontCard: string;
  topCard: string;
  frontCutout: string;
  topCutout: string;
  /** Tightly trimmed wrapped front cutout */
  trimmedFrontCutout: string;
  trimmedFrontAspect: number;
  /** Tightly trimmed horizontal botanical side-detail cutout */
  trimmedTopCutout: string;
  trimmedTopAspect: number;
  /** Tightly trimmed newly uploaded front-facing unwrapped soap body PNG */
  unwrappedBodyCutout: string;
  unwrappedBodyAspect: number;
  unwrappedCanvas: HTMLCanvasElement;
  /** Clean cropped original cotton paper-band label canvas for 3D packaging wrap */
  labelCanvas: HTMLCanvasElement;
  trimmedTopCanvas: HTMLCanvasElement;
}

export type ExtractedAssetMap = Record<SoapId, ExtractedSoapAssets>;

let cachedAssets: ExtractedAssetMap | null = null;
let pendingExtraction: Promise<ExtractedAssetMap | null> | null = null;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

/**
 * Decontaminates semi-transparent white-matted edges and crops tightly to visible bounds.
 */
function trimAndCleanTransparentPng(
  img: HTMLImageElement,
  maxDim = 1024,
  decontaminateWhiteHalo = true,
): {
  canvas: HTMLCanvasElement;
  aspect: number;
  dataUrl: string;
} {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const cw = Math.max(64, Math.round(img.naturalWidth * scale));
  const ch = Math.max(64, Math.round(img.naturalHeight * scale));

  const work = document.createElement('canvas');
  work.width = cw;
  work.height = ch;
  const wCtx = work.getContext('2d', { willReadFrequently: true })!;
  wCtx.drawImage(img, 0, 0, cw, ch);

  const imgData = wCtx.getImageData(0, 0, cw, ch);
  const data = imgData.data;

  let minX = cw;
  let minY = ch;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const i = (y * cw + x) * 4;
      const a = data[i + 3];
      if (decontaminateWhiteHalo && a > 0 && a < 210) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        // Un-premultiply bright white matte fringe on translucent edge pixels
        if (r > 220 && g > 220 && b > 220 && a < 90) {
          data[i + 3] = 0;
        } else {
          const af = a / 255;
          data[i] = Math.max(0, Math.min(255, Math.round((r - (1 - af) * 255) / af)));
          data[i + 1] = Math.max(0, Math.min(255, Math.round((g - (1 - af) * 255) / af)));
          data[i + 2] = Math.max(0, Math.min(255, Math.round((b - (1 - af) * 255) / af)));
        }
      }
      if (data[i + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  wCtx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    return { canvas: work, aspect: cw / ch, dataUrl: work.toDataURL('image/png') };
  }

  const tw = maxX - minX + 1;
  const th = maxY - minY + 1;
  const trimmed = document.createElement('canvas');
  trimmed.width = tw;
  trimmed.height = th;
  trimmed.getContext('2d')!.drawImage(work, minX, minY, tw, th, 0, 0, tw, th);

  return {
    canvas: trimmed,
    aspect: tw / th,
    dataUrl: trimmed.toDataURL('image/png'),
  };
}

/**
 * Extracts the crisp front-facing cream paper label panel from the wrapped product photo
 * (preserving exact OOZO typography, serif wordmark, and handwritten product script).
 */
function extractOriginalLabelPanel(trimmedFront: HTMLCanvasElement): HTMLCanvasElement {
  const w = trimmedFront.width;
  const h = trimmedFront.height;

  // Measured paper belly-band vertical span in trimmed front photos: [0.382..0.888]
  // Horizontal crop slightly inside curved edge [0.048..0.952] eliminates dark outer rim wrap shadow
  const sx = Math.round(w * 0.048);
  const sy = Math.round(h * 0.386);
  const sw = Math.max(64, Math.round(w * 0.904));
  const sh = Math.max(64, Math.round(h * 0.496));

  const outW = 1024;
  const outH = 512;
  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(trimmedFront, sx, sy, sw, sh, 0, 0, outW, outH);

  // Subtle horizontal edge vignette normalization so wrapped side-edge curvature shading blends smoothly
  const imgData = ctx.getImageData(0, 0, outW, outH);
  const d = imgData.data;

  // Measure target cream paper luminance near top-center blank paper margin
  let avgR = 0;
  let avgG = 0;
  let avgB = 0;
  let cnt = 0;
  for (let y = 18; y < 56; y++) {
    for (let x = Math.round(outW * 0.35); x < Math.round(outW * 0.65); x++) {
      const idx = (y * outW + x) * 4;
      avgR += d[idx];
      avgG += d[idx + 1];
      avgB += d[idx + 2];
      cnt++;
    }
  }
  const refR = avgR / Math.max(1, cnt);
  const refG = avgG / Math.max(1, cnt);
  const refB = avgB / Math.max(1, cnt);

  // Gently lift leftmost & rightmost 8% cylindrical photographic rolloff while keeping dark serif ink crisp
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const idx = (y * outW + x) * 4;
      const edgeFrac =
        x < outW * 0.08
          ? 1 - x / (outW * 0.08)
          : x > outW * 0.92
            ? (x - outW * 0.92) / (outW * 0.08)
            : 0;
      if (edgeFrac > 0) {
        const lum = 0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2];
        if (lum > 140) {
          const blend = edgeFrac * 0.65;
          d[idx] = Math.round(d[idx] * (1 - blend) + refR * blend);
          d[idx + 1] = Math.round(d[idx + 1] * (1 - blend) + refG * blend);
          d[idx + 2] = Math.round(d[idx + 2] * (1 - blend) + refB * blend);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

/**
 * Loads wrapped front, unwrapped front body, and horizontal detail PNGs into separated asset categories.
 */
export async function extractUploadedSoapAssets(): Promise<ExtractedAssetMap | null> {
  if (cachedAssets) return cachedAssets;
  if (pendingExtraction) return pendingExtraction;

  pendingExtraction = (async () => {
    try {
      const entries = await Promise.all(
        SOAP_PRODUCTS.map(async (product) => {
          const [wrappedImg, unwrappedImg, detailImg] = await Promise.all([
            loadImage(product.frontImage),
            loadImage(product.unwrappedImage),
            loadImage(product.detailImage),
          ]);

          const trimmedFront = trimAndCleanTransparentPng(wrappedImg, 960, false);
          const trimmedUnwrapped = trimAndCleanTransparentPng(unwrappedImg, 1024, true);
          const trimmedTop = trimAndCleanTransparentPng(detailImg, 960, true);
          const labelCanvas = extractOriginalLabelPanel(trimmedFront.canvas);

          const assets: ExtractedSoapAssets = {
            frontCard: product.frontImage,
            topCard: product.detailImage,
            frontCutout: product.frontImage,
            topCutout: product.detailImage,
            trimmedFrontCutout: trimmedFront.dataUrl,
            trimmedFrontAspect: trimmedFront.aspect,
            trimmedTopCutout: trimmedTop.dataUrl,
            trimmedTopAspect: trimmedTop.aspect,
            unwrappedBodyCutout: trimmedUnwrapped.dataUrl,
            unwrappedBodyAspect: trimmedUnwrapped.aspect,
            unwrappedCanvas: trimmedUnwrapped.canvas,
            labelCanvas,
            trimmedTopCanvas: trimmedTop.canvas,
          };

          return [product.id, assets] as const;
        }),
      );

      const map = Object.fromEntries(entries) as ExtractedAssetMap;
      cachedAssets = map;
      return map;
    } catch {
      return null;
    }
  })();

  return pendingExtraction;
}
