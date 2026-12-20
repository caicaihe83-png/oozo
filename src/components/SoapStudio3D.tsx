import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowUpRight,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';
import {
  SOAP_PRODUCTS,
  SOAP_VARIANTS,
  SoapId,
  SoapProduct,
  SoapVariantId,
} from '../data/products';
import { ExtractedAssetMap } from '../utils/soapImageExtractor';
import { buildSoap3DModel, BuiltSoapModel } from '../three/soapModel';
import { createSoap3DTextures, Soap3DTextures } from '../three/soapTextures';
import { soundEngine } from '../utils/sound';

interface SoapStudio3DProps {
  activeProductId: SoapId;
  onSelectProduct: (id: SoapId) => void;
  selectedVariant: SoapVariantId;
  onSelectVariant: (variantId: SoapVariantId) => void;
  quantity: number;
  onChangeQuantity: React.Dispatch<React.SetStateAction<number>>;
  onAddToBag: (
    product: SoapProduct,
    variantId: SoapVariantId,
    quantity: number,
    e?: React.MouseEvent,
  ) => void;
  onPairWithDish: (soapId: SoapId, variantId: SoapVariantId) => void;
  extractedAssets: ExtractedAssetMap | null;
  sectionRef?: React.RefObject<HTMLElement | null>;
  addToBagButtonRef?: React.RefObject<HTMLButtonElement | null>;
}

const STUDIO_THEMES: Record<
  SoapId,
  {
    sectionBg: string;
    stageBg: string;
  }
> = {
  'lavender-swirl': {
    sectionBg: '#E9E4EE',
    stageBg: '#F1EEF5',
  },
  'citrus-peel': {
    sectionBg: '#F1E8DE',
    stageBg: '#F7F1E9',
  },
  'charcoal-mist': {
    sectionBg: '#E5E7E3',
    stageBg: '#EEF0EC',
  },
};

