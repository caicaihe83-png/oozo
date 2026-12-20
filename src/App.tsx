// oozo handmade botanical soap storefront
import React, { useEffect, useRef, useState } from 'react';
import { BathTraySection } from './components/BathTraySection';
import { BubbleCanvas, BubbleCanvasHandle } from './components/BubbleCanvas';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { CollectionSection } from './components/CollectionSection';
import { CraftAndFooter } from './components/CraftAndFooter';
import { HeroPlayground } from './components/HeroPlayground';
import { Navbar } from './components/Navbar';
import { ProductDetailDrawer } from './components/ProductDetailDrawer';
import { SoapStudio3D } from './components/SoapStudio3D';
import { VideoSection } from './components/VideoSection';
import {
  SOAP_PRODUCTS,
  SOAP_VARIANTS,
  SoapId,
  SoapProduct,
  SoapVariantId,
} from './data/products';
import {
  ExtractedAssetMap,
  extractUploadedSoapAssets,
} from './utils/soapImageExtractor';
import {
  ExtractedTrayMap,
  extractThreeStonewareTrays,
  TRAY_DEFINITIONS,
} from './utils/trayExtractor';
import { soundEngine } from './utils/sound';

const CART_STORAGE_KEY = 'oozo_bag_v1';
const TRAY_STORAGE_KEY = 'oozo_tray_v1';
const DISH_STORAGE_KEY = 'oozo_dishes_v1';

