import * as THREE from 'three';
import { SoapProduct } from '../data/products';
import {
  Soap3DTextures,
  TOP_HEIGHT_NX,
  TOP_HEIGHT_NZ,
} from './soapTextures';

export interface BuiltSoapModel {
  root: THREE.Group;
  bodyMesh: THREE.Mesh;
  paperBandGroup: THREE.Group;
  setBandOffset: (offset: number) => void;
  dispose: () => void;
}

function sampleProfile(arr: Float32Array, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const f = clamped * (arr.length - 1);
  const i0 = Math.floor(f);
  const i1 = Math.min(arr.length - 1, i0 + 1);
  const frac = f - i0;
  return arr[i0] * (1 - frac) + arr[i1] * frac;
}

/**
 * Samples the extracted 2D botanical / circular-dimple height field for the top face.
 * Note: zFrac = 0 is the front edge (bottom of topCrestCanvas, row TOP_HEIGHT_NZ - 1),
 * zFrac = 1 is the back edge (top of topCrestCanvas, row 0).
 */
function sampleTopHeightField(field: Float32Array, u: number, zFrac: number): number {
  const gx = Math.max(0, Math.min(1, u)) * (TOP_HEIGHT_NX - 1);
  const gz = Math.max(0, Math.min(1, 1 - zFrac)) * (TOP_HEIGHT_NZ - 1);
  const x0 = Math.floor(gx);
  const x1 = Math.min(TOP_HEIGHT_NX - 1, x0 + 1);
  const z0 = Math.floor(gz);
  const z1 = Math.min(TOP_HEIGHT_NZ - 1, z0 + 1);
  const tx = gx - x0;
  const tz = gz - z0;

  const v00 = field[z0 * TOP_HEIGHT_NX + x0];
  const v10 = field[z0 * TOP_HEIGHT_NX + x1];
  const v01 = field[z1 * TOP_HEIGHT_NX + x0];
  const v11 = field[z1 * TOP_HEIGHT_NX + x1];
  return (v00 * (1 - tx) + v10 * tx) * (1 - tz) + (v01 * (1 - tx) + v11 * tx) * tz;
}

/**
 * Subtle organic handmade top irregularity (calibrated flatter for Citrus Peel so circular dimples read cleanly).
 */
function crestDepthRelief(
  productId: SoapProduct['id'],
  u: number,
  zNorm: number,
  topH: number,
): number {
  const ridgeEnv = Math.max(0, 1 - zNorm * zNorm);
  if (productId === 'citrus-peel') {
    // Almost flat handmade crown with gentle artisanal surface unevenness
    const micro = Math.sin(u * 5.2 + zNorm * 1.1) * 0.006 + Math.cos(u * 9.0) * 0.003;
    return ridgeEnv * micro;
  }
  if (productId === 'lavender-swirl') {
    const fold =
      Math.sin(u * 8.0 + zNorm * 1.4) * 0.016 +
      Math.cos(u * 14.0 - zNorm * 1.8) * 0.008;
    return ridgeEnv * fold * Math.max(0.4, topH);
  }
  // Charcoal mist: rugged organic hand-troweled surface
  const fold =
    Math.sin(u * 9.5 + zNorm * 2.0 + 1.0) * 0.022 +
    Math.cos(u * 18.0 - zNorm * 2.4) * 0.012;
  return ridgeEnv * fold;
}

/**
 * Builds an individual manifold sculpted soap mesh with 3 distinct material groups:
 * Group 0: Front sculpted photographic face (1:1 UV match to unwrapped front PNG)
 * Group 1: Upper decorative narrow face (perspective-rectified detail photography + dimple/petal relief)
 * Group 2: Left, Right, Back & Bottom hand-cut surfaces
 */
