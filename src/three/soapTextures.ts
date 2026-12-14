import * as THREE from 'three';
import { SoapProduct } from '../data/products';
import { ExtractedSoapAssets } from '../utils/soapImageExtractor';

export const TOP_HEIGHT_NX = 64;
export const TOP_HEIGHT_NZ = 32;

export interface Soap3DTextures {
  frontMap: THREE.CanvasTexture;
  sideBackMap: THREE.CanvasTexture;
  topCrestMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  topNormalMap: THREE.CanvasTexture;
  topRoughnessMap: THREE.CanvasTexture;
  topHeightField: Float32Array;
  labelFrontMap: THREE.CanvasTexture;
  paperWrapMap: THREE.CanvasTexture;
  /** Extracted silhouette profiles directly from the unwrapped PNG alpha mask */
  topProfile: Float32Array;
  leftProfile: Float32Array;
  rightProfile: Float32Array;
  aspect: number;
  dispose: () => void;
}

/**
 * Computes silhouette contours + dilates edge RGB colors into transparent margins
 * so bevel/edge UVs never sample transparent black fringes.
 */
function processFrontUnwrappedCanvas(
  productId: SoapProduct['id'],
  sourceCanvas: HTMLCanvasElement,
  size: number,
  profileSamples = 64,
): {
  canvas: HTMLCanvasElement;
  topProfile: Float32Array;
  leftProfile: Float32Array;
  rightProfile: Float32Array;
} {
  const sw = sourceCanvas.width;
  const sh = sourceCanvas.height;
  const srcCtx = sourceCanvas.getContext('2d', { willReadFrequently: true })!;
  const srcData = srcCtx.getImageData(0, 0, sw, sh).data;

  const rawTop = new Float32Array(profileSamples);
  const topProfile = new Float32Array(profileSamples);
  const leftProfile = new Float32Array(profileSamples);
  const rightProfile = new Float32Array(profileSamples);

  // Sample top crest height safely inward from rounded outer tangent corners (5%..95%)
  for (let i = 0; i < profileSamples; i++) {
    const t = 0.05 + (i / (profileSamples - 1)) * 0.90;
    const sx = Math.min(sw - 1, Math.round(t * (sw - 1)));
    let topY = sh - 1;
    for (let y = 0; y < sh; y++) {
      if (srcData[(y * sw + sx) * 4 + 3] > 90) {
        topY = y;
        break;
      }
    }
    rawTop[i] = 1 - topY / Math.max(1, sh - 1);
  }

  for (let i = 0; i < profileSamples; i++) {
    const prev = rawTop[Math.max(0, i - 1)];
    const curr = rawTop[i];
    const next = rawTop[Math.min(profileSamples - 1, i + 1)];
    topProfile[i] = 0.25 * prev + 0.5 * curr + 0.25 * next;
  }

  // Calibrate Citrus Peel top contour toward a flatter handmade rectangular top (avoiding exaggerated wavy peaks)
  if (productId === 'citrus-peel') {
    const targetFlatTop = 0.89;
    for (let i = 0; i < profileSamples; i++) {
      topProfile[i] = topProfile[i] * 0.34 + targetFlatTop * 0.66;
    }
  } else {
    // Soften extreme outer corner dip slightly while preserving natural silhouette
    for (let i = 0; i < 3; i++) {
      topProfile[i] = Math.max(topProfile[i], topProfile[3] * 0.95);
      topProfile[profileSamples - 1 - i] = Math.max(
        topProfile[profileSamples - 1 - i],
        topProfile[profileSamples - 4] * 0.95,
      );
    }
  }

  for (let j = 0; j < profileSamples; j++) {
    const sy = Math.min(sh - 1, Math.round((1 - j / (profileSamples - 1)) * (sh - 1)));
    let lx = sw - 1;
    let rx = 0;
    for (let x = 0; x < sw; x++) {
      if (srcData[(sy * sw + x) * 4 + 3] > 90) {
        if (x < lx) lx = x;
        if (x > rx) rx = x;
      }
    }
    if (rx <= lx) {
      leftProfile[j] = 0.04;
      rightProfile[j] = 0.96;
    } else {
      leftProfile[j] = lx / Math.max(1, sw - 1);
      rightProfile[j] = rx / Math.max(1, sw - 1);
    }
  }

  // Keep upper corners full-width rectangular rather than pinching inward at peak slopes
  const refIdx = Math.floor(profileSamples * 0.66);
  for (let j = Math.floor(profileSamples * 0.68); j < profileSamples; j++) {
    leftProfile[j] = Math.min(leftProfile[j], leftProfile[refIdx] + 0.02);
    rightProfile[j] = Math.max(rightProfile[j], rightProfile[refIdx] - 0.02);
  }

  // Render resized front face + 24px RGB edge dilation so UV borders never bleed white/transparent
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(sourceCanvas, 0, 0, size, size);

  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;

  const opaque = new Uint8Array(size * size);
  for (let i = 0; i < size * size; i++) {
    if (d[i * 4 + 3] > 200) {
      opaque[i] = 1;
      const x = i % size;
      const y = (i - x) / size;
      const edgeProx = Math.max(0, 1 - Math.min(x, size - 1 - x, size - 1 - y) / (size * 0.07));
      if (edgeProx > 0) {
        const boost = 1 + edgeProx * 0.04;
        d[i * 4] = Math.min(255, Math.round(d[i * 4] * boost));
        d[i * 4 + 1] = Math.min(255, Math.round(d[i * 4 + 1] * boost));
        d[i * 4 + 2] = Math.min(255, Math.round(d[i * 4 + 2] * boost));
      }
      d[i * 4 + 3] = 255;
    } else {
      d[i * 4 + 3] = 0;
    }
  }

  let currOpaque = opaque;
  for (let pass = 0; pass < 24; pass++) {
    const nextOpaque = new Uint8Array(currOpaque);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = y * size + x;
        if (currOpaque[idx]) continue;

        let sr = 0;
        let sg = 0;
        let sb = 0;
        let cnt = 0;
        const dirs = [
          y < size - 1 ? idx + size : -1,
          y > 0 ? idx - size : -1,
          x > 0 ? idx - 1 : -1,
          x < size - 1 ? idx + 1 : -1,
        ];
        for (let k = 0; k < 4; k++) {
          const ni = dirs[k];
          if (ni >= 0 && currOpaque[ni]) {
            sr += d[ni * 4];
            sg += d[ni * 4 + 1];
            sb += d[ni * 4 + 2];
            cnt++;
          }
        }
        if (cnt > 0) {
          d[idx * 4] = Math.round(sr / cnt);
          d[idx * 4 + 1] = Math.round(sg / cnt);
          d[idx * 4 + 2] = Math.round(sb / cnt);
          d[idx * 4 + 3] = 255;
          nextOpaque[idx] = 1;
        }
      }
    }
    currOpaque = nextOpaque;
  }

  let avgR = 0;
  let avgG = 0;
  let avgB = 0;
  let avgCnt = 0;
  for (let y = Math.round(size * 0.4); y < Math.round(size * 0.8); y += 4) {
    for (let x = Math.round(size * 0.2); x < Math.round(size * 0.8); x += 4) {
      const p = (y * size + x) * 4;
      avgR += d[p];
      avgG += d[p + 1];
      avgB += d[p + 2];
      avgCnt++;
    }
  }
  const fR = Math.round(avgR / Math.max(1, avgCnt));
  const fG = Math.round(avgG / Math.max(1, avgCnt));
  const fB = Math.round(avgB / Math.max(1, avgCnt));
  for (let i = 0; i < size * size; i++) {
    if (!currOpaque[i]) {
      d[i * 4] = fR;
      d[i * 4 + 1] = fG;
      d[i * 4 + 2] = fB;
      d[i * 4 + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return { canvas, topProfile, leftProfile, rightProfile };
}

/**
 * Generates seamless Left/Right/Back/Bottom textures directly from real body marbling & speckles
 * sampled from the product's own unwrapped front photograph.
 */
function buildMatchedSideBackCanvas(
  frontCanvas: HTMLCanvasElement,
  size: number,
  seedOffset: number,
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d', { willReadFrequently: true })!;

  const srcCtx = frontCanvas.getContext('2d', { willReadFrequently: true })!;
  const fw = frontCanvas.width;
  const fh = frontCanvas.height;
  const srcData = srcCtx.getImageData(0, 0, fw, fh).data;

  const outData = ctx.createImageData(size, size);
  const od = outData.data;

  const sx0 = Math.round(fw * 0.16);
  const sx1 = Math.round(fw * 0.84);
  const sy0 = Math.round(fh * 0.34);
  const sy1 = Math.round(fh * 0.92);
  const sw = sx1 - sx0;
  const sh = sy1 - sy0;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const angU = u * Math.PI * 2;
      const angV = v * Math.PI * 2;

      const waveX =
        0.5 +
        0.36 * Math.sin(angU + seedOffset + 0.55 * Math.sin(angV + seedOffset)) +
        0.12 * Math.cos(angU * 2.0 - angV);
      const waveY =
        0.5 +
        0.38 * Math.cos(angV + 0.45 * Math.sin(angU + seedOffset * 0.7)) +
        0.1 * Math.sin(angV * 2.0 + angU);

      const px = sx0 + Math.max(0, Math.min(sw - 1, Math.round(waveX * (sw - 1))));
      const py = sy0 + Math.max(0, Math.min(sh - 1, Math.round(waveY * (sh - 1))));
      const si = (py * fw + px) * 4;

      const di = (y * size + x) * 4;
      od[di] = srcData[si];
      od[di + 1] = srcData[si + 1];
      od[di + 2] = srcData[si + 2];
      od[di + 3] = 255;
    }
  }

  ctx.putImageData(outData, 0, 0);
  return out;
}