const DEFAULT_CAMERA_POS = new THREE.Vector3(0.54, 1.56, 3.65);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.06, 0);

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.06,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(41, 41, 37, 0.28)');
  grad.addColorStop(0.55, 'rgba(41, 41, 37, 0.12)');
  grad.addColorStop(1, 'rgba(41, 41, 37, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export const SoapStudio3D: React.FC<SoapStudio3DProps> = ({
  activeProductId,
  onSelectProduct,
  selectedVariant,
  onSelectVariant,
  quantity,
  onChangeQuantity,
  onAddToBag,
  onPairWithDish,
  extractedAssets,
  sectionRef,
  addToBagButtonRef,
}) => {
  const currentProduct =
    SOAP_PRODUCTS.find((p) => p.id === activeProductId) ?? SOAP_PRODUCTS[0];
  const theme = STUDIO_THEMES[activeProductId];

  const [bandSlide, setBandSlide] = useState(selectedVariant === 'naked' ? 1 : 0);
  const [sceneReady, setSceneReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const targetBandRef = useRef(selectedVariant === 'naked' ? 1 : 0);
  const currentBandRef = useRef(selectedVariant === 'naked' ? 1 : 0);
  const resetCamActiveRef = useRef(false);
  const activeModelRef = useRef<BuiltSoapModel | null>(null);
  const activeTexturesRef = useRef<Soap3DTextures | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);

  // Sync target slider value to animated 3D wrapper ref
  useEffect(() => {
    targetBandRef.current = bandSlide;
    requestRenderRef.current();
  }, [bandSlide]);

  const selectedVariantRef = useRef(selectedVariant);
  selectedVariantRef.current = selectedVariant;

  // Synchronize 3D band presentation smoothly whenever selectedVariant changes
  useEffect(() => {
    const nextOffset = selectedVariant === 'naked' ? 1 : 0;
    setBandSlide(nextOffset);
    targetBandRef.current = nextOffset;
    requestRenderRef.current();
  }, [selectedVariant]);

  // Reset camera cleanly only when switching active product
  useEffect(() => {
    const targetOffset = selectedVariantRef.current === 'naked' ? 1 : 0;
    setBandSlide(targetOffset);
    targetBandRef.current = targetOffset;
    currentBandRef.current = targetOffset;
    resetCamActiveRef.current = true;
    requestRenderRef.current();
  }, [activeProductId]);

  // Initialize Three.js Studio Scene once
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const isMobile = /iPhone|iPad|Android/i.test(navigator.userAgent) || window.innerWidth < 768;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const width = Math.max(300, host.clientWidth);
    const height = Math.max(320, host.clientHeight);
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.copy(DEFAULT_CAMERA_POS);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    // Subtle procedural studio environment reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.42;
    pmrem.dispose();

    // Soft Diffused Studio Product Photography 3-Point Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#FFFDF8', '#DDD8CE', 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFFBF2', 1.45);
    keyLight.position.set(3.2, 4.6, 4.4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.4;
    keyLight.shadow.camera.right = 2.4;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -2.4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#F3F5F8', 0.72);
    fillLight.position.set(-4.0, 2.0, 3.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#FFF8EC', 0.55);
    rimLight.position.set(-1.8, 3.6, -4.2);
    scene.add(rimLight);

    // Soft Grounded Studio Contact Shadow Plane
    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 2.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -1.03, 0);
    scene.add(shadowPlane);

    // Interactive OrbitControls (Full 360 horizontal & vertical drag + zoom + touch)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 2.4;
    controls.maxDistance = 6.2;
    controls.minPolarAngle = 0.08;
    controls.maxPolarAngle = Math.PI - 0.08;
    controls.rotateSpeed = isMobile ? 0.85 : 0.75;
    controls.update();

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (sync) {
        gl.flush();
        const poll = () => {
          const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const delta = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        let needsMoreFrames = false;

        // Smoothly damp paper belly-band travel
        if (Math.abs(currentBandRef.current - targetBandRef.current) > 0.0015) {
          currentBandRef.current = THREE.MathUtils.damp(
            currentBandRef.current,
            targetBandRef.current,
            10,
            delta,
          );
          activeModelRef.current?.setBandOffset(currentBandRef.current);
          needsMoreFrames = true;
        } else if (currentBandRef.current !== targetBandRef.current) {
          currentBandRef.current = targetBandRef.current;
          activeModelRef.current?.setBandOffset(currentBandRef.current);
        }

        // Smooth camera reset transition (yields immediately when user starts orbiting)
        if (resetCamActiveRef.current) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, DEFAULT_CAMERA_POS.x, 8, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, DEFAULT_CAMERA_POS.y, 8, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, DEFAULT_CAMERA_POS.z, 8, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, DEFAULT_TARGET.x, 8, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, DEFAULT_TARGET.y, 8, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, DEFAULT_TARGET.z, 8, delta);
          if (
            camera.position.distanceTo(DEFAULT_CAMERA_POS) < 0.01 &&
            controls.target.distanceTo(DEFAULT_TARGET) < 0.01
          ) {
            camera.position.copy(DEFAULT_CAMERA_POS);
            controls.target.copy(DEFAULT_TARGET);
            resetCamActiveRef.current = false;
          } else {
            needsMoreFrames = true;
          }
        }

        const didOrbitMove = controls.update();
        if (didOrbitMove && controls.enableDamping) {
          needsMoreFrames = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;

    const handleControlStart = () => {
      resetCamActiveRef.current = false;
    };
    const handleControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    const handleResize = () => {
      if (!host) return;
      const w = Math.max(280, host.clientWidth);
      const h = Math.max(300, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(host);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    setSceneReady(true);
    requestRender();

    return () => {
      ro.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      controls.dispose();
      activeModelRef.current?.dispose();
      activeTexturesRef.current?.dispose();
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  // Build / Swap active product 3D model when activeProductId or extractedAssets updates
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    if (!scene || !renderer || !extractedAssets) return;

    const productAssets = extractedAssets[activeProductId];
    if (!productAssets) return;

    // Cleanly dispose previous model & textures
    if (activeModelRef.current) {
      scene.remove(activeModelRef.current.root);
      activeModelRef.current.dispose();
      activeModelRef.current = null;
    }
    if (activeTexturesRef.current) {
      activeTexturesRef.current.dispose();
      activeTexturesRef.current = null;
    }

    const isMobile = /iPhone|iPad|Android/i.test(navigator.userAgent) || window.innerWidth < 768;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createSoap3DTextures(
      currentProduct,
      productAssets,
      maxAniso,
      isMobile,
    );
    const model = buildSoap3DModel(currentProduct, textures);
    model.setBandOffset(currentBandRef.current);

    scene.add(model.root);
    activeTexturesRef.current = textures;
    activeModelRef.current = model;
    requestRenderRef.current();
  }, [activeProductId, extractedAssets, currentProduct, sceneReady]);

  const handleResetView = () => {
    soundEngine.playSoftClick();
    const targetOffset = selectedVariant === 'naked' ? 1 : 0;
    setBandSlide(targetOffset);
    targetBandRef.current = targetOffset;
    resetCamActiveRef.current = true;
    requestRenderRef.current();
  };

  const selectedVariantObj = useMemo(
    () => SOAP_VARIANTS.find((v) => v.id === selectedVariant) ?? SOAP_VARIANTS[0],
    [selectedVariant],
  );
  const unitPrice = currentProduct.price + selectedVariantObj.priceDelta;
  const totalPrice = unitPrice * quantity;
  const isPreviewMismatch =
    (selectedVariant === 'wrapped' && bandSlide > 0.25) ||
    (selectedVariant === 'naked' && bandSlide < 0.75);

  return (
    <section
      id="studio-3d"
      ref={sectionRef}
      className="relative transition-colors duration-700 py-16 sm:py-24 border-t border-[#292925]/10 overflow-hidden"
      style={{ backgroundColor: theme.sectionBg }}
    >
      <div className="relative max-w-[1320px] mx-auto px-5 sm:px-8">
        {/* Heading + Product Selectors */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#484F3D] mb-2">
              Studio 3D · Interactive Soap Bar
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-5xl sm:text-6xl font-medium tracking-tight text-[#292925] leading-[0.96]">
              Give it a spin.
            </h2>
            <p className="mt-3 text-base text-[#292925]/75">
              Drag to turn 360°, pinch or scroll to zoom, and slide the cotton band off to inspect
              the natural marbling beneath.
            </p>
          </div>

          {/* 3 Original Product Selectors */}
          <div className="flex items-center gap-3 overflow-x-auto pb-1">
            {SOAP_PRODUCTS.map((p) => {
              const active = p.id === activeProductId;
              const thumbSrc = extractedAssets?.[p.id]?.frontCard || p.frontImage;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playSoftClick();
                    onSelectProduct(p.id);
                  }}
                  className={`group flex items-center gap-3 pr-4 pl-2.5 py-2 rounded-xl border transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#F7F5F0] border-[#292925] shadow-sm'
                      : 'bg-[#F7F5F0]/60 border-[#292925]/15 hover:border-[#292925]/50 hover:bg-[#F7F5F0]'
                  }`}
                >
                  <img
                    src={thumbSrc}
                    alt={p.name}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-lg object-contain bg-[#F1EEE7] p-0.5 shrink-0"
                  />
                  <div className="text-left">
                    <span className="block font-[family-name:var(--font-serif)] text-base font-medium text-[#292925] leading-tight">
                      {p.name}
                    </span>
                    <span className="block text-[11px] tabular-nums text-[#292925]/60">
                      £{p.price} · {p.weightGrams}g
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3D Interactive Canvas Stage (Left) + Product Purchase Panel (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div
            className="lg:col-span-7 relative min-h-[500px] sm:min-h-[580px] rounded-2xl border border-[#292925]/12 flex flex-col justify-between transition-colors duration-700 overflow-hidden shadow-[0_12px_36px_rgba(41,41,37,0.06)]"
            style={{ backgroundColor: theme.stageBg }}
          >
            {/* Minimal Top Badge: Distinguish purchase variant vs temporary visual preview */}
            <div className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-2 px-5 sm:px-7 pt-5">
              <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#292925]/70">
                {currentProduct.batchCode} · {selectedVariantObj.label}
                {isPreviewMismatch && (
                  <span className="text-[#484F3D]">
                    {' '}
                    (Preview: {bandSlide > 0.5 ? 'Unwrapped' : 'Wrapped'})
                  </span>
                )}
              </span>
              <span className="font-[family-name:var(--font-hand)] text-lg text-[#484F3D]">
                Drag to rotate · Scroll to zoom
              </span>
            </div>

            {/* Dedicated WebGL Mount Container (isolated from HUD overlays) */}
            {webglFailed ? (
              <div className="relative flex-1 w-full min-h-[360px] sm:min-h-[430px] flex items-center justify-center p-8">
                <img
                  src={
                    bandSlide > 0.5
                      ? extractedAssets?.[currentProduct.id]?.unwrappedBodyCutout ||
                        currentProduct.unwrappedImage
                      : extractedAssets?.[currentProduct.id]?.trimmedFrontCutout ||
                        currentProduct.frontImage
                  }
                  alt={`${currentProduct.name} handmade soap bar`}
                  className="max-h-[340px] sm:max-h-[390px] w-auto object-contain drop-shadow-[0_18px_28px_rgba(41,41,37,0.18)]"
                />
              </div>
            ) : (
              <div
                ref={canvasHostRef}
                className="relative flex-1 w-full min-h-[360px] sm:min-h-[430px] cursor-grab active:cursor-grabbing"
                aria-label={`Interactive 3D view of ${currentProduct.name} soap bar`}
              />
            )}

            {/* Clean Unified Bottom Dock: Packaging Slider + Unwrap Toggle + Reset View (No backdrop-blur over WebGL) */}
            <div className="relative z-10 mx-4 mb-4 sm:mx-6 sm:mb-5 px-4 sm:px-5 py-3.5 rounded-2xl bg-[#F7F5F0]/95 border border-[#292925]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-sm">
              <div className="flex-1 flex items-center gap-3 min-w-0">
                <label
                  htmlFor="oozo-band-slider"
                  className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#292925]/75 whitespace-nowrap shrink-0"
                >
                  Paper Band
                </label>
                <input
                  id="oozo-band-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(bandSlide * 100)}
                  onChange={(e) => setBandSlide(Number(e.target.value) / 100)}
                  className="w-full accent-[#484F3D] cursor-pointer h-1.5 rounded-full"
                />
                <span className="font-mono text-[11px] tabular-nums text-[#292925]/65 w-10 text-right shrink-0">
                  {Math.round(bandSlide * 100)}%
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSoftClick();
                    setBandSlide((v) => (v > 0.5 ? 0 : 1));
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F1EEE7] border border-[#292925]/22 text-xs font-medium text-[#292925] hover:border-[#292925] transition-colors whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{bandSlide > 0.5 ? 'Put Band Back' : 'Unwrap'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetView}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-transparent border border-[#292925]/20 text-xs font-medium text-[#292925]/75 hover:text-[#292925] hover:border-[#292925] transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Panel: Preserved Product Information, Variants, Quantity & Purchase Controls */}
          <div className="lg:col-span-5 bg-[#F7F5F0] border border-[#292925]/12 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-[#292925]/10">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#292925]/55">
                    {currentProduct.batchCode} · {currentProduct.weightGrams}g
                  </p>
                  <h3 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-medium text-[#292925] mt-1">
                    {currentProduct.name}
                  </h3>
                </div>
                <span className="font-[family-name:var(--font-serif)] text-3xl tabular-nums text-[#292925]">
                  £{unitPrice}
                </span>
              </div>

              <p className="text-sm text-[#292925]/80 leading-relaxed">
                {currentProduct.shortDescription}
              </p>

              {/* Packaging Variants (Paper-Band Bar & Unwrapped Refill only — synced with 3D model) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#292925]/55">
                    Packaging Options
                  </p>
                  {isPreviewMismatch && (
                    <span className="text-[10px] font-medium text-[#484F3D]">
                      Buying: {selectedVariantObj.label}
                    </span>
                  )}
                </div>
                <div className="space-y-1.5">
                  {SOAP_VARIANTS.map((v) => {
                    const active = selectedVariant === v.id;
                    const vPrice = currentProduct.price + v.priceDelta;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playSoftClick();
                          onSelectVariant(v.id);
                          setBandSlide(v.id === 'naked' ? 1 : 0);
                        }}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                          active
                            ? 'bg-[#F1EEE7] border-[#292925]'
                            : 'bg-[#F7F5F0] border-[#292925]/14 hover:border-[#292925]/45'
                        }`}
                      >
                        <div>
                          <span className="block text-xs font-medium text-[#292925]">
                            {v.label}
                          </span>
                          <span className="block text-[11px] text-[#292925]/60">{v.detail}</span>
                        </div>
                        <span className="font-mono text-xs font-medium tabular-nums text-[#292925]">
                          £{vPrice}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scent Notes & Ingredients */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#292925]/10 text-xs">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#292925]/55 mb-1">
                    Scent Notes
                  </p>
                  <p className="text-[#292925]/75 leading-relaxed">
                    {currentProduct.aromaNotes.top} · {currentProduct.aromaNotes.heart} ·{' '}
                    {currentProduct.aromaNotes.base}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#292925]/55 mb-1">
                    Key Ingredients
                  </p>
                  <p className="text-[#292925]/75 leading-relaxed">
                    {currentProduct.keyIngredients.slice(0, 3).join(', ')}
                  </p>
                </div>
              </div>
            </div>

            {/* Quantity & Purchase Actions */}
            <div className="pt-4 border-t border-[#292925]/10 space-y-3">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-[#292925]/25 rounded-full bg-[#F1EEE7] px-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSoftClick();
                      onChangeQuantity((q) => Math.max(1, q - 1));
                    }}
                    className="p-2.5 text-[#292925] hover:opacity-70"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 font-mono text-xs font-medium tabular-nums text-[#292925]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSoftClick();
                      onChangeQuantity((q) => Math.min(12, q + 1));
                    }}
                    className="p-2.5 text-[#292925] hover:opacity-70"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <motion.button
                  ref={addToBagButtonRef}
                  type="button"
                  onClick={(e) => {
                    soundEngine.playBubblePop(1);
                    onAddToBag(currentProduct, selectedVariant, quantity, e);
                  }}
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.97 }}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-[#292925] text-[#F7F5F0] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#484F3D] transition-colors"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Bag · £{totalPrice}</span>
                </motion.button>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playSoftClick();
                  onPairWithDish(currentProduct.id, selectedVariant);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full border border-[#292925]/20 bg-[#F7F5F0] text-xs font-medium text-[#292925] hover:border-[#484F3D] hover:text-[#484F3D] transition-colors"
              >
                <span>Pair with a ceramic dish</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
