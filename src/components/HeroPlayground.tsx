import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Volume2, VolumeX } from 'lucide-react';
import { SOAP_PRODUCTS, SoapId, SoapProduct } from '../data/products';
import { ExtractedAssetMap } from '../utils/soapImageExtractor';
import { soundEngine } from '../utils/sound';

interface HeroPlaygroundProps {
  extractedAssets: ExtractedAssetMap | null;
  onOpenDetail: (soapId: SoapId) => void;
  onDropToBag: (product: SoapProduct, dropPoint: { x: number; y: number }) => boolean;
  onDragPositionChange: (dragging: boolean, x: number, y: number) => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  bubblesOn: boolean;
  onToggleBubbles: () => void;
  poppedCount: number;
}

const SOAP_HERO_LAYOUT: {
  id: SoapId;
  posClass: string;
  rotate: number;
  haloColor: string;
  scaleClass: string;
}[] = [
  {
    id: 'lavender-swirl',
    posClass: 'top-3 left-6 lg:left-4',
    rotate: -7,
    haloColor: '#DCD5E5',
    scaleClass: 'w-52 lg:w-64',
  },
  {
    id: 'citrus-peel',
    posClass: 'top-12 lg:top-24 right-6 lg:right-4',
    rotate: 6,
    haloColor: '#EACDB4',
    scaleClass: 'w-52 lg:w-68',
  },
  {
    id: 'charcoal-mist',
    posClass: 'bottom-2 left-1/2 -translate-x-1/2 lg:left-[37%] lg:translate-x-0',
    rotate: -3,
    haloColor: '#CDD0CC',
    scaleClass: 'w-52 lg:w-64',
  },
];

const MOBILE_TRIANGLE_LAYOUT: {
  id: SoapId;
  cellClass: string;
  haloColor: string;
  baseRotate: number;
  floatY: number[];
  floatRotate: number[];
  duration: number;
  delay: number;
}[] = [
  {
    id: 'lavender-swirl',
    cellClass: 'col-span-1 justify-self-center w-full flex justify-center',
    haloColor: '#DCD5E5',
    baseRotate: -2.2,
    floatY: [0, -4, 0, 3, 0],
    floatRotate: [-2.2, -1.0, -2.2, -3.4, -2.2],
    duration: 6.4,
    delay: 0,
  },
  {
    id: 'citrus-peel',
    cellClass: 'col-span-1 justify-self-center w-full flex justify-center',
    haloColor: '#EACDB4',
    baseRotate: 2.2,
    floatY: [0, 3.5, 0, -4, 0],
    floatRotate: [2.2, 3.4, 2.2, 1.0, 2.2],
    duration: 7.2,
    delay: 0.6,
  },
  {
    id: 'charcoal-mist',
    cellClass: 'col-span-2 justify-self-center w-[calc(50%-0.25rem)] flex justify-center',
    haloColor: '#CDD0CC',
    baseRotate: -1,
    floatY: [0, -3.5, 0, 4, 0],
    floatRotate: [-1, 0.3, -1, -2.2, -1],
    duration: 5.8,
    delay: 1.1,
  },
];

function useHeroInteractionMode() {
  const [mode, setMode] = useState<{ isMobileViewport: boolean; isTouchFirst: boolean }>(() => {
    if (typeof window === 'undefined') {
      return { isMobileViewport: false, isTouchFirst: false };
    }
    return {
      isMobileViewport: window.matchMedia('(max-width: 767px)').matches,
      isTouchFirst: window.matchMedia('(hover: none), (pointer: coarse)').matches,
    };
  });
  const [layoutEpoch, setLayoutEpoch] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mobileMq = window.matchMedia('(max-width: 767px)');
    const touchMq = window.matchMedia('(hover: none), (pointer: coarse)');

    const sync = () => {
      const nextMobile = mobileMq.matches;
      const nextTouch = touchMq.matches;
      setMode((prev) => {
        if (prev.isMobileViewport !== nextMobile || prev.isTouchFirst !== nextTouch) {
          setLayoutEpoch((k) => k + 1);
          return { isMobileViewport: nextMobile, isTouchFirst: nextTouch };
        }
        return prev;
      });
    };

    const handleOrientation = () => {
      sync();
      setLayoutEpoch((k) => k + 1);
    };

    mobileMq.addEventListener('change', sync);
    touchMq.addEventListener('change', sync);
    window.addEventListener('orientationchange', handleOrientation);

    return () => {
      mobileMq.removeEventListener('change', sync);
      touchMq.removeEventListener('change', sync);
      window.removeEventListener('orientationchange', handleOrientation);
    };
  }, []);

  return { ...mode, layoutEpoch };
}

