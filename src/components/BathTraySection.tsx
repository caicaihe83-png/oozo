import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, GripVertical, Plus, ShoppingBag, X } from 'lucide-react';
import {
  SOAP_PRODUCTS,
  SOAP_VARIANTS,
  SoapId,
  SoapVariantId,
} from '../data/products';
import { ExtractedAssetMap } from '../utils/soapImageExtractor';
import { ExtractedTrayMap, TRAY_DEFINITIONS } from '../utils/trayExtractor';
import { soundEngine } from '../utils/sound';

const SLOT_ROTATIONS = [-3.5, 2.8, -2.4];

export interface TraySetPricing {
  soapCount: number;
  dishCount: number;
  soapIndividualTotal: number;
  soapSubtotal: number;
  soapSavings: number;
  dishSubtotal: number;
  finalTotal: number;
  variantLabel: string;
}

export function computeTraySetPricing(
  slots: (SoapId | null)[],
  variantId: SoapVariantId,
  dishSelected: boolean[],
): TraySetPricing {
  const variant = SOAP_VARIANTS.find((v) => v.id === variantId) ?? SOAP_VARIANTS[0];
  const chosenSoaps = slots.filter((id): id is SoapId => id !== null);
  const soapCount = chosenSoaps.length;

  const soapIndividualTotal = chosenSoaps.reduce((sum, id) => {
    const prod = SOAP_PRODUCTS.find((p) => p.id === id);
    return sum + (prod?.price ?? 14) + variant.priceDelta;
  }, 0);

  // Preserve 3-bar bundle pricing (£38 for wrapped bars; scales by -£1 per bar for unwrapped refills)
  const trioBundleTarget = 38 + 3 * variant.priceDelta;
  const soapSubtotal = soapCount === 3 ? trioBundleTarget : soapIndividualTotal;
  const soapSavings = Math.max(0, soapIndividualTotal - soapSubtotal);

  const dishCount = TRAY_DEFINITIONS.reduce(
    (cnt, _, idx) => cnt + (dishSelected[idx] ? 1 : 0),
    0,
  );
  const dishSubtotal = TRAY_DEFINITIONS.reduce(
    (sum, def, idx) => sum + (dishSelected[idx] ? def.dish.price : 0),
    0,
  );

  return {
    soapCount,
    dishCount,
    soapIndividualTotal,
    soapSubtotal,
    soapSavings,
    dishSubtotal,
    finalTotal: soapSubtotal + dishSubtotal,
    variantLabel: variant.label,
  };
}

interface BathTraySectionProps {
  extractedAssets: ExtractedAssetMap | null;
  trayAssets: ExtractedTrayMap | null;
  traySlots: (SoapId | null)[];
  trayVariant: SoapVariantId;
  dishSelected: boolean[];
  highlightDishes: boolean;
  onChangeVariant: (variant: SoapVariantId) => void;
  onPlaceInSlot: (slotIndex: number, soapId: SoapId) => void;
  onSwapSlots: (fromIndex: number, toIndex: number) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onToggleDish: (slotIndex: number) => void;
  onApplyPreset: (slots: (SoapId | null)[]) => void;
  onClearTray: () => void;
  onAddTraySetToBag: (e?: React.MouseEvent) => void;
  onSpawnBubbles: (x: number, y: number, count?: number) => void;
}

