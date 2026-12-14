import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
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
    posClass: 'top-3 left-2 sm:left-6 lg:left-4',
    rotate: -7,
    haloColor: '#DCD5E5',
    scaleClass: 'w-44 sm:w-56 lg:w-64',
  },
  {
    id: 'citrus-peel',
    posClass: 'top-24 right-0 sm:right-6 lg:right-4',
    rotate: 6,
    haloColor: '#EACDB4',
    scaleClass: 'w-48 sm:w-60 lg:w-68',
  },
  {
    id: 'charcoal-mist',
    posClass: 'bottom-2 left-1/2 -translate-x-1/2 sm:left-[37%] sm:translate-x-0',
    rotate: -3,
    haloColor: '#CDD0CC',
    scaleClass: 'w-44 sm:w-56 lg:w-64',
  },
];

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

  return (
    <section
      id="top"
      className="relative overflow-x-clip bg-[#F7F5F0] text-[#292925] pt-8 sm:pt-12 pb-16 sm:pb-24"
    >
      {/* Subtle Botanical Stone Washes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-24 -right-24 w-96 h-96 sm:w-[460px] sm:h-[460px] rounded-full bg-[#EAE8E2]/70" />
        <div className="absolute bottom-8 -left-24 w-80 h-80 sm:w-[380px] sm:h-[380px] rounded-full bg-[#DCD5E5]/25" />
      </div>

      <div className="relative max-w-[1320px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center min-h-[calc(100vh-140px)]">
          {/* Left Column: Editorial Serif Typography + Refined CTA */}
          <div className="lg:col-span-5 relative z-20 flex flex-col items-start">
            <div className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-[#484F3D] mb-5">
              <span>British Handmade Botanical Soap</span>
              <span aria-hidden="true">·</span>
              <span>Stroud Apothecary</span>
            </div>

            <h1 className="font-[family-name:var(--font-display)] font-normal tracking-tight text-[#292925] leading-[0.94] text-[3.5rem] sm:text-[4.6rem] xl:text-[5.4rem]">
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

            <p className="mt-5 text-base sm:text-lg text-[#292925]/75 max-w-md leading-relaxed">
              Three small-batch bars cold-cured in the Cotswolds. Wrapped gently in cotton paper,
              made to be turned, unwrapped, and enjoyed.
            </p>

            {/* Primary CTA + Secondary Link */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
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
            <div className="mt-7 flex flex-wrap items-center gap-2.5">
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

          {/* Right Column: Floating Interactive Soap Specimens */}
          <div
            ref={stageRef}
            className="lg:col-span-7 relative h-[470px] sm:h-[540px] lg:h-[600px] select-none"
          >
            {/* Subtle Apothecary Specimen Note */}
            <div className="pointer-events-none absolute -top-2 sm:top-2 right-4 sm:right-12 z-30 flex items-center gap-2">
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
              <span className="font-[family-name:var(--font-hand)] text-xl sm:text-2xl text-[#484F3D] rotate-2">
                Psst… try dragging me!
              </span>
            </div>

            {/* Delicate Botanical Sparkle Stars (clickable!) */}
            <motion.button
              type="button"
              onClick={() => {
                soundEngine.playBubblePop(3);
                setSparkleBurst((c) => c + 1);
              }}
              animate={{ rotate: sparkleBurst * 45 }}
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
              animate={{ rotate: -sparkleBurst * 45 }}
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.88 }}
              className="hidden sm:block absolute bottom-14 right-8 z-20 p-2 text-[#292925]/40 hover:text-[#292925] cursor-pointer"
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

            {/* Draggable Floating Uploaded Soap Cutouts */}
            {SOAP_HERO_LAYOUT.map((slot) => {
              const product = SOAP_PRODUCTS.find((p) => p.id === slot.id)!;
              const imgUrl = extractedAssets?.[slot.id]?.frontCutout || product.frontImage;

              return (
                <motion.div
                  key={`${slot.id}-${resetKeys[slot.id]}`}
                  drag
                  dragConstraints={stageRef}
                  dragElastic={0.28}
                  dragMomentum
                  whileHover={{ scale: 1.04, rotate: slot.rotate * 0.5 }}
                  whileDrag={{ scale: 1.08, zIndex: 40, rotate: 0 }}
                  initial={{ opacity: 0, y: 20, rotate: slot.rotate }}
                  animate={{ opacity: 1, y: 0, rotate: slot.rotate }}
                  transition={{ type: 'spring', stiffness: 250, damping: 22 }}
                  onDragStart={() => {
                    recentlyDraggedRef.current = true;
                    setDraggingId(slot.id);
                    soundEngine.playSoftClick();
                  }}
                  onDrag={(_e, info) => {
                    onDragPositionChange(true, info.point.x, info.point.y);
                  }}
                  onDragEnd={(_e, info) => {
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
                  }}
                  onClick={() => {
                    if (!recentlyDraggedRef.current && draggingId !== slot.id) {
                      soundEngine.playSoftClick();
                      onOpenDetail(product.id);
                    }
                  }}
                  data-no-bubble-pop
                  className={`absolute ${slot.posClass} ${slot.scaleClass} cursor-grab active:cursor-grabbing z-20 group`}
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
                    <img
                      src={imgUrl}
                      alt={`oozo ${product.name} handmade soap bar`}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="w-full h-auto object-contain drop-shadow-[0_14px_24px_rgba(41,41,37,0.14)] pointer-events-none"
                    />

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