function buildSoapBodyGeometry(
  product: SoapProduct,
  tex: Soap3DTextures,
): {
  geometry: THREE.BufferGeometry;
  barWidth: number;
  barHeight: number;
  barDepth: number;
  midHalfW: number;
} {
  const H = 1.92;
  const W = H * tex.aspect;
  const D = 0.90;
  const halfD = D * 0.5;
  const bevel = 0.036;

  // Higher top-axis subdivision allows real smooth circular dimple indentations & organic calendula relief
  const NX = 58;
  const NY = 40;
  const NZ = 26;

  const evalXY = (u: number, v: number): [number, number] => {
    const topNorm = sampleProfile(tex.topProfile, u);
    const yNorm = v * topNorm;
    const lx = sampleProfile(tex.leftProfile, yNorm);
    const rx = sampleProfile(tex.rightProfile, yNorm);
    const xNorm = lx + u * (rx - lx);
    return [(xNorm - 0.5) * W, (yNorm - 0.5) * H];
  };

  let sumSpan = 0;
  for (let k = 0; k < 8; k++) {
    const yn = 0.14 + (k / 7) * 0.45;
    sumSpan += sampleProfile(tex.rightProfile, yn) - sampleProfile(tex.leftProfile, yn);
  }
  const midHalfW = (sumSpan / 8) * W * 0.5;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const groups: { start: number; count: number; materialIndex: number }[] = [];

  const pushTri = (a: number, b: number, c: number) => {
    indices.push(a, b, c);
  };

  // ------------------------------------------------------------------
  // 1. FRONT FACE (materialIndex = 0) — 1:1 photographic UV alignment
  // ------------------------------------------------------------------
  const frontStart = indices.length;
  const frontGridOffset = positions.length / 3;

  for (let j = 0; j <= NY; j++) {
    const v = j / NY;
    for (let i = 0; i <= NX; i++) {
      const u = i / NX;
      const [px, py] = evalXY(u, v);

      const edgeU = Math.min(u, 1 - u);
      const edgeV = Math.min(v, 1 - v);
      const rim = Math.min(edgeU, edgeV);
      const rimSoft = rim < 0.045 ? 1 - rim / 0.045 : 0;
      const z = halfD - bevel * 0.52 * (rimSoft * rimSoft);

      positions.push(px, py, z);
      uvs.push(px / W + 0.5, py / H + 0.5);
    }
  }

  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const a = frontGridOffset + j * (NX + 1) + i;
      const b = a + 1;
      const c = a + (NX + 1);
      const d = c + 1;
      pushTri(a, b, d);
      pushTri(a, d, c);
    }
  }
  groups.push({
    start: frontStart,
    count: indices.length - frontStart,
    materialIndex: 0,
  });

  // ------------------------------------------------------------------
  // 2. BACK FACE (materialIndex = 2) — Hand-cut rear face
  // ------------------------------------------------------------------
  const backStart = indices.length;
  const backGridOffset = positions.length / 3;

  for (let j = 0; j <= NY; j++) {
    const v = j / NY;
    for (let i = 0; i <= NX; i++) {
      const u = i / NX;
      const [px, py] = evalXY(u, v);

      const edgeU = Math.min(u, 1 - u);
      const edgeV = Math.min(v, 1 - v);
      const rim = Math.min(edgeU, edgeV);
      const rimSoft = rim < 0.045 ? 1 - rim / 0.045 : 0;
      const wireCutRipple = Math.sin(u * 4.5 + v * 3.2) * 0.006;
      const z = -halfD + bevel * 0.52 * (rimSoft * rimSoft) + wireCutRipple;

      positions.push(px, py, z);
      uvs.push(1 - u, v);
    }
  }

  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const a = backGridOffset + j * (NX + 1) + i;
      const b = a + 1;
      const c = a + (NX + 1);
      const d = c + 1;
      pushTri(a, d, b);
      pushTri(a, c, d);
    }
  }
  groups.push({
    start: backStart,
    count: indices.length - backStart,
    materialIndex: 2,
  });

  // ------------------------------------------------------------------
  // 3. UPPER DECORATIVE SURFACE (materialIndex = 1)
  // ------------------------------------------------------------------
  const topStart = indices.length;
  const topGridOffset = positions.length / 3;

  for (let k = 0; k <= NZ; k++) {
    const zFrac = k / NZ; // 0 = front (+Z), 1 = back (-Z)
    const zNorm = 1 - 2 * zFrac; // +1 front .. -1 back
    const edgeZ = Math.min(zFrac, 1 - zFrac);
    const rimZ = edgeZ < 0.08 ? 1 - edgeZ / 0.08 : 0;
    const z = zNorm * halfD;

    for (let i = 0; i <= NX; i++) {
      const u = i / NX;
      const topNorm = sampleProfile(tex.topProfile, u);
      const [px, pyEdge] = evalXY(u, 1.0);

      // Blend slightly away from outer border so front/back seam stays watertight
      const edgeFade = Math.min(1, Math.min(u, 1 - u) * 14) * Math.min(1, edgeZ * 10);
      const relief = crestDepthRelief(product.id, u, zNorm, topNorm);
      const fieldH = sampleTopHeightField(tex.topHeightField, u, zFrac) * edgeFade;
      const y = pyEdge + relief + fieldH - bevel * 0.32 * (rimZ * rimZ);

      positions.push(px, y, z);
      uvs.push(u, zFrac);
    }
  }

  for (let k = 0; k < NZ; k++) {
    for (let i = 0; i < NX; i++) {
      const a = topGridOffset + k * (NX + 1) + i;
      const b = a + 1;
      const c = a + (NX + 1);
      const d = c + 1;
      pushTri(a, b, d);
      pushTri(a, d, c);
    }
  }
  groups.push({
    start: topStart,
    count: indices.length - topStart,
    materialIndex: 1,
  });

  // ------------------------------------------------------------------
  // 4. LEFT, RIGHT & BOTTOM HAND-CUT FACES (materialIndex = 2)
  // ------------------------------------------------------------------
  const sidesStart = indices.length;

  const addWallStrip = (
    steps: number,
    evalPt: (t: number) => [number, number],
    flipWinding: boolean,
    uScale: number,
  ) => {
    const offset = positions.length / 3;
    for (let k = 0; k <= NZ; k++) {
      const zFrac = k / NZ;
      const zNorm = 1 - 2 * zFrac;
      const edgeZ = Math.min(zFrac, 1 - zFrac);
      const z = zNorm * halfD;
      const endInset = edgeZ < 0.08 ? 1 - edgeZ / 0.08 : 0;

      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const [bx, by] = evalPt(t);
        const insetFrac = 1 - endInset * endInset * 0.016;
        positions.push(bx * insetFrac, by, z);
        uvs.push(zFrac * 0.65, t * uScale);
      }
    }

    for (let k = 0; k < NZ; k++) {
      for (let s = 0; s < steps; s++) {
        const a = offset + k * (steps + 1) + s;
        const b = a + 1;
        const c = a + (steps + 1);
        const d = c + 1;
        if (flipWinding) {
          pushTri(a, b, d);
          pushTri(a, d, c);
        } else {
          pushTri(a, d, b);
          pushTri(a, c, d);
        }
      }
    }
  };

  addWallStrip(NY, (t) => evalXY(0, t), true, 1.0);
  addWallStrip(NY, (t) => evalXY(1, t), false, 1.0);
  addWallStrip(NX, (t) => evalXY(t, 0), false, 1.0);

  groups.push({
    start: sidesStart,
    count: indices.length - sidesStart,
    materialIndex: 2,
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  groups.forEach((g) => geometry.addGroup(g.start, g.count, g.materialIndex));

  geometry.computeVertexNormals();
  geometry.computeTangents();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return { geometry, barWidth: W, barHeight: H, barDepth: D, midHalfW };
}

/**
 * Builds an independent 3D uncoated cotton paper belly-band sleeve around the soap bar.
 */
function buildPaperBandGroup(
  barHeight: number,
  midHalfW: number,
  barDepth: number,
  labelFrontMat: THREE.MeshStandardMaterial,
  unprintedPaperMat: THREE.MeshStandardMaterial,
): {
  group: THREE.Group;
  bandBaseY: number;
  geometries: THREE.BufferGeometry[];
} {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];

  // Leaves upper botanical crown & top decorative surface cleanly unobstructed
  const bandBottomY = -barHeight * 0.5 + (1 - 0.885) * barHeight;
  const bandTopY = -barHeight * 0.5 + (1 - 0.405) * barHeight;
  const bandH = bandTopY - bandBottomY;
  const bandBaseY = (bandBottomY + bandTopY) * 0.5;

  const clearance = 0.015;
  const paperThick = 0.009;
  const innerHW = midHalfW + clearance;
  const innerHD = barDepth * 0.5 + clearance;
  const outerHW = innerHW + paperThick;
  const outerHD = innerHD + paperThick;
  const rInner = 0.044;
  const rOuter = rInner + paperThick;

  const buildLoopPts = (hw: number, hd: number, rad: number, arcSegs = 8) => {
    const pts: [number, number][] = [];
    const ix = hw - rad;
    const iz = hd - rad;
    const corners: [number, number, number][] = [
      [ix, iz, 0],
      [-ix, iz, Math.PI * 0.5],
      [-ix, -iz, Math.PI],
      [ix, -iz, Math.PI * 1.5],
    ];
    for (const [cx, cz, startAng] of corners) {
      for (let s = 0; s <= arcSegs; s++) {
        const a = startAng + (s / arcSegs) * (Math.PI * 0.5);
        pts.push([cx + Math.cos(a) * rad, cz + Math.sin(a) * rad]);
      }
    }
    return pts;
  };

  // Dedicated Front Label Panel (unmirrored OOZO typography)
  const frontFlatW = (outerHW - rOuter * 0.25) * 2;
  const frontGeo = new THREE.PlaneGeometry(frontFlatW, bandH, 16, 1);
  const fPos = frontGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const nx = Math.abs(x) / (frontFlatW * 0.5);
    const edgeDrop = nx > 0.86 ? Math.pow((nx - 0.86) / 0.14, 2) * 0.012 : 0;
    fPos.setZ(i, outerHD + 0.0012 - edgeDrop);
  }
  frontGeo.computeVertexNormals();
  const frontLabelMesh = new THREE.Mesh(frontGeo, labelFrontMat);
  frontLabelMesh.castShadow = true;
  frontLabelMesh.receiveShadow = true;
  group.add(frontLabelMesh);
  geometries.push(frontGeo);

  // Full 3D Paper Sleeve Wrap
  const outerPts = buildLoopPts(outerHW, outerHD, rOuter, 8);
  const innerPts = buildLoopPts(innerHW, innerHD, rInner, 8);
  const N = outerPts.length;

  const sleevePositions: number[] = [];
  const sleeveUvs: number[] = [];
  const sleeveIndices: number[] = [];

  const yBot = -bandH * 0.5;
  const yTop = bandH * 0.5;

  const outerOffset = 0;
  for (let i = 0; i <= N; i++) {
    const [x, z] = outerPts[i % N];
    const u = (i / N) * 4;
    sleevePositions.push(x, yBot, z);
    sleeveUvs.push(u, 0);
    sleevePositions.push(x, yTop, z);
    sleeveUvs.push(u, 1);
  }
  for (let i = 0; i < N; i++) {
    const a = outerOffset + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    sleeveIndices.push(a, b, d, a, d, c);
  }

  const innerOffset = sleevePositions.length / 3;
  for (let i = 0; i <= N; i++) {
    const [x, z] = innerPts[i % N];
    const u = (i / N) * 4;
    sleevePositions.push(x, yBot, z);
    sleeveUvs.push(u, 0);
    sleevePositions.push(x, yTop, z);
    sleeveUvs.push(u, 1);
  }
  for (let i = 0; i < N; i++) {
    const a = innerOffset + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    sleeveIndices.push(a, d, b, a, c, d);
  }

  const topCapOffset = sleevePositions.length / 3;
  for (let i = 0; i <= N; i++) {
    const [ox, oz] = outerPts[i % N];
    const [ix, iz] = innerPts[i % N];
    const u = (i / N) * 4;
    sleevePositions.push(ox, yTop, oz);
    sleeveUvs.push(u, 0);
    sleevePositions.push(ix, yTop, iz);
    sleeveUvs.push(u, 0.1);
  }
  for (let i = 0; i < N; i++) {
    const a = topCapOffset + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    sleeveIndices.push(a, b, d, a, d, c);
  }

  const botCapOffset = sleevePositions.length / 3;
  for (let i = 0; i <= N; i++) {
    const [ox, oz] = outerPts[i % N];
    const [ix, iz] = innerPts[i % N];
    const u = (i / N) * 4;
    sleevePositions.push(ox, yBot, oz);
    sleeveUvs.push(u, 0);
    sleevePositions.push(ix, yBot, iz);
    sleeveUvs.push(u, 0.1);
  }
  for (let i = 0; i < N; i++) {
    const a = botCapOffset + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    sleeveIndices.push(a, d, c, a, b, d);
  }

  const sleeveGeo = new THREE.BufferGeometry();
  sleeveGeo.setAttribute('position', new THREE.Float32BufferAttribute(sleevePositions, 3));
  sleeveGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sleeveUvs, 2));
  sleeveGeo.setIndex(sleeveIndices);
  sleeveGeo.computeVertexNormals();

  const sleeveMesh = new THREE.Mesh(sleeveGeo, unprintedPaperMat);
  sleeveMesh.castShadow = true;
  sleeveMesh.receiveShadow = true;
  group.add(sleeveMesh);
  geometries.push(sleeveGeo);

  group.position.set(0, bandBaseY, 0);
  return { group, bandBaseY, geometries };
}