export const BathTraySection: React.FC<BathTraySectionProps> = ({
  extractedAssets,
  trayAssets,
  traySlots,
  trayVariant,
  dishSelected,
  highlightDishes,
  onChangeVariant,
  onPlaceInSlot,
  onSwapSlots,
  onRemoveSlot,
  onToggleDish,
  onApplyPreset,
  onClearTray,
  onAddTraySetToBag,
  onSpawnBubbles,
}) => {
  const trayElRefs = useRef<(HTMLDivElement | null)[]>([null, null, null]);
  const [hoverSlotIndex, setHoverSlotIndex] = useState<number | null>(null);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);
  const [pendingPlaceSoapId, setPendingPlaceSoapId] = useState<SoapId | null>(null);

  const [dragState, setDragState] = useState<{
    soapId: SoapId;
    fromSlotIndex: number | null;
    x: number;
    y: number;
  } | null>(null);

  const activeVariantObj =
    SOAP_VARIANTS.find((v) => v.id === trayVariant) ?? SOAP_VARIANTS[0];

  const pricing = useMemo(
    () => computeTraySetPricing(traySlots, trayVariant, dishSelected),
    [traySlots, trayVariant, dishSelected],
  );

  const hitTestTraySlot = (clientX: number, clientY: number): number | null => {
    for (let i = 0; i < 3; i++) {
      const el = trayElRefs.current[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (
        clientX >= r.left - 8 &&
        clientX <= r.right + 8 &&
        clientY >= r.top - 8 &&
        clientY <= r.bottom + 8
      ) {
        return i;
      }
    }
    return null;
  };

  // Unwrapped front-facing photograph always shown inside dish preview
  const getUnwrappedSoapImage = (soapId: SoapId): string => {
    const prod = SOAP_PRODUCTS.find((p) => p.id === soapId) ?? SOAP_PRODUCTS[0];
    return extractedAssets?.[soapId]?.unwrappedBodyCutout || prod.unwrappedImage;
  };

  // Drag new bar from top shelf onto any of the three ceramic dishes
  const startShelfDrag = (soapId: SoapId, e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const startX = e.clientX;
    const startY = e.clientY;
    let active = false;

    const onMove = (ev: PointerEvent) => {
      if (!active && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 6) {
        active = true;
        setPendingPlaceSoapId(null);
        soundEngine.playSoftClick();
      }
      if (active) {
        setDragState({ soapId, fromSlotIndex: null, x: ev.clientX, y: ev.clientY });
        setHoverSlotIndex(hitTestTraySlot(ev.clientX, ev.clientY));
      }
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (active) {
        const targetIdx = hitTestTraySlot(ev.clientX, ev.clientY);
        if (targetIdx !== null) {
          soundEngine.playTrayDrop();
          onPlaceInSlot(targetIdx, soapId);
          onSpawnBubbles(ev.clientX, ev.clientY, 3);
          setSelectedSlotIndex(null);
        }
      }
      setDragState(null);
      setHoverSlotIndex(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Drag placed bar between ceramic dishes (swap / move / drag off to remove)
  const startTraySoapDrag = (
    slotIndex: number,
    soapId: SoapId,
    e: React.PointerEvent,
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (pendingPlaceSoapId) return; // allow click on dish to place pending soap
    e.stopPropagation();

    const startX = e.clientX;
    const startY = e.clientY;
    let active = false;

    const onMove = (ev: PointerEvent) => {
      if (!active && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 6) {
        active = true;
        soundEngine.playSoftClick();
      }
      if (active) {
        setDragState({ soapId, fromSlotIndex: slotIndex, x: ev.clientX, y: ev.clientY });
        setHoverSlotIndex(hitTestTraySlot(ev.clientX, ev.clientY));
      }
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (active) {
        const targetIdx = hitTestTraySlot(ev.clientX, ev.clientY);
        if (targetIdx !== null) {
          if (targetIdx !== slotIndex) {
            soundEngine.playTrayDrop();
            onSwapSlots(slotIndex, targetIdx);
            onSpawnBubbles(ev.clientX, ev.clientY, 3);
          }
        } else {
          // Dragged clear off the dishes -> remove soap only (keep explicit dish selection intact)
          soundEngine.playSoftClick();
          onRemoveSlot(slotIndex);
          setSelectedSlotIndex(null);
        }
      } else {
        setSelectedSlotIndex((prev) => (prev === slotIndex ? null : slotIndex));
      }
      setDragState(null);
      setHoverSlotIndex(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Tap-to-place / "+" quick-add alternative for accessibility & mobile
  const handleQuickAddClick = (soapId: SoapId, e: React.MouseEvent) => {
    const emptyIdx = traySlots.findIndex((s) => s === null);
    if (emptyIdx !== -1) {
      soundEngine.playTrayDrop();
      onPlaceInSlot(emptyIdx, soapId);
      setPendingPlaceSoapId(null);
      const trayEl = trayElRefs.current[emptyIdx];
      if (trayEl) {
        const r = trayEl.getBoundingClientRect();
        onSpawnBubbles(r.left + r.width / 2, r.top + r.height / 2, 3);
      } else {
        onSpawnBubbles(e.clientX, e.clientY, 3);
      }
    } else {
      soundEngine.playSoftClick();
      setPendingPlaceSoapId((prev) => (prev === soapId ? null : soapId));
    }
  };

  const pendingPlaceProduct = pendingPlaceSoapId
    ? SOAP_PRODUCTS.find((p) => p.id === pendingPlaceSoapId) ?? null
    : null;

  const summaryParts: string[] = [];
  if (pricing.soapCount > 0) {
    summaryParts.push(`${pricing.soapCount} ${pricing.soapCount === 1 ? 'soap' : 'soaps'}`);
  }
  if (pricing.dishCount > 0) {
    summaryParts.push(
      `${pricing.dishCount} ${pricing.dishCount === 1 ? 'ceramic dish' : 'ceramic dishes'}`,
    );
  }
  const hasSelection = pricing.soapCount > 0 || pricing.dishCount > 0;

  return (
    <section
      id="bath-tray"
      className="relative bg-[#EAE8E2] text-[#292925] py-16 sm:py-24 border-t border-[#292925]/10 overflow-hidden"
    >
      {/* Subtle Laboratory Limestone Surface Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(41,41,37,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(41,41,37,0.05) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
        aria-hidden="true"
      />

      <div className="relative max-w-[1320px] mx-auto px-5 sm:px-8">
        {/* Heading & Packaging / Preset Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#484F3D] mb-2">
              Curated Stoneware &amp; Soap Pairing
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-5xl sm:text-6xl font-medium tracking-tight text-[#292925] leading-[0.96]">
              Build your bath tray.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#292925]/75 max-w-xl leading-relaxed">
              Choose your soaps, pair them with a ceramic dish and create your own set.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Preserved Soap Packaging Variant Toggle */}
            <div
              className="inline-flex items-center p-1 rounded-full bg-[#F7F5F0] border border-[#292925]/20"
              role="group"
              aria-label="Soap packaging selection"
            >
              {SOAP_VARIANTS.map((variant) => {
                const active = trayVariant === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playSoftClick();
                      onChangeVariant(variant.id);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#292925] text-[#F7F5F0]'
                        : 'text-[#292925]/70 hover:text-[#292925]'
                    }`}
                  >
                    {variant.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playTrayDrop();
                setPendingPlaceSoapId(null);
                onApplyPreset(['lavender-swirl', 'citrus-peel', 'charcoal-mist']);
              }}
              className="px-4 py-2 rounded-full bg-[#F7F5F0] border border-[#292925]/25 text-xs font-medium hover:border-[#292925] transition-colors whitespace-nowrap"
            >
              Signature Trio (£{38 + 3 * activeVariantObj.priceDelta})
            </button>
          </div>
        </div>

        {/* Selectable Soap Products Row */}
        <div className="mb-10 flex flex-wrap items-center justify-center gap-3.5 sm:gap-5">
          {SOAP_PRODUCTS.map((product) => {
            const thumbSrc = extractedAssets?.[product.id]?.frontCard || product.frontImage;
            const isPending = pendingPlaceSoapId === product.id;
            const barPrice = product.price + activeVariantObj.priceDelta;

            return (
              <motion.div
                key={product.id}
                draggable
                onDragStart={(e) => {
                  const dt = (e as unknown as React.DragEvent).dataTransfer;
                  if (dt) {
                    dt.setData('application/oozo-tray-add', product.id);
                  }
                }}
                onPointerDown={(e) => startShelfDrag(product.id, e)}
                onClick={() => {
                  // Tap on shelf card enters tap-to-place mode on touch devices without fighting drag
                  if (!dragState) {
                    setPendingPlaceSoapId((prev) =>
                      prev === product.id ? null : product.id,
                    );
                  }
                }}
                whileHover={{ y: -3 }}
                data-no-bubble-pop
                className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border shadow-xs cursor-grab active:cursor-grabbing select-none transition-colors ${
                  isPending
                    ? 'bg-[#F1EEE7] border-[#484F3D] ring-1 ring-[#484F3D]/35'
                    : 'bg-[#F7F5F0] border-[#292925]/15'
                }`}
              >
                <GripVertical className="w-3.5 h-3.5 text-[#292925]/35 shrink-0" />
                <img
                  src={thumbSrc}
                  alt={product.name}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 object-contain pointer-events-none"
                />
                <div className="pr-1">
                  <span className="block font-[family-name:var(--font-serif)] text-base font-medium text-[#292925]">
                    {product.name}
                  </span>
                  <span className="block font-mono text-[11px] tabular-nums text-[#292925]/60">
                    £{barPrice}
                  </span>
                </div>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleQuickAddClick(product.id, e);
                  }}
                  className="p-2 rounded-full bg-[#F1EEE7] border border-[#292925]/20 hover:bg-[#484F3D] hover:text-[#F7F5F0] hover:border-[#484F3D] transition-colors"
                  aria-label={`Add ${product.name} to a ceramic dish`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </div>

        {/* Helpful inline prompt when user tapped a soap or when navigated from Studio 3D */}
        {(pendingPlaceProduct || highlightDishes) && (
          <div className="mb-6 flex items-center justify-center">
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-[#F7F5F0] border border-[#484F3D]/40 text-xs text-[#292925] shadow-xs">
              {pendingPlaceProduct ? (
                <>
                  <span>
                    Tap any dish below to place{' '}
                    <strong className="font-medium">{pendingPlaceProduct.name}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingPlaceSoapId(null)}
                    className="text-[#292925]/60 hover:text-[#292925] underline underline-offset-2"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <span>
                  Soap preselected — tick <strong className="font-medium">Include dish</strong> under any ceramic piece to add it to your set
                </span>
              )}
            </div>
          </div>
        )}

        {/* Three Horizontal Ceramic Dishes Directly on Warm Neutral Worktop */}
        <div
          onClick={() => setSelectedSlotIndex(null)}
          className="grid grid-cols-1 md:grid-cols-3 items-end justify-items-center gap-12 md:gap-10 lg:gap-12 py-2 sm:py-4"
        >
          {TRAY_DEFINITIONS.map((trayDef, slotIndex) => {
            const placedSoapId = traySlots[slotIndex] ?? null;
            const placedProduct = placedSoapId
              ? SOAP_PRODUCTS.find((p) => p.id === placedSoapId) ?? null
              : null;
            const trayExtracted = trayAssets?.[trayDef.id];
            const traySrc = trayExtracted?.cutoutUrl || trayDef.src;
            const trayAspect = trayExtracted?.aspectRatio || trayDef.defaultAspect;
            const isDishChecked = Boolean(dishSelected[slotIndex]);

            const isDropTargetHover =
              hoverSlotIndex === slotIndex &&
              dragState !== null &&
              dragState.fromSlotIndex !== slotIndex;
            const isBeingDraggedOut = dragState?.fromSlotIndex === slotIndex;
            const isTapTarget = Boolean(pendingPlaceSoapId);
            const isSelected = selectedSlotIndex === slotIndex;

            return (
              <div
                key={trayDef.id}
                className="w-full flex flex-col items-center"
              >
                {/* Dish Photography + Placed Unwrapped Soap Area (fixed height alignment baseline on desktop) */}
                <div className="w-full md:h-[295px] lg:h-[325px] flex items-center justify-center">
                  <div
                    ref={(el) => {
                      trayElRefs.current[slotIndex] = el;
                    }}
                    onClick={(e) => {
                      if (pendingPlaceSoapId) {
                        e.stopPropagation();
                        soundEngine.playTrayDrop();
                        onPlaceInSlot(slotIndex, pendingPlaceSoapId);
                        const r = e.currentTarget.getBoundingClientRect();
                        onSpawnBubbles(r.left + r.width / 2, r.top + r.height / 2, 3);
                        setPendingPlaceSoapId(null);
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setHoverSlotIndex(slotIndex);
                    }}
                    onDragLeave={() => {
                      setHoverSlotIndex((prev) => (prev === slotIndex ? null : prev));
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setHoverSlotIndex(null);
                      const soapId = e.dataTransfer.getData('application/oozo-tray-add') as SoapId;
                      if (soapId && SOAP_PRODUCTS.some((p) => p.id === soapId)) {
                        soundEngine.playTrayDrop();
                        onPlaceInSlot(slotIndex, soapId);
                        onSpawnBubbles(e.clientX, e.clientY, 3);
                      }
                    }}
                    style={{
                      aspectRatio: `${trayAspect}`,
                      maxWidth: `${Math.round(315 * trayDef.displayScale)}px`,
                    }}
                    className={`relative w-full flex items-center justify-center select-none transition-transform duration-300 ${
                      isTapTarget ? 'cursor-pointer' : ''
                    } ${
                      isDropTargetHover || isTapTarget
                        ? 'scale-[1.035]'
                        : isDishChecked
                          ? 'scale-[1.015]'
                          : 'scale-100'
                    }`}
                    aria-label={`${trayDef.dish.name} ceramic dish${
                      placedProduct ? ` holding ${placedProduct.name}` : ''
                    }`}
                  >
                    {/* Soft Natural Contact Shadow on Worktop */}
                    <div
                      className="pointer-events-none absolute inset-[10%] rounded-full bg-[#292925]/15 blur-xl translate-y-3"
                      aria-hidden="true"
                    />

                    {/* Stoneware Dish Photograph (Zero Heavy Box or Card Outline) */}
                    <img
                      src={traySrc}
                      alt={`${trayDef.dish.name} — ${trayDef.dish.description}`}
                      draggable={false}
                      className="w-full h-full object-contain pointer-events-none transition-[filter] duration-200"
                      style={{
                        filter: isDropTargetHover
                          ? 'drop-shadow(0 0 18px rgba(72,79,61,0.38)) drop-shadow(0 14px 20px rgba(41,41,37,0.16))'
                          : highlightDishes
                            ? 'drop-shadow(0 0 16px rgba(72,79,61,0.34)) drop-shadow(0 12px 18px rgba(41,41,37,0.15))'
                            : isDishChecked
                              ? 'drop-shadow(0 14px 22px rgba(72,79,61,0.22))'
                              : 'drop-shadow(0 12px 18px rgba(41,41,37,0.14))',
                      }}
                    />

                    {/* Unwrapped Front-Facing Soap Body Visual Preview Inside Dish */}
                    {placedSoapId && placedProduct && !isBeingDraggedOut && (
                      <motion.div
                        key={`${slotIndex}-${placedSoapId}`}
                        initial={{ opacity: 0, scale: 0.78, y: -14 }}
                        animate={{
                          opacity: 1,
                          scale: 1,
                          y: 0,
                          rotate: SLOT_ROTATIONS[slotIndex],
                        }}
                        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                        onPointerDown={(e) => startTraySoapDrag(slotIndex, placedSoapId, e)}
                        data-no-bubble-pop
                        style={{
                          left: `${trayDef.soapCenterX}%`,
                          top: `${trayDef.soapCenterY}%`,
                          width: `${trayDef.soapWidthPct}%`,
                          touchAction: 'none',
                        }}
                        className={`group absolute -translate-x-1/2 -translate-y-1/2 z-10 ${
                          pendingPlaceSoapId ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
                        }`}
                        title={`${placedProduct.name} — drag to swap dishes, drag off to remove, or tap ×`}
                      >
                        <div
                          className="pointer-events-none absolute -bottom-[5%] left-1/2 -translate-x-1/2 w-[82%] h-[18%] rounded-full bg-[#292925]/24 blur-sm"
                          aria-hidden="true"
                        />

                        <img
                          src={getUnwrappedSoapImage(placedSoapId)}
                          alt={`oozo ${placedProduct.name} soap bar preview on ${trayDef.dish.name}`}
                          draggable={false}
                          className="relative w-full h-auto object-contain pointer-events-none drop-shadow-[0_8px_12px_rgba(41,41,37,0.20)]"
                        />

                        {!pendingPlaceSoapId && (
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              soundEngine.playSoftClick();
                              onRemoveSlot(slotIndex);
                              setSelectedSlotIndex(null);
                            }}
                            className={`absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#292925] text-[#F7F5F0] border border-[#F7F5F0]/80 flex items-center justify-center shadow-md transition-opacity ${
                              isSelected
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
                            }`}
                            aria-label={`Remove ${placedProduct.name} from ${trayDef.dish.name}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* Dish Serif Name & Independent Include Dish Purchase Toggle Underneath */}
                <div className="mt-3 text-center flex flex-col items-center max-w-[270px]">
                  <h3
                    className={`font-[family-name:var(--font-serif)] text-2xl font-medium transition-colors ${
                      isDishChecked ? 'text-[#484F3D]' : 'text-[#292925]'
                    }`}
                  >
                    {trayDef.dish.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#292925]/65 leading-snug">
                    {trayDef.dish.description}
                  </p>

                  <motion.button
                    type="button"
                    role="checkbox"
                    aria-checked={isDishChecked}
                    whileTap={{ scale: 0.96 }}
                    animate={isDishChecked ? { scale: [1, 1.04, 1] } : { scale: 1 }}
                    transition={{ duration: 0.22 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      soundEngine.playSoftClick();
                      onToggleDish(slotIndex);
                    }}
                    className={`mt-3.5 inline-flex items-center gap-2.5 px-4 py-2 rounded-full border text-xs font-medium transition-all ${
                      isDishChecked
                        ? 'bg-[#484F3D]/10 border-[#484F3D] text-[#292925] shadow-xs'
                        : highlightDishes
                          ? 'bg-[#F7F5F0] border-[#484F3D] text-[#292925] ring-2 ring-[#484F3D]/25'
                          : 'bg-[#F7F5F0]/90 border-[#292925]/22 text-[#292925]/85 hover:border-[#292925]'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors ${
                        isDishChecked
                          ? 'bg-[#484F3D] border-[#484F3D] text-[#F7F5F0]'
                          : 'bg-white border-[#292925]/35'
                      }`}
                    >
                      {isDishChecked && <Check className="w-3 h-3 stroke-[2.75]" />}
                    </span>
                    <span>Include dish</span>
                    <span className="font-mono text-[11px] tabular-nums text-[#292925]/70">
                      +£{trayDef.dish.price}
                    </span>
                  </motion.button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Selection Summary, Price Breakdown & Add Set to Bag */}
        <div className="mt-12 pt-7 border-t border-[#292925]/12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#484F3D]">
              {hasSelection
                ? `${summaryParts.join(' · ')}${
                    pricing.soapCount > 0 ? ` · ${pricing.variantLabel}` : ''
                  }`
                : 'Drag soaps onto dishes or include any ceramic dish for +£12'}
            </p>

            {/* Detailed Subtotal & Bundle Savings Breakdown */}
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
              <div className="flex items-baseline gap-2.5">
                <span className="font-[family-name:var(--font-serif)] text-3xl sm:text-4xl font-medium tabular-nums text-[#292925]">
                  £{pricing.finalTotal}
                </span>
                {pricing.soapSavings > 0 && (
                  <span className="font-mono text-sm tabular-nums text-[#292925]/45 line-through">
                    £{pricing.soapIndividualTotal + pricing.dishSubtotal}
                  </span>
                )}
              </div>

              {hasSelection && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#292925]/70">
                  {pricing.soapCount > 0 && (
                    <span>
                      Soap subtotal:{' '}
                      <strong className="font-mono font-medium text-[#292925]">
                        £{pricing.soapSubtotal}
                      </strong>
                    </span>
                  )}
                  {pricing.soapSavings > 0 && (
                    <span className="text-[#484F3D] font-medium">
                      Bundle savings: −£{pricing.soapSavings}
                    </span>
                  )}
                  {pricing.dishCount > 0 && (
                    <span>
                      Ceramic {pricing.dishCount === 1 ? 'dish' : 'dishes'}:{' '}
                      <strong className="font-mono font-medium text-[#292925]">
                        £{pricing.dishSubtotal}
                      </strong>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {hasSelection && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSoftClick();
                  setSelectedSlotIndex(null);
                  setPendingPlaceSoapId(null);
                  onClearTray();
                }}
                className="text-xs underline underline-offset-4 text-[#292925]/65 hover:text-[#292925]"
              >
                Clear tray
              </button>
            )}

            <motion.button
              type="button"
              disabled={!hasSelection}
              onClick={(e) => {
                soundEngine.playBubblePop(2);
                onAddTraySetToBag(e);
              }}
              whileHover={hasSelection ? { scale: 1.02 } : undefined}
              whileTap={hasSelection ? { scale: 0.97 } : undefined}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#292925] text-[#F7F5F0] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#484F3D] disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add set to bag</span>
            </motion.button>
          </div>
        </div>
      </div>

      {/* Floating Cursor-Following Unwrapped Soap Preview During Drag */}
      {dragState && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
          style={{ left: dragState.x, top: dragState.y }}
        >
          <img
            src={getUnwrappedSoapImage(dragState.soapId)}
            alt=""
            className="w-28 h-auto object-contain scale-108 drop-shadow-[0_20px_26px_rgba(41,41,37,0.34)]"
          />
          <span className="mt-1 px-3 py-0.5 rounded-full bg-[#292925] text-[#F7F5F0] text-[10px] font-medium shadow-sm">
            {hoverSlotIndex !== null
              ? dragState.fromSlotIndex !== null && traySlots[hoverSlotIndex]
                ? 'Release to swap'
                : 'Release onto dish'
              : dragState.fromSlotIndex !== null
                ? 'Drop away to remove'
                : SOAP_PRODUCTS.find((p) => p.id === dragState.soapId)?.name}
          </span>
        </div>
      )}
    </section>
  );
};