export default function App() {
  const [activeStudioId, setActiveStudioId] = useState<SoapId>('lavender-swirl');
  const [studioVariant, setStudioVariant] = useState<SoapVariantId>('wrapped');
  const [studioQuantity, setStudioQuantity] = useState(1);
  const [trayVariant, setTrayVariant] = useState<SoapVariantId>('wrapped');
  const [detailProductId, setDetailProductId] = useState<SoapId | null>(null);
  const [extractedAssets, setExtractedAssets] = useState<ExtractedAssetMap | null>(null);
  const [trayAssets, setTrayAssets] = useState<ExtractedTrayMap | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [soundMuted, setSoundMuted] = useState(false);
  const [bubblesOn, setBubblesOn] = useState(true);
  const [poppedCount, setPoppedCount] = useState(0);

  // Context-aware visibility for mobile sticky Studio 3D Add to Bag bar (hidden by default)
  const studioSectionRef = useRef<HTMLElement | null>(null);
  const studioAddToBagRef = useRef<HTMLButtonElement | null>(null);
  const [isStudioInView, setIsStudioInView] = useState(false);
  const [isStudioCtaVisible, setIsStudioCtaVisible] = useState(true);
  const [isStudioCtaBelowViewport, setIsStudioCtaBelowViewport] = useState(false);

  // Global drag-to-bag state
  const bagTargetRef = useRef<HTMLButtonElement | null>(null);
  const bubbleCanvasRef = useRef<BubbleCanvasHandle | null>(null);
  const [isDraggingSoap, setIsDraggingSoap] = useState(false);
  const [isOverBag, setIsOverBag] = useState(false);
  const [bagBounceKey, setBagBounceKey] = useState(0);
  const [floatingDrag, setFloatingDrag] = useState<{
    product: SoapProduct;
    x: number;
    y: number;
  } | null>(null);

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item): item is CartItem =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.key === 'string' &&
          typeof item.quantity === 'number' &&
          typeof item.unitPrice === 'number',
      );
    } catch {
      return [];
    }
  });

  const [traySlots, setTraySlots] = useState<(SoapId | null)[]>(() => {
    const empty: (SoapId | null)[] = [null, null, null];
    try {
      const saved = localStorage.getItem(TRAY_STORAGE_KEY);
      if (!saved) return empty;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return empty;
      const validIds = new Set<string>(SOAP_PRODUCTS.map((p) => p.id));
      for (let i = 0; i < 3; i++) {
        const entry = parsed[i];
        if (typeof entry === 'string' && validIds.has(entry)) {
          empty[i] = entry as SoapId;
        } else if (
          entry &&
          typeof entry === 'object' &&
          typeof entry.soapId === 'string' &&
          validIds.has(entry.soapId)
        ) {
          empty[i] = entry.soapId as SoapId;
        }
      }
      return empty;
    } catch {
      return empty;
    }
  });

  const [dishSelected, setDishSelected] = useState<boolean[]>(() => {
    try {
      const saved = localStorage.getItem(DISH_STORAGE_KEY);
      if (!saved) return [false, false, false];
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length === 3) {
        return parsed.map((v) => Boolean(v));
      }
      return [false, false, false];
    } catch {
      return [false, false, false];
    }
  });
  const [highlightDishes, setHighlightDishes] = useState(false);
  const highlightTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(TRAY_STORAGE_KEY, JSON.stringify(traySlots));
    } catch {
      // ignore storage quota errors
    }
  }, [traySlots]);

  useEffect(() => {
    try {
      localStorage.setItem(DISH_STORAGE_KEY, JSON.stringify(dishSelected));
    } catch {
      // ignore storage quota errors
    }
  }, [dishSelected]);

  useEffect(() => {
    let active = true;
    extractUploadedSoapAssets().then((assets) => {
      if (active && assets) {
        setExtractedAssets(assets);
      }
    });
    extractThreeStonewareTrays().then((trays) => {
      if (active && trays) {
        setTrayAssets(trays);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const sectionEl = studioSectionRef.current;
    const ctaEl = studioAddToBagRef.current;
    if (!sectionEl || !ctaEl) return;

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsStudioInView(entry.isIntersecting);

        // Keep button position state fresh when crossing section boundaries
        const rect = ctaEl.getBoundingClientRect();
        const vh = window.innerHeight || document.documentElement.clientHeight;
        setIsStudioCtaVisible(rect.top < vh - 12 && rect.bottom > 64);
        setIsStudioCtaBelowViewport(rect.top >= vh - 12);
      },
      {
        rootMargin: '-64px 0px -30% 0px',
        threshold: 0,
      },
    );

    const ctaObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsStudioCtaVisible(entry.isIntersecting);
        if (!entry.isIntersecting) {
          const vh = window.innerHeight || document.documentElement.clientHeight;
          setIsStudioCtaBelowViewport(entry.boundingClientRect.top >= vh - 24);
        }
      },
      {
        rootMargin: '-64px 0px -12px 0px',
        threshold: 0,
      },
    );

    sectionObserver.observe(sectionEl);
    ctaObserver.observe(ctaEl);

    return () => {
      sectionObserver.disconnect();
      ctaObserver.disconnect();
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const triggerBagCelebration = (x?: number, y?: number) => {
    setBagBounceKey((k) => k + 1);
    const bagRect = bagTargetRef.current?.getBoundingClientRect();
    const bx = x ?? (bagRect ? bagRect.left + bagRect.width / 2 : window.innerWidth - 60);
    const by = y ?? (bagRect ? bagRect.top + bagRect.height / 2 : 40);
    bubbleCanvasRef.current?.spawnBurst(bx, by, 14);
  };

  const addSingleToBag = (
    product: SoapProduct,
    variantId: SoapVariantId = 'wrapped',
    clickEvent?: React.MouseEvent,
    quantity = 1,
  ) => {
    const qty = Math.max(1, quantity);
    const variant = SOAP_VARIANTS.find((v) => v.id === variantId) ?? SOAP_VARIANTS[0];
    const key = `${product.id}:${variant.id}`;
    const unitPrice = product.price + variant.priceDelta;

    setCartItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + qty } : item,
        );
      }
      return [
        ...prev,
        {
          key,
          title: product.name,
          subtitle: `${variant.label} · ${product.weightGrams}g`,
          unitPrice,
          quantity: qty,
          soapId: product.id,
        },
      ];
    });

    triggerBagCelebration(clickEvent?.clientX, clickEvent?.clientY);
    showToast(
      qty > 1
        ? `Added ${qty} × ${product.name} to your bag`
        : `Added ${product.name} to your bag`,
    );
  };

  const checkOverBag = (x: number, y: number): boolean => {
    const bagEl = bagTargetRef.current;
    if (!bagEl) return false;
    const r = bagEl.getBoundingClientRect();
    const margin = 36;
    return (
      x >= r.left - margin &&
      x <= r.right + margin &&
      y >= r.top - margin &&
      y <= r.bottom + margin
    );
  };

  const handleDragPositionChange = (dragging: boolean, x: number, y: number) => {
    setIsDraggingSoap(dragging);
    setIsOverBag(dragging && checkOverBag(x, y));
  };

  const handleDropToBag = (product: SoapProduct, point: { x: number; y: number }): boolean => {
    if (checkOverBag(point.x, point.y)) {
      soundEngine.playTrayDrop();
      addSingleToBag(product, 'wrapped');
      triggerBagCelebration(point.x, point.y);
      return true;
    }
    return false;
  };

  // Pointer drag from Collection cards straight into Navbar Shopping Bag
  const handleStartGlobalDrag = (product: SoapProduct, e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const startX = e.clientX;
    const startY = e.clientY;
    let active = false;

    const onMove = (ev: PointerEvent) => {
      if (!active && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) {
        active = true;
        setIsDraggingSoap(true);
      }
      if (active) {
        setFloatingDrag({ product, x: ev.clientX, y: ev.clientY });
        setIsOverBag(checkOverBag(ev.clientX, ev.clientY));
      }
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (active) {
        handleDropToBag(product, { x: ev.clientX, y: ev.clientY });
      }
      setFloatingDrag(null);
      setIsDraggingSoap(false);
      setIsOverBag(false);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handlePlaceInSlot = (slotIndex: number, soapId: SoapId) => {
    if (slotIndex < 0 || slotIndex > 2) return;
    setTraySlots((prev) => prev.map((item, i) => (i === slotIndex ? soapId : item)));
    const prod = SOAP_PRODUCTS.find((p) => p.id === soapId);
    if (prod) {
      showToast(`Placed ${prod.name} on dish`);
    }
  };

  const handleSwapSlots = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || fromIndex > 2 || toIndex < 0 || toIndex > 2) {
      return;
    }
    setTraySlots((prev) => {
      const next = [...prev];
      const temp = next[fromIndex];
      next[fromIndex] = next[toIndex];
      next[toIndex] = temp;
      return next;
    });
  };

  const handleRemoveSlot = (slotIndex: number) => {
    setTraySlots((prev) => prev.map((item, i) => (i === slotIndex ? null : item)));
  };

  const handleQuickPlaceTray = (soapId: SoapId) => {
    const emptyIdx = traySlots.findIndex((s) => s === null);
    const targetIdx = emptyIdx !== -1 ? emptyIdx : 1;
    handlePlaceInSlot(targetIdx, soapId);
    document.getElementById('bath-tray')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handlePairWithDish = (soapId: SoapId, variantId: SoapVariantId) => {
    setTrayVariant(variantId);
    const alreadyOnDish = traySlots.includes(soapId);
    if (!alreadyOnDish) {
      const emptyIdx = traySlots.findIndex((s) => s === null);
      const targetIdx = emptyIdx !== -1 ? emptyIdx : 1;
      setTraySlots((prev) => prev.map((item, i) => (i === targetIdx ? soapId : item)));
    }
    setHighlightDishes(true);
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightDishes(false);
    }, 4000);
    document.getElementById('bath-tray')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleToggleDish = (slotIndex: number) => {
    if (slotIndex < 0 || slotIndex > 2) return;
    setDishSelected((prev) => prev.map((v, i) => (i === slotIndex ? !v : v)));
  };

  const handleApplyPreset = (slots: (SoapId | null)[]) => {
    setTraySlots([slots[0] ?? null, slots[1] ?? null, slots[2] ?? null]);
    showToast('Loaded curated bath tray trio');
  };

  const handleClearTray = () => {
    setTraySlots([null, null, null]);
    setDishSelected([false, false, false]);
  };

  const handleSpawnBubbles = (x: number, y: number, count = 3) => {
    bubbleCanvasRef.current?.spawnBurst(x, y, count);
  };

  const handleAddTraySetToBag = (clickEvent?: React.MouseEvent) => {
    const chosenSoaps = traySlots.filter((id): id is SoapId => id !== null);
    const chosenDishes = TRAY_DEFINITIONS.filter((_, idx) => dishSelected[idx]).map(
      (def) => def.dish,
    );

    if (chosenSoaps.length === 0 && chosenDishes.length === 0) return;

    const variant = SOAP_VARIANTS.find((v) => v.id === trayVariant) ?? SOAP_VARIANTS[0];

    setCartItems((prev) => {
      let next = [...prev];

      const upsertItem = (entry: CartItem) => {
        const existingIdx = next.findIndex((item) => item.key === entry.key);
        if (existingIdx !== -1) {
          next[existingIdx] = {
            ...next[existingIdx],
            quantity: next[existingIdx].quantity + entry.quantity,
          };
        } else {
          next.push(entry);
        }
      };

      if (chosenSoaps.length === 3) {
        const sortedIds = [...chosenSoaps].sort();
        const names = chosenSoaps
          .map((id) => SOAP_PRODUCTS.find((p) => p.id === id)?.name ?? id)
          .join(' + ');
        const bundleUnitPrice = 38 + 3 * variant.priceDelta;
        upsertItem({
          key: `tray:${variant.id}:${sortedIds.join(',')}`,
          title: 'Custom 3-Bar Bath Tray',
          subtitle: `${variant.label} · ${names}`,
          unitPrice: bundleUnitPrice,
          quantity: 1,
          soapId: chosenSoaps[0],
          isTrayBundle: true,
        });
      } else {
        chosenSoaps.forEach((soapId) => {
          const prod = SOAP_PRODUCTS.find((p) => p.id === soapId);
          if (!prod) return;
          upsertItem({
            key: `${prod.id}:${variant.id}`,
            title: prod.name,
            subtitle: `${variant.label} · ${prod.weightGrams}g`,
            unitPrice: prod.price + variant.priceDelta,
            quantity: 1,
            soapId: prod.id,
          });
        });
      }

      chosenDishes.forEach((dish) => {
        upsertItem({
          key: `dish:${dish.id}`,
          title: `${dish.name} Ceramic Dish`,
          subtitle: `Stoneware Soap Dish · ${dish.subtitle}`,
          unitPrice: dish.price,
          quantity: 1,
          dishId: dish.id,
        });
      });

      return next;
    });

    triggerBagCelebration(clickEvent?.clientX, clickEvent?.clientY);
    if (chosenSoaps.length > 0 && chosenDishes.length > 0) {
      showToast('Added your soap & ceramic dish set to bag');
    } else if (chosenDishes.length > 0) {
      showToast(
        chosenDishes.length === 1
          ? `Added ${chosenDishes[0].name} ceramic dish to bag`
          : `Added ${chosenDishes.length} ceramic dishes to bag`,
      );
    } else {
      showToast(
        chosenSoaps.length === 3
          ? 'Added 3-Bar Bath Tray to bag'
          : 'Added bath tray selection to bag',
      );
    }

    setCartOpen(true);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveItem = (key: string) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleInspect3D = (soapId: SoapId) => {
    setActiveStudioId(soapId);
    document.getElementById('studio-3d')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const bagCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const activeStudioProduct =
    SOAP_PRODUCTS.find((p) => p.id === activeStudioId) ?? SOAP_PRODUCTS[0];
  const activeStudioVariant =
    SOAP_VARIANTS.find((v) => v.id === studioVariant) ?? SOAP_VARIANTS[0];
  const activeStudioUnitPrice = activeStudioProduct.price + activeStudioVariant.priceDelta;
  const activeStudioLineTotal = activeStudioUnitPrice * studioQuantity;
  const showMobileStickyBar =
    isStudioInView &&
    !isStudioCtaVisible &&
    isStudioCtaBelowViewport &&
    !cartOpen &&
    !mobileMenuOpen &&
    detailProductId === null;

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#292925] relative">
      {/* Interactive Floating Translucent Soap Bubbles */}
      <BubbleCanvas ref={bubbleCanvasRef} enabled={bubblesOn} onPopCount={setPoppedCount} />

      {/* Compact Sticky Apothecary Navigation */}
      <Navbar
        bagCount={bagCount}
        isDraggingSoap={isDraggingSoap}
        isOverBag={isOverBag}
        bagBounceKey={bagBounceKey}
        onOpenBag={() => setCartOpen(true)}
        bagTargetRef={bagTargetRef}
        onMobileMenuChange={setMobileMenuOpen}
      />

      <main>
        {/* 1. Interactive Full-Screen Hero Playground */}
        <HeroPlayground
          extractedAssets={extractedAssets}
          onOpenDetail={(id) => setDetailProductId(id)}
          onDropToBag={handleDropToBag}
          onDragPositionChange={handleDragPositionChange}
          soundMuted={soundMuted}
          onToggleSound={() => {
            const next = !soundMuted;
            setSoundMuted(next);
            soundEngine.setMuted(next);
            if (!next) soundEngine.playSoftClick();
          }}
          bubblesOn={bubblesOn}
          onToggleBubbles={() => setBubblesOn((b) => !b)}
          poppedCount={poppedCount}
        />

        {/* 2. Interactive 3D Soap Studio ("Give it a spin.") */}
        <SoapStudio3D
          activeProductId={activeStudioId}
          onSelectProduct={setActiveStudioId}
          selectedVariant={studioVariant}
          onSelectVariant={setStudioVariant}
          quantity={studioQuantity}
          onChangeQuantity={setStudioQuantity}
          onAddToBag={(prod, varId, qty, e) => addSingleToBag(prod, varId, e, qty)}
          onPairWithDish={handlePairWithDish}
          extractedAssets={extractedAssets}
          sectionRef={studioSectionRef}
          addToBagButtonRef={studioAddToBagRef}
        />

        {/* 3. Editorial Product Exhibition ("Meet the bars.") */}
        <CollectionSection
          extractedAssets={extractedAssets}
          onAddToBag={(prod, e) => addSingleToBag(prod, 'wrapped', e)}
          onInspect3D={handleInspect3D}
          onOpenDetail={(id) => setDetailProductId(id)}
          onQuickPlaceTray={handleQuickPlaceTray}
          onStartGlobalDrag={handleStartGlobalDrag}
        />

        {/* 4. Interactive Three-Dish Stoneware Bath Tray ("Build your bath tray.") */}
        <BathTraySection
          extractedAssets={extractedAssets}
          trayAssets={trayAssets}
          traySlots={traySlots}
          trayVariant={trayVariant}
          dishSelected={dishSelected}
          highlightDishes={highlightDishes}
          onChangeVariant={setTrayVariant}
          onPlaceInSlot={handlePlaceInSlot}
          onSwapSlots={handleSwapSlots}
          onRemoveSlot={handleRemoveSlot}
          onToggleDish={handleToggleDish}
          onApplyPreset={handleApplyPreset}
          onClearTray={handleClearTray}
          onAddTraySetToBag={handleAddTraySetToBag}
          onSpawnBubbles={handleSpawnBubbles}
        />

        {/* 5. Promotional Studio Video ("Things get bubbly.") */}
        <VideoSection videoSrc="assets/aistudio/oozo-campaign_b925784b.mp4" />

        {/* 6. Our Craft ("Small batches. Big bubbles.") & Charcoal Footer */}
        <CraftAndFooter
          extractedAssets={extractedAssets}
          onOpenBag={() => setCartOpen(true)}
        />
      </main>

      {/* Context-Aware Mobile Studio 3D Sticky Quick-Add Bar */}
      <div
        className={`md:hidden fixed left-4 right-4 z-30 transition-all duration-250 ease-out motion-reduce:transition-none ${
          showMobileStickyBar
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
        style={{ bottom: 'max(12px, env(safe-area-inset-bottom, 0px))' }}
        aria-hidden={!showMobileStickyBar}
      >
        <div
          className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-[16px] shadow-[0_10px_28px_rgba(41,41,37,0.12)]"
          style={{
            backgroundColor: 'rgba(247, 245, 240, 0.94)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: '1px solid rgba(41, 41, 37, 0.12)',
          }}
        >
          <div className="min-w-0 flex-1">
            <p className="font-[family-name:var(--font-serif)] text-[16px] font-medium leading-tight text-[#292925] truncate">
              {activeStudioProduct.name}
            </p>
            <p className="text-[11px] leading-tight text-[#292925]/65 mt-0.5 tabular-nums truncate">
              {activeStudioVariant.label}
              {studioQuantity > 1 ? ` · Qty ${studioQuantity}` : ''} · £{activeStudioLineTotal}
            </p>
          </div>
          <button
            type="button"
            tabIndex={showMobileStickyBar ? 0 : -1}
            disabled={!showMobileStickyBar}
            onClick={(e) => {
              soundEngine.playBubblePop(1);
              addSingleToBag(activeStudioProduct, studioVariant, e, studioQuantity);
            }}
            className="min-h-[40px] px-4 py-2 rounded-full bg-[#292925] text-[#F7F5F0] text-[11px] font-medium uppercase tracking-[0.12em] hover:bg-[#484F3D] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 disabled:pointer-events-none"
          >
            Add to Bag
          </button>
        </div>
      </div>

      {/* Product Detail Drawer */}
      <ProductDetailDrawer
        productId={detailProductId}
        onClose={() => setDetailProductId(null)}
        extractedAssets={extractedAssets}
        onAddToBag={(prod, varId, e) => addSingleToBag(prod, varId, e)}
        onInspect3D={handleInspect3D}
      />

      {/* Shopping Bag & Checkout Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        extractedAssets={extractedAssets}
        trayAssets={trayAssets}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCartItems([])}
      />

      {/* Floating Product Preview while dragging to Shopping Bag */}
      {floatingDrag && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
          style={{ left: floatingDrag.x, top: floatingDrag.y }}
        >
          <img
            src={
              extractedAssets?.[floatingDrag.product.id]?.frontCutout ||
              floatingDrag.product.frontImage
            }
            alt=""
            className="w-28 h-28 object-contain drop-shadow-[0_14px_20px_rgba(41,41,37,0.28)] rotate-4"
          />
          <span className="mt-1 px-3 py-1 rounded-full bg-[#292925] text-[#F7F5F0] text-[11px] font-medium border border-[#F7F5F0]/20">
            {isOverBag ? 'Drop me in!' : floatingDrag.product.name}
          </span>
        </div>
      )}

      {/* Refined Toast Confirmation */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 md:bottom-6 right-5 z-50 bg-[#292925] text-[#F7F5F0] border border-[#F7F5F0]/15 px-4 py-2.5 rounded-full shadow-lg text-xs font-medium"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