export function buildSoap3DModel(
  product: SoapProduct,
  textures: Soap3DTextures,
): BuiltSoapModel {
  const root = new THREE.Group();

  const { geometry: bodyGeo, barHeight, barDepth, midHalfW } = buildSoapBodyGeometry(
    product,
    textures,
  );

  // Calibrated matte-waxy natural cold-process handmade soap PBR materials
  const frontMat = new THREE.MeshPhysicalMaterial({
    map: textures.frontMap,
    normalMap: textures.normalMap,
    normalScale: new THREE.Vector2(0.34, 0.34),
    roughnessMap: textures.roughnessMap,
    roughness: 1.0,
    metalness: 0,
    specularIntensity: 0.22,
    sheen: 0.06,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color('#F7F5F0'),
  });

  const topMat = new THREE.MeshPhysicalMaterial({
    map: textures.topCrestMap,
    normalMap: textures.topNormalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: textures.topRoughnessMap,
    roughness: 1.0,
    metalness: 0,
    specularIntensity: 0.24,
    sheen: 0.05,
    sheenRoughness: 0.88,
  });

  const sideBackMat = new THREE.MeshPhysicalMaterial({
    map: textures.sideBackMap,
    normalMap: textures.normalMap,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughnessMap: textures.roughnessMap,
    roughness: 1.0,
    metalness: 0,
    specularIntensity: 0.18,
    sheen: 0.05,
    sheenRoughness: 0.88,
  });

  const bodyMesh = new THREE.Mesh(bodyGeo, [frontMat, topMat, sideBackMat]);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  // Uncoated warm cream cotton paper belly-band materials
  const labelFrontMat = new THREE.MeshStandardMaterial({
    map: textures.labelFrontMap,
    roughness: 0.92,
    metalness: 0,
    envMapIntensity: 0.32,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const unprintedPaperMat = new THREE.MeshStandardMaterial({
    map: textures.paperWrapMap,
    roughness: 0.94,
    metalness: 0,
    envMapIntensity: 0.32,
  });

  const {
    group: paperBandGroup,
    bandBaseY,
    geometries: bandGeos,
  } = buildPaperBandGroup(barHeight, midHalfW, barDepth, labelFrontMat, unprintedPaperMat);
  root.add(paperBandGroup);

  const setBandOffset = (offset: number) => {
    const t = Math.max(0, Math.min(1, offset));
    paperBandGroup.position.y = bandBaseY + t * 2.55;
    paperBandGroup.position.z = t * 0.22;
    paperBandGroup.rotation.x = -t * 0.12;
    const opacity = t < 0.78 ? 1 : Math.max(0, 1 - (t - 0.78) / 0.22);
    labelFrontMat.transparent = opacity < 0.999;
    labelFrontMat.opacity = opacity;
    unprintedPaperMat.transparent = opacity < 0.999;
    unprintedPaperMat.opacity = opacity;
    paperBandGroup.visible = opacity > 0.01;
  };

  setBandOffset(0);

  return {
    root,
    bodyMesh,
    paperBandGroup,
    setBandOffset,
    dispose: () => {
      bodyGeo.dispose();
      bandGeos.forEach((g) => g.dispose());
      frontMat.dispose();
      topMat.dispose();
      sideBackMat.dispose();
      labelFrontMat.dispose();
      unprintedPaperMat.dispose();
    },
  };
}
