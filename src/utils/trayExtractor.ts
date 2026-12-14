import { CERAMIC_DISHES, CeramicDishId, CeramicDishProduct } from '../data/products';

export type TrayKind = CeramicDishId;

export interface TrayDefinition {
  id: CeramicDishId;
  dish: CeramicDishProduct;
  label: string;
  src: string;
  /** Default visible aspect ratio (width / height) after cropping transparent borders */
  defaultAspect: number;
  /** Relative display scale so all 3 dishes sit in balanced proportion along a single row */
  displayScale: number;
  /** Soap placement inside the recessed basin (% of dish visible box) */
  soapCenterX: number;
  soapCenterY: number;
  /** Soap width (% of dish visible width) */
  soapWidthPct: number;
}

const DISH_BY_ID = Object.fromEntries(CERAMIC_DISHES.map((d) => [d.id, d])) as Record<
  CeramicDishId,
  CeramicDishProduct
>;

export const TRAY_DEFINITIONS: TrayDefinition[] = [
  {
    id: 'ripple',
    dish: DISH_BY_ID.ripple,
    label: `${DISH_BY_ID.ripple.name} — ${DISH_BY_ID.ripple.subtitle}`,
    src: DISH_BY_ID.ripple.image,
    defaultAspect: 0.994,
    displayScale: 0.91,
    soapCenterX: 50,
    soapCenterY: 49.5,
    soapWidthPct: 57,
  },
  {
    id: 'pebble',
    dish: DISH_BY_ID.pebble,
    label: `${DISH_BY_ID.pebble.name} — ${DISH_BY_ID.pebble.subtitle}`,
    src: DISH_BY_ID.pebble.image,
    defaultAspect: 1.458,
    displayScale: 1.08,
    // Slightly right of geometric bbox center to sit comfortably in the fuller ivory basin
    soapCenterX: 55.5,
    soapCenterY: 51.5,
    soapWidthPct: 48.5,
  },
  {
    id: 'dune',
    dish: DISH_BY_ID.dune,
    label: `${DISH_BY_ID.dune.name} — ${DISH_BY_ID.dune.subtitle}`,
    src: DISH_BY_ID.dune.image,
    defaultAspect: 1.191,
    displayScale: 0.95,
    soapCenterX: 50,
    soapCenterY: 50,
    soapWidthPct: 54.5,
  },
];

export interface ExtractedTrayAsset {
  id: CeramicDishId;
  cutoutUrl: string;
  aspectRatio: number;
}

export type ExtractedTrayMap = Record<CeramicDishId, ExtractedTrayAsset>;

let cachedTrays: ExtractedTrayMap | null = null;
let pendingTrays: Promise<ExtractedTrayMap | null> | null = null;

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function cleanAndTrimTrayPng(img: HTMLImageElement, maxDim = 960): {
  cutoutUrl: string;
  aspectRatio: number;
} {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(80, Math.round(img.naturalWidth * scale));
  const h = Math.max(80, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = d[i + 3];
      if (a === 0) continue;

      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);

      // Strip bright white anti-aliased outer halo cleanly
      if (a < 130 && lum > 226 && chroma < 24) {
        d[i + 3] = 0;
        continue;
      }

      if (a < 235) {
        const af = a / 255;
        d[i] = Math.max(0, Math.min(255, Math.round((r - (1 - af) * 255) / af)));
        d[i + 1] = Math.max(0, Math.min(255, Math.round((g - (1 - af) * 255) / af)));
        d[i + 2] = Math.max(0, Math.min(255, Math.round((b - (1 - af) * 255) / af)));
      }

      if (d[i + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    return {
      cutoutUrl: canvas.toDataURL('image/png'),
      aspectRatio: w / h,
    };
  }

  const pad = 2;
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(w - cropX, maxX - minX + 1 + pad * 2);
  const cropH = Math.min(h - cropY, maxY - minY + 1 + pad * 2);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = cropW;
  outCanvas.height = cropH;
  outCanvas.getContext('2d')!.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

  return {
    cutoutUrl: outCanvas.toDataURL('image/png'),
    aspectRatio: cropW / cropH,
  };
}

/**
 * Extracts and tightly crops all three stoneware ceramic dish PNGs (Ripple, Pebble, Dune).
 */
export async function extractThreeStonewareTrays(): Promise<ExtractedTrayMap | null> {
  if (cachedTrays) return cachedTrays;
  if (pendingTrays) return pendingTrays;

  pendingTrays = (async () => {
    try {
      const results = await Promise.all(
        TRAY_DEFINITIONS.map(async (def) => {
          const img = await loadImg(def.src);
          const { cutoutUrl, aspectRatio } = cleanAndTrimTrayPng(img, 960);
          return [
            def.id,
            {
              id: def.id,
              cutoutUrl,
              aspectRatio,
            },
          ] as const;
        }),
      );
      const map = Object.fromEntries(results) as ExtractedTrayMap;
      cachedTrays = map;
      return map;
    } catch {
      return null;
    }
  })();

  return pendingTrays;
}