/**
 * Isolates and perspective-rectifies ONLY the upper horizontal decorative soap surface
 * from each product's detail photograph (excluding cream background, cast shadow, and vertical front edge).
 */
function buildTopCrestCanvas(
  productId: SoapProduct['id'],
  trimmedTopCanvas: HTMLCanvasElement,
  outW: number,
  outH: number,
): HTMLCanvasElement {
  const sw = trimmedTopCanvas.width;
  const sh = trimmedTopCanvas.height;
  const srcCtx = trimmedTopCanvas.getContext('2d', { willReadFrequently: true })!;
  const src = srcCtx.getImageData(0, 0, sw, sh).data;

  // Measured exact horizontal decorative top surface vertical spans (cleanly excluding vertical front edge skirt)
  const yStartFrac = productId === 'citrus-peel' ? 0.036 : productId === 'lavender-swirl' ? 0.042 : 0.036;
  const yEndFrac = productId === 'citrus-peel' ? 0.79 : productId === 'lavender-swirl' ? 0.77 : 0.80;

  const yStart = Math.round(sh * yStartFrac);
  const yEnd = Math.round(sh * yEndFrac);

  // Measure left/right opaque span per source row inside [yStart..yEnd] to rectify camera trapezoid
  const rowBounds: { lx: number; rx: number }[] = new Array(sh);
  for (let y = 0; y < sh; y++) {
    let lx = sw - 1;
    let rx = 0;
    for (let x = 0; x < sw; x++) {
      if (src[(y * sw + x) * 4 + 3] > 210) {
        if (x < lx) lx = x;
        if (x > rx) rx = x;
      }
    }
    const inset = Math.max(8, Math.round(sw * 0.016));
    if (rx - lx > inset * 4) {
      rowBounds[y] = { lx: lx + inset, rx: rx - inset };
    } else {
      rowBounds[y] = { lx: Math.round(sw * 0.04), rx: Math.round(sw * 0.96) };
    }
  }

  // Gently smooth row bounds vertically so tiny edge notches don't wobble columns
  const smoothLx = new Float32Array(sh);
  const smoothRx = new Float32Array(sh);
  for (let y = 0; y < sh; y++) {
    let sl = 0;
    let sr = 0;
    let cnt = 0;
    for (let dy = -6; dy <= 6; dy++) {
      const yy = Math.max(yStart, Math.min(yEnd, y + dy));
      sl += rowBounds[yy].lx;
      sr += rowBounds[yy].rx;
      cnt++;
    }
    smoothLx[y] = sl / cnt;
    smoothRx[y] = sr / cnt;
  }

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const outCtx = out.getContext('2d', { willReadFrequently: true })!;
  const outImg = outCtx.createImageData(outW, outH);
  const od = outImg.data;

  for (let oy = 0; oy < outH; oy++) {
    const syF = yStart + (oy / Math.max(1, outH - 1)) * (yEnd - yStart);
    const y0 = Math.floor(syF);
    const y1 = Math.min(sh - 1, y0 + 1);
    const fy = syF - y0;

    const lx = smoothLx[y0] * (1 - fy) + smoothLx[y1] * fy;
    const rx = smoothRx[y0] * (1 - fy) + smoothRx[y1] * fy;

    for (let ox = 0; ox < outW; ox++) {
      const sxF = lx + (ox / Math.max(1, outW - 1)) * (rx - lx);
      const x0 = Math.max(0, Math.min(sw - 1, Math.floor(sxF)));
      const x1 = Math.min(sw - 1, x0 + 1);
      const fx = sxF - x0;

      const i00 = (y0 * sw + x0) * 4;
      const i10 = (y0 * sw + x1) * 4;
      const i01 = (y1 * sw + x0) * 4;
      const i11 = (y1 * sw + x1) * 4;

      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      const di = (oy * outW + ox) * 4;
      od[di] = Math.round(src[i00] * w00 + src[i10] * w10 + src[i01] * w01 + src[i11] * w11);
      od[di + 1] = Math.round(
        src[i00 + 1] * w00 + src[i10 + 1] * w10 + src[i01 + 1] * w01 + src[i11 + 1] * w11,
      );
      od[di + 2] = Math.round(
        src[i00 + 2] * w00 + src[i10 + 2] * w10 + src[i01 + 2] * w01 + src[i11 + 2] * w11,
      );
      od[di + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return out;
}

/**
 * Generates calibrated Sobel normal map + matte-waxy roughness map for front/sides.
 */
function buildNormalAndRoughnessMaps(
  albedoCanvas: HTMLCanvasElement,
  baseRoughness: number,
): {
  normalCanvas: HTMLCanvasElement;
  roughnessCanvas: HTMLCanvasElement;
} {
  const w = albedoCanvas.width;
  const h = albedoCanvas.height;
  const src = albedoCanvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;

  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    lum[i] = (0.299 * src[i * 4] + 0.587 * src[i * 4 + 1] + 0.114 * src[i * 4 + 2]) / 255;
  }

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = w;
  normalCanvas.height = h;
  const nCtx = normalCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(w, h);
  const nd = nImg.data;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(w, h);
  const rd = rImg.data;

  const strength = 2.4;
  for (let y = 0; y < h; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(w - 1, x + 1);

      const dx =
        lum[y * w + xp] -
        lum[y * w + xm] +
        0.5 * (lum[ym * w + xp] - lum[ym * w + xm] + lum[yp * w + xp] - lum[yp * w + xm]);
      const dy =
        lum[yp * w + x] -
        lum[ym * w + x] +
        0.5 * (lum[yp * w + xm] - lum[ym * w + xm] + lum[yp * w + xp] - lum[ym * w + xp]);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * w + x) * 4;
      nd[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      nd[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nd[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nd[idx + 3] = 255;

      const localContrast = Math.min(0.12, Math.hypot(dx, dy) * 0.45);
      const roughVal = Math.max(0.64, Math.min(0.86, baseRoughness + localContrast - 0.03));
      const rv = Math.round(roughVal * 255);
      rd[idx] = rv;
      rd[idx + 1] = rv;
      rd[idx + 2] = rv;
      rd[idx + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return { normalCanvas, roughnessCanvas: roughCanvas };
}

/**
 * Computes dedicated top-surface relief:
 * - For Citrus Peel: detects the recessed circular bowls in the pistachio-sage green area to generate
 *   real shallow circular geometric dimple indentations & concave bowl normals, plus subtle calendula petal relief.
 * - For Lavender Swirl & Charcoal Mist: extracts botanical bud / crushed seed relief and satin-vs-matte contrast.
 */
function buildTopReliefMaps(
  productId: SoapProduct['id'],
  topCanvas: HTMLCanvasElement,
): {
  topNormalCanvas: HTMLCanvasElement;
  topRoughnessCanvas: HTMLCanvasElement;
  topHeightField: Float32Array;
} {
  const w = topCanvas.width;
  const h = topCanvas.height;
  const src = topCanvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;

  const lum = new Float32Array(w * h);
  const sageDimpleDepth = new Float32Array(w * h);
  const botanicalLift = new Float32Array(w * h);

  for (let i = 0; i < w * h; i++) {
    const r = src[i * 4];
    const g = src[i * 4 + 1];
    const b = src[i * 4 + 2];
    lum[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  // Downsample to grid (TOP_HEIGHT_NX x TOP_HEIGHT_NZ) for smooth physical displacement
  const topHeightField = new Float32Array(TOP_HEIGHT_NX * TOP_HEIGHT_NZ);

  if (productId === 'citrus-peel') {
    // Compute wide box blur (~14% width) of sage-green plateau luminance so circular recesses stand out cleanly
    const downW = 128;
    const downH = 64;
    const downLum = new Float32Array(downW * downH);
    const downSage = new Float32Array(downW * downH);
    const downPetal = new Float32Array(downW * downH);

    for (let dy = 0; dy < downH; dy++) {
      const y0 = Math.floor((dy / downH) * h);
      const y1 = Math.min(h, Math.ceil(((dy + 1) / downH) * h));
      for (let dx = 0; dx < downW; dx++) {
        const x0 = Math.floor((dx / downW) * w);
        const x1 = Math.min(w, Math.ceil(((dx + 1) / downW) * w));
        let sl = 0;
        let ss = 0;
        let sp = 0;
        let cnt = 0;
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const p = (y * w + x) * 4;
            const r = src[p];
            const g = src[p + 1];
            const b = src[p + 2];
            sl += (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            // Detect pistachio/sage clay vs warm burnt orange
            const isSage = g > 110 && g >= r * 0.84 && r - b > 35 && r - g < 35 ? 1 : 0;
            // Detect bright golden-amber calendula petals on left half
            const isPetal = r > 190 && g > 115 && b < 62 && r - g < 95 ? 1 : 0;
            ss += isSage;
            sp += isPetal;
            cnt++;
          }
        }
        const di = dy * downW + dx;
        downLum[di] = sl / Math.max(1, cnt);
        downSage[di] = ss / Math.max(1, cnt);
        downPetal[di] = sp / Math.max(1, cnt);
      }
    }

    // Local 11-cell mean on downsampled sage grid estimates surrounding raised sage surface
    for (let dy = 0; dy < downH; dy++) {
      for (let dx = 0; dx < downW; dx++) {
        const di = dy * downW + dx;
        const sageW = downSage[di];
        if (sageW > 0.25) {
          let sumL = 0;
          let sumW = 0;
          for (let oy = -10; oy <= 10; oy++) {
            const yy = Math.max(0, Math.min(downH - 1, dy + oy));
            for (let ox = -10; ox <= 10; ox++) {
              const xx = Math.max(0, Math.min(downW - 1, dx + ox));
              const ni = yy * downW + xx;
              const wgt = downSage[ni];
              if (wgt > 0.4) {
                sumL += downLum[ni] * wgt;
                sumW += wgt;
              }
            }
          }
          const plateau = sumW > 0 ? sumL / sumW : downLum[di];
          const dip = Math.max(0, plateau - downLum[di] + 0.012);
          // Smooth concave recess proportional to darker dimple bowl interior
          const normDip = Math.min(1, dip / 0.085);
          downLum[di] = -0.028 * sageW * normDip;
        } else {
          downLum[di] = 0;
        }
      }
    }

    // Bilinearly transfer dimple height & botanical petal relief into full resolution + vertex heightfield
    for (let gz = 0; gz < TOP_HEIGHT_NZ; gz++) {
      const fy = (gz / (TOP_HEIGHT_NZ - 1)) * (downH - 1);
      const y0 = Math.floor(fy);
      const y1 = Math.min(downH - 1, y0 + 1);
      const ty = fy - y0;
      for (let gx = 0; gx < TOP_HEIGHT_NX; gx++) {
        const fx = (gx / (TOP_HEIGHT_NX - 1)) * (downW - 1);
        const x0 = Math.floor(fx);
        const x1 = Math.min(downW - 1, x0 + 1);
        const tx = fx - x0;

        const d00 = downLum[y0 * downW + x0];
        const d10 = downLum[y0 * downW + x1];
        const d01 = downLum[y1 * downW + x0];
        const d11 = downLum[y1 * downW + x1];
        const dipH = (d00 * (1 - tx) + d10 * tx) * (1 - ty) + (d01 * (1 - tx) + d11 * tx) * ty;

        const p00 = downPetal[y0 * downW + x0];
        const p10 = downPetal[y0 * downW + x1];
        const p01 = downPetal[y1 * downW + x0];
        const p11 = downPetal[y1 * downW + x1];
        const petH = (p00 * (1 - tx) + p10 * tx) * (1 - ty) + (p01 * (1 - tx) + p11 * tx) * ty;

        // Vertex heightfield (z=0 is front/bottom of canvas -> map canvas y appropriately in soapModel)
        topHeightField[gz * TOP_HEIGHT_NX + gx] = dipH + petH * 0.012;
      }
    }

    // Populate per-pixel masks for crisp top normal & roughness maps
    for (let y = 0; y < h; y++) {
      const fy = (y / (h - 1)) * (downH - 1);
      const dy = Math.round(fy);
      for (let x = 0; x < w; x++) {
        const fx = (x / (w - 1)) * (downW - 1);
        const dx = Math.round(fx);
        const idx = y * w + x;
        const p = idx * 4;
        const r = src[p];
        const g = src[p + 1];
        const b = src[p + 2];
        sageDimpleDepth[idx] = downLum[dy * downW + dx] * 8.0; // scale concavity into normal slope
        botanicalLift[idx] = r > 190 && g > 115 && b < 62 && r - g < 95 ? 1 : 0;
      }
    }
  } else {
    // Lavender Swirl buds / Charcoal Mist mineral seeds gentle botanical relief
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const p = idx * 4;
        const r = src[p];
        const g = src[p + 1];
        const b = src[p + 2];
        const isBotanical =
          productId === 'lavender-swirl'
            ? r < 155 && b > g * 0.92 && Math.abs(r - g) < 55
            : r > g + 16 && r > b + 28; // warm toasted charcoal seed fragments
        botanicalLift[idx] = isBotanical ? 1 : 0;
      }
    }
    for (let gz = 0; gz < TOP_HEIGHT_NZ; gz++) {
      const y = Math.round((gz / (TOP_HEIGHT_NZ - 1)) * (h - 1));
      for (let gx = 0; gx < TOP_HEIGHT_NX; gx++) {
        const x = Math.round((gx / (TOP_HEIGHT_NX - 1)) * (w - 1));
        topHeightField[gz * TOP_HEIGHT_NX + gx] = botanicalLift[y * w + x] * 0.008;
      }
    }
  }

  const topNormalCanvas = document.createElement('canvas');
  topNormalCanvas.width = w;
  topNormalCanvas.height = h;
  const nCtx = topNormalCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(w, h);
  const nd = nImg.data;

  const topRoughnessCanvas = document.createElement('canvas');
  topRoughnessCanvas.width = w;
  topRoughnessCanvas.height = h;
  const rCtx = topRoughnessCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(w, h);
  const rd = rImg.data;

  const baseRough = productId === 'charcoal-mist' ? 0.78 : productId === 'citrus-peel' ? 0.72 : 0.73;

  for (let y = 0; y < h; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(w - 1, x + 1);

      const hC = (i: number) =>
        lum[i] * 0.55 + sageDimpleDepth[i] * 1.35 + botanicalLift[i] * 0.09;

      const dx = hC(y * w + xp) - hC(y * w + xm);
      const dy = hC(yp * w + x) - hC(ym * w + x);

      const strength = 2.6;
      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * w + x) * 4;
      nd[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      nd[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nd[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nd[idx + 3] = 255;

      const botRoughBoost = botanicalLift[y * w + x] * 0.14;
      const rv = Math.round(Math.max(0.62, Math.min(0.92, baseRough + botRoughBoost)) * 255);
      rd[idx] = rv;
      rd[idx + 1] = rv;
      rd[idx + 2] = rv;
      rd[idx + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return { topNormalCanvas, topRoughnessCanvas, topHeightField };
}

/**
 * Generates matching warm uncoated cotton paper grain for the unprinted side & back of the belly-band.
 */
function buildMatchedPaperCanvas(labelCanvas: HTMLCanvasElement, size = 512): HTMLCanvasElement {
  const ctxL = labelCanvas.getContext('2d', { willReadFrequently: true })!;
  const sample = ctxL.getImageData(
    Math.round(labelCanvas.width * 0.25),
    Math.round(labelCanvas.height * 0.1),
    Math.round(labelCanvas.width * 0.5),
    24,
  ).data;

  let sr = 0;
  let sg = 0;
  let sb = 0;
  const count = sample.length / 4;
  for (let i = 0; i < sample.length; i += 4) {
    sr += sample[i];
    sg += sample[i + 1];
    sb += sample[i + 2];
  }
  const baseR = Math.round(sr / Math.max(1, count));
  const baseG = Math.round(sg / Math.max(1, count));
  const baseB = Math.round(sb / Math.max(1, count));

  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let i = 0; i < size * size; i++) {
    const fiber = Math.sin(i * 0.17) * 2.0 + (Math.random() - 0.5) * 5;
    const p = i * 4;
    d[p] = Math.max(0, Math.min(255, Math.round(baseR + fiber)));
    d[p + 1] = Math.max(0, Math.min(255, Math.round(baseG + fiber * 0.96)));
    d[p + 2] = Math.max(0, Math.min(255, Math.round(baseB + fiber * 0.9)));
    d[p + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  return out;
}

export function createSoap3DTextures(
  product: SoapProduct,
  assets: ExtractedSoapAssets,
  maxAnisotropy: number,
  isMobile: boolean,
): Soap3DTextures {
  const texSize = isMobile ? 512 : 1024;
  const sideSize = 512;
  const topW = isMobile ? 512 : 1024;
  const topH = isMobile ? 256 : 512;

  const { canvas: frontCanvas, topProfile, leftProfile, rightProfile } =
    processFrontUnwrappedCanvas(product.id, assets.unwrappedCanvas, texSize, 64);

  const seed =
    product.id === 'lavender-swirl' ? 1.1 : product.id === 'citrus-peel' ? 2.8 : 4.5;
  const sideBackCanvas = buildMatchedSideBackCanvas(frontCanvas, sideSize, seed);
  const topCrestCanvas = buildTopCrestCanvas(product.id, assets.trimmedTopCanvas, topW, topH);

  const baseRoughness =
    product.id === 'charcoal-mist' ? 0.78 : product.id === 'citrus-peel' ? 0.69 : 0.72;
  const { normalCanvas, roughnessCanvas } = buildNormalAndRoughnessMaps(
    frontCanvas,
    baseRoughness,
  );
  const { topNormalCanvas, topRoughnessCanvas, topHeightField } = buildTopReliefMaps(
    product.id,
    topCrestCanvas,
  );

  const paperWrapCanvas = buildMatchedPaperCanvas(assets.labelCanvas, 512);

  const makeTex = (
    canvas: HTMLCanvasElement,
    isColor: boolean,
    wrap: THREE.Wrapping = THREE.ClampToEdgeWrapping,
  ) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = wrap;
    tex.wrapT = wrap;
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.needsUpdate = true;
    return tex;
  };

  const frontMap = makeTex(frontCanvas, true, THREE.ClampToEdgeWrapping);
  const sideBackMap = makeTex(sideBackCanvas, true, THREE.RepeatWrapping);
  const topCrestMap = makeTex(topCrestCanvas, true, THREE.ClampToEdgeWrapping);
  const normalMap = makeTex(normalCanvas, false, THREE.ClampToEdgeWrapping);
  const roughnessMap = makeTex(roughnessCanvas, false, THREE.ClampToEdgeWrapping);
  const topNormalMap = makeTex(topNormalCanvas, false, THREE.ClampToEdgeWrapping);
  const topRoughnessMap = makeTex(topRoughnessCanvas, false, THREE.ClampToEdgeWrapping);
  const labelFrontMap = makeTex(assets.labelCanvas, true, THREE.ClampToEdgeWrapping);
  const paperWrapMap = makeTex(paperWrapCanvas, true, THREE.RepeatWrapping);

  return {
    frontMap,
    sideBackMap,
    topCrestMap,
    normalMap,
    roughnessMap,
    topNormalMap,
    topRoughnessMap,
    topHeightField,
    labelFrontMap,
    paperWrapMap,
    topProfile,
    leftProfile,
    rightProfile,
    aspect: assets.unwrappedBodyAspect,
    dispose: () => {
      frontMap.dispose();
      sideBackMap.dispose();
      topCrestMap.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
      topNormalMap.dispose();
      topRoughnessMap.dispose();
      labelFrontMap.dispose();
      paperWrapMap.dispose();
    },
  };
}