export const HeroPlayground: React.FC<HeroPlaygroundProps> = ({
  extractedAssets,
  onOpenDetail,
  onDropToBag,
  onDragPositionChange,
  soundMuted,
  onToggleSound,
  bubblesOn,
  onToggleBubbles,
  poppedCount,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [sparkleBurst, setSparkleBurst] = useState(0);
  const [draggingId, setDraggingId] = useState<SoapId | null>(null);
  const recentlyDraggedRef = useRef(false);
  const [resetKeys, setResetKeys] = useState<Record<SoapId, number>>({
    'lavender-swirl': 0,
    'citrus-peel': 0,
    'charcoal-mist': 0,
  });

  const { isMobileViewport, isTouchFirst, layoutEpoch } = useHeroInteractionMode();
  const prefersReducedMotion = useReducedMotion();
  const enableDesktopDrag = !isMobileViewport && !isTouchFirst;

  // Clear any active drag highlight if switching to mobile/touch viewport
  useEffect(() => {
    if (!enableDesktopDrag) {
      setDraggingId(null);
      recentlyDraggedRef.current = false;
      onDragPositionChange(false, 0, 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enableDesktopDrag]);

  return (
    <section
      id="top"
      className="relative overflow-x-clip bg-[#F7F5F0] text-[#292925] pt-6 sm:pt-10 lg:pt-12 pb-14 sm:pb-20 lg:pb-24"
    >
      {/* Subtle Botanical Stone Washes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-24 -right-24 w-96 h-96 sm:w-[460px] sm:h-[460px] rounded-full bg-[#EAE8E2]/70" />
        <div className="absolute bottom-8 -left-24 w-80 h-80 sm:w-[380px] sm:h-[380px] rounded-full bg-[#DCD5E5]/25" />
      </div>

      <div className="relative max-w-[1320px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-center lg:min-h-[calc(100vh-140px)]">
          {/* Left Column: Editorial Serif Typography + Refined CTA */}
          <div className="lg:col-span-5 relative z-20 flex flex-col items-start">
            <div className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-[#484F3D] mb-4 sm:mb-5">
              <span>British Handmade Botanical Soap</span>
              <span aria-hidden="true">·</span>
              <span>Stroud Apothecary</span>
            </div>

            <h1 className="font-[family-name:var(--font-display)] font-normal tracking-tight text-[#292925] leading-[0.94] text-[3.25rem] sm:text-[4.6rem] xl:text-[5.4rem]">
              <span className="block">Get a little</span>
              <span className="relative inline-block mt-1 italic text-[#484F3D]">
                soapy.
                <svg
                  viewBox="0 0 200 14"
                  className="w-full h-3 mt-1 overflow-visible"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2,8 Q72,3 196,7"
                    stroke="#292925"
                    strokeOpacity="0.25"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-4 sm:mt-5 text-base sm:text-lg text-[#292925]/75 max-w-md leading-relaxed">
              Three small-batch bars cold-cured in the Cotswolds. Wrapped gently in cotton paper,
              made to be turned, unwrapped, and enjoyed.
            </p>

            {/* Primary CTA + Secondary Link */}
            <div className="mt-6 sm:mt-8 flex flex-wrap items-center gap-3 sm:gap-3.5">
              <motion.a
                href="#studio-3d"
                onClick={() => soundEngine.playBubblePop(1)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#292925] text-[#F7F5F0] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#484F3D] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Play with the soaps ↗</span>
              </motion.a>

              <motion.a
                href="#collection"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center px-6 py-3.5 rounded-full bg-[#F1EEE7] text-[#292925] text-xs font-medium uppercase tracking-[0.14em] border border-[#292925]/25 hover:border-[#292925] transition-colors whitespace-nowrap shrink-0"
              >
                Meet the bars
              </motion.a>
            </div>

            {/* Sound & Bubbles Play Controls */}
            <div className="mt-6 sm:mt-7 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBubblePop(2);
                  onToggleBubbles();
                }}
                className="px-3.5 py-1.5 rounded-full border border-[#292925]/18 bg-[#F7F5F0] text-[11px] font-medium text-[#292925]/80 hover:border-[#292925] transition-colors tabular-nums"
              >
                {bubblesOn
                  ? `Pop Bubbles${poppedCount > 0 ? ` (${poppedCount})` : ''}`
                  : 'Bubbles Off'}
              </button>

              <button
                type="button"
                onClick={onToggleSound}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#292925]/18 bg-[#F7F5F0] text-[11px] font-medium text-[#292925]/80 hover:border-[#292925] transition-colors"
                aria-label={soundMuted ? 'Unmute playful sound' : 'Mute playful sound'}
              >
                {soundMuted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Muted</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Sound On</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Mobile Triangular Grid (< 768px) */}
          <div
            className="md:hidden relative w-full pt-2 pb-2 select-none touch-pan-y"
            style={{ touchAction: 'pan-y' }}
          >
            {/* Mobile Instruction + Subtle Sparkle */}
            <div className="flex items-center justify-center gap-2 mb-4">
              <span className="font-[family-name:var(--font-hand)] text-xl text-[#484F3D]">
                Tap a bar to explore.
              </span>
              <motion.button
                type="button"
                onClick={() => {
                  soundEngine.playBubblePop(3);
                  setSparkleBurst((c) => c + 1);
                }}
                animate={prefersReducedMotion ? undefined : { rotate: sparkleBurst * 45 }}
                whileTap={{ scale: 0.88 }}
                className="p-1 text-[#484F3D]/60 hover:text-[#484F3D] cursor-pointer touch-pan-y"
                style={{ touchAction: 'pan-y' }}
                aria-label="Playful sparkle"
              >
                <svg viewBox="0 0 36 36" className="w-4 h-4" fill="currentColor">
                  <path d="M18 2 L19.8 16.2 L34 18 L19.8 19.8 L18 34 L16.2 19.8 L2 18 L16.2 16.2 Z" />
                </svg>
              </motion.button>
            </div>

            {/* Stable Triangular 2-Column Grid: Lavender (upper-left), Citrus (upper-right), Charcoal (lower-centre) */}
            <div
              className="relative grid grid-cols-2 gap-x-2 gap-y-5 items-start w-full touch-pan-y"
              style={{ touchAction: 'pan-y' }}
            >
              {MOBILE_TRIANGLE_LAYOUT.map((slot) => {
                const product = SOAP_PRODUCTS.find((p) => p.id === slot.id)!;
                const imgUrl = extractedAssets?.[slot.id]?.frontCutout || product.frontImage;

                return (
                  <div
                    key={slot.id}
                    className={`${slot.cellClass} touch-pan-y`}
                    style={{ touchAction: 'pan-y' }}
                  >
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                      onClick={() => {
                        soundEngine.playSoftClick();
                        onOpenDetail(product.id);
                      }}
                      data-no-bubble-pop
                      className="group relative flex flex-col items-center w-full max-w-[228px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#484F3D] focus-visible:ring-offset-2 rounded-2xl cursor-pointer touch-pan-y"
                      style={{ touchAction: 'pan-y' }}
                    >
                      {/* Fixed-proportion image slot (~41% of mobile content width inside each 50% grid cell) */}
                      <div className="relative w-[82%] aspect-[1520/1460] flex items-center justify-center">
                        {/* Soft restrained mineral halo */}
                        <div
                          className="pointer-events-none absolute inset-[12%] rounded-full opacity-55"
                          style={{ backgroundColor: slot.haloColor }}
                          aria-hidden="true"
                        />

                        {/* Grounded soft natural shadow */}
                        <div
                          className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-[72%] h-3 rounded-full bg-[#292925]/14 blur-sm"
                          aria-hidden="true"
                        />

                        {/* Dedicated bounded floating animation wrapper (isolated from layout & label) */}
                        <motion.div
                          className="relative w-full h-full flex items-center justify-center will-change-transform"
                          initial={{ y: 0, rotate: slot.baseRotate }}
                          animate={
                            prefersReducedMotion
                              ? { y: 0, rotate: slot.baseRotate }
                              : {
                                  y: slot.floatY,
                                  rotate: slot.floatRotate,
                                }
                          }
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : {
                                  duration: slot.duration,
                                  delay: slot.delay,
                                  ease: 'easeInOut',
                                  repeat: Infinity,
                                }
                          }
                        >
                          <img
                            src={imgUrl}
                            width={1520}
                            height={1460}
                            alt={`oozo ${product.name} handmade soap bar`}
                            draggable={false}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(41,41,37,0.14)] pointer-events-none select-none"
                          />
                        </motion.div>
                      </div>

                      {/* Stable Product Name & Price Label (never floats or overlaps) */}
                      <span className="mt-2 inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-full bg-[#F7F5F0]/95 border border-[#292925]/20 text-[#292925] shadow-xs whitespace-nowrap max-w-full">
                        <span className="font-[family-name:var(--font-serif)] font-medium text-[11px] sm:text-[12px] leading-none">
                          {product.name}
                        </span>
                        <span className="text-[#292925]/40 text-[10px] leading-none" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-[10px] leading-none tabular-nums text-[#292925]/75">
                          £{product.price}
                        </span>
                      </span>
                    </motion.button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Desktop / Tablet Stage (>= 768px) */}
          <div
            ref={stageRef}
            className="hidden md:block lg:col-span-7 relative h-[548px] lg:h-[600px] select-none"
            style={{ touchAction: enableDesktopDrag ? undefined : 'pan-y' }}
          >
            {/* Subtle Apothecary Specimen Note */}
            <div className="pointer-events-none absolute top-0 lg:top-2 right-4 sm:right-10 lg:right-12 z-30 flex items-center gap-2">
              {enableDesktopDrag && (
                <svg
                  viewBox="0 0 80 48"
                  className="w-12 h-8 text-[#292925]/45 -rotate-12"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M68,8 C44,6 24,18 14,38"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeDasharray="3 4"
                  />
                  <path
                    d="M10,27 L13,40 L25,34"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
              <span className="font-[family-name:var(--font-hand)] text-xl sm:text-2xl text-[#484F3D] rotate-2">
                {enableDesktopDrag ? 'Psst… try dragging me!' : 'Tap a bar to explore.'}
              </span>
            </div>

            {/* Delicate Botanical Sparkle Stars (clickable!) */}
            <motion.button
              type="button"
              onClick={() => {
                soundEngine.playBubblePop(3);
                setSparkleBurst((c) => c + 1);
              }}
              animate={prefersReducedMotion ? undefined : { rotate: sparkleBurst * 45 }}
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.88 }}
              className="absolute top-12 left-[45%] z-20 p-2 text-[#484F3D]/55 hover:text-[#484F3D] cursor-pointer"
              aria-label="Playful sparkle"
            >
              <svg viewBox="0 0 36 36" className="w-6 h-6" fill="currentColor">
                <path d="M18 2 L19.8 16.2 L34 18 L19.8 19.8 L18 34 L16.2 19.8 L2 18 L16.2 16.2 Z" />
              </svg>
            </motion.button>

            <motion.button
              type="button"
              onClick={() => {
                soundEngine.playBubblePop(1);
                setSparkleBurst((c) => c + 1);
              }}
              animate={prefersReducedMotion ? undefined : { rotate: -sparkleBurst * 45 }}
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.88 }}
              className="absolute bottom-14 right-8 z-20 p-2 text-[#292925]/40 hover:text-[#292925] cursor-pointer"
              aria-label="Playful sparkle"
            >
              <svg viewBox="0 0 36 36" className="w-5 h-5" fill="currentColor">
                <path d="M18 2 L19.5 16.5 L34 18 L19.5 19.5 L18 34 L16.5 19.5 L2 18 L16.5 16.5 Z" />
              </svg>
            </motion.button>

            {/* Delicate Translucent Hero Bubbles */}
            <div
              className="pointer-events-none absolute top-[48%] left-[12%] w-11 h-11 rounded-full border border-white/80"
              style={{
                background:
                  'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.65), rgba(220,213,229,0.16) 65%, rgba(170,169,162,0.22))',
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute top-[18%] right-[32%] w-7 h-7 rounded-full border border-white/80"
              style={{
                background:
                  'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.65), rgba(234,205,180,0.18) 65%, rgba(170,169,162,0.2))',
              }}
              aria-hidden="true"
            />

            {/* Floating Uploaded Soap Cutouts (draggable on desktop fine-pointer, tap-only on touch tablets) */}
            {SOAP_HERO_LAYOUT.map((slot) => {
              const product = SOAP_PRODUCTS.find((p) => p.id === slot.id)!;
              const imgUrl = extractedAssets?.[slot.id]?.frontCutout || product.frontImage;

              return (
                <motion.div
                  key={`${slot.id}-${resetKeys[slot.id]}-${layoutEpoch}`}
                  drag={enableDesktopDrag}
                  dragConstraints={enableDesktopDrag ? stageRef : undefined}
                  dragElastic={enableDesktopDrag ? 0.28 : 0}
                  dragMomentum={enableDesktopDrag}
                  whileHover={
                    enableDesktopDrag ? { scale: 1.04, rotate: slot.rotate * 0.5 } : undefined
                  }
                  whileDrag={enableDesktopDrag ? { scale: 1.08, zIndex: 40, rotate: 0 } : undefined}
                  whileTap={!enableDesktopDrag ? { scale: 0.96 } : undefined}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1, y: 0, rotate: slot.rotate }
                      : { opacity: 0, y: 20, rotate: slot.rotate }
                  }
                  animate={{ opacity: 1, y: 0, rotate: slot.rotate }}
                  transition={{ type: 'spring', stiffness: 250, damping: 22 }}
                  onDragStart={
                    enableDesktopDrag
                      ? () => {
                          recentlyDraggedRef.current = true;
                          setDraggingId(slot.id);
                          soundEngine.playSoftClick();
                        }
                      : undefined
                  }
                  onDrag={
                    enableDesktopDrag
                      ? (_e, info) => {
                          onDragPositionChange(true, info.point.x, info.point.y);
                        }
                      : undefined
                  }
                  onDragEnd={
                    enableDesktopDrag
                      ? (_e, info) => {
                          setDraggingId(null);
                          onDragPositionChange(false, info.point.x, info.point.y);
                          const droppedInBag = onDropToBag(product, info.point);
                          if (droppedInBag) {
                            setResetKeys((prev) => ({
                              ...prev,
                              [slot.id]: prev[slot.id] + 1,
                            }));
                          }
                          window.setTimeout(() => {
                            recentlyDraggedRef.current = false;
                          }, 120);
                        }
                      : undefined
                  }
                  onClick={() => {
                    if (!recentlyDraggedRef.current && draggingId !== slot.id) {
                      soundEngine.playSoftClick();
                      onOpenDetail(product.id);
                    }
                  }}
                  data-no-bubble-pop
                  style={{ touchAction: enableDesktopDrag ? undefined : 'pan-y' }}
                  className={`absolute ${slot.posClass} ${slot.scaleClass} ${
                    enableDesktopDrag ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                  } z-20 group`}
                >
                  {/* Soft restrained mineral halo */}
                  <div
                    className="pointer-events-none absolute inset-6 rounded-full opacity-55 transition-transform duration-500 group-hover:scale-105"
                    style={{ backgroundColor: slot.haloColor }}
                    aria-hidden="true"
                  />

                  {/* Realistic soft natural shadow */}
                  <div
                    className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 w-[74%] h-5 rounded-full bg-[#292925]/14 blur-md"
                    aria-hidden="true"
                  />

                  <div className="relative">
                    <div className="w-full aspect-[1520/1460]">
                      <img
                        src={imgUrl}
                        width={1520}
                        height={1460}
                        alt={`oozo ${product.name} handmade soap bar`}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(41,41,37,0.14)] pointer-events-none"
                      />
                    </div>

                    {/* Minimalist Specimen Tag */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        soundEngine.playSoftClick();
                        onOpenDetail(product.id);
                      }}
                      className="mt-1.5 mx-auto flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7F5F0]/95 border border-[#292925]/20 text-[11px] text-[#292925] shadow-xs opacity-90 group-hover:opacity-100 hover:border-[#292925] transition-all whitespace-nowrap"
                    >
                      <span className="font-[family-name:var(--font-serif)] font-medium text-xs">
                        {product.name}
                      </span>
                      <span className="text-[#292925]/45">·</span>
                      <span className="font-mono text-[10px] tabular-nums text-[#292925]/75">
                        £{product.price}
                      </span>
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
