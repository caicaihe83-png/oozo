import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  CERAMIC_DISHES,
  CeramicDishId,
  SOAP_PRODUCTS,
  SoapId,
} from '../data/products';
import { ExtractedAssetMap } from '../utils/soapImageExtractor';
import { ExtractedTrayMap } from '../utils/trayExtractor';
import { OozoWordmark } from './OozoWordmark';
import { soundEngine } from '../utils/sound';

export interface CartItem {
  key: string;
  title: string;
  subtitle: string;
  unitPrice: number;
  quantity: number;
  soapId?: SoapId;
  dishId?: CeramicDishId;
  isTrayBundle?: boolean;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  extractedAssets: ExtractedAssetMap | null;
  trayAssets: ExtractedTrayMap | null;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

const BAG_DISH_SUBTITLES: Record<CeramicDishId, string> = {
  ripple: 'Round textured stoneware',
  pebble: 'Organic ivory stoneware',
  dune: 'Rounded rectangular stoneware',
};

function getBagItemSubtitle(item: CartItem): string {
  if (item.dishId && BAG_DISH_SUBTITLES[item.dishId]) {
    return BAG_DISH_SUBTITLES[item.dishId];
  }
  return item.subtitle;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  extractedAssets,
  trayAssets,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}) => {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [postcode, setPostcode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cod'>('card');
  const [orderRef, setOrderRef] = useState('');
  const [confirmedSummary, setConfirmedSummary] = useState<{
    total: number;
    count: number;
    recipient: string;
  } | null>(null);

  if (!open) return null;

  const subtotal = items.reduce((s, item) => s + item.unitPrice * item.quantity, 0);
  const totalCount = items.reduce((s, item) => s + item.quantity, 0);
  const freeShippingThreshold = 35;
  const shippingCost = subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : 4.5;
  const grandTotal = subtotal + shippingCost;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !address.trim() || !postcode.trim()) return;
    soundEngine.playTrayDrop();
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    setOrderRef(`OOZO-${randomCode}`);
    setConfirmedSummary({
      total: grandTotal,
      count: totalCount,
      recipient: fullName.trim(),
    });
    onClearCart();
    setStep('confirmed');
  };

  const resetAndClose = () => {
    setStep('bag');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <div
        className="fixed inset-0 bg-[#292925]/45 backdrop-blur-[2px]"
        onClick={resetAndClose}
      />

      <aside className="relative z-10 w-full max-w-full sm:max-w-md min-w-0 bg-[#F7F5F0] text-[#292925] h-full flex flex-col border-l border-[#292925]/15 shadow-2xl">
        {/* Drawer Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-4 sm:py-5 bg-[#F1EEE7] border-b border-[#292925]/12">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('bag')}
                className="p-1.5 -ml-1.5 rounded-full hover:bg-[#292925]/8 text-[#292925]"
                aria-label="Back to bag"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-medium">
              {step === 'bag'
                ? `Shopping Bag (${totalCount})`
                : step === 'checkout'
                  ? 'Delivery & Checkout'
                  : 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="p-2 rounded-full bg-[#F7F5F0] border border-[#292925]/20 hover:border-[#292925] transition-colors"
            aria-label="Close bag"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step 1: Bag Contents */}
        {step === 'bag' && (
          <>
            <div className="shrink-0 px-4 sm:px-6 py-3 sm:py-3.5 bg-[#EAE8E2]/80 border-b border-[#292925]/10">
              <p className="text-xs font-medium text-[#292925]/85">
                {subtotal >= freeShippingThreshold
                  ? 'Complimentary Royal Mail Tracked UK delivery unlocked.'
                  : `Add £${remainingForFreeShipping.toFixed(0)} more for free UK delivery.`}
              </p>
              <div className="w-full h-1.5 bg-[#F7F5F0] rounded-full mt-2 overflow-hidden border border-[#292925]/10">
                <div
                  className="h-full bg-[#484F3D] transition-all duration-300"
                  style={{
                    width: `${Math.min(100, (subtotal / freeShippingThreshold) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 sm:px-6 py-4 sm:py-5 space-y-3.5">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-20 h-20 rounded-full bg-[#F1EEE7] border border-[#292925]/15 flex items-center justify-center mb-5">
                    <OozoWordmark variant="badge" interactive={false} />
                  </div>
                  <p className="font-[family-name:var(--font-display)] text-3xl font-medium text-[#292925]">
                    Your bag is squeaky clean.
                  </p>
                  <p className="text-sm text-[#292925]/65 mt-2 max-w-xs">
                    Pick a bar from the collection or drag one straight into the bag.
                  </p>
                  <a
                    href="#collection"
                    onClick={resetAndClose}
                    className="mt-6 px-6 py-3 rounded-full bg-[#292925] text-[#F7F5F0] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#484F3D] transition-colors"
                  >
                    Find your soap
                  </a>
                </div>
              ) : (
                items.map((item) => {
                  const dish = item.dishId
                    ? CERAMIC_DISHES.find((d) => d.id === item.dishId)
                    : undefined;
                  const prod = item.soapId
                    ? SOAP_PRODUCTS.find((p) => p.id === item.soapId)
                    : undefined;

                  const imgSrc = dish
                    ? trayAssets?.[dish.id]?.cutoutUrl || dish.image
                    : (prod && extractedAssets?.[prod.id]?.frontCard) ||
                      prod?.frontImage ||
                      SOAP_PRODUCTS[0].frontImage;
                  const bgTint = dish ? '#EAE8E2' : prod?.palette.sectionBgHex || '#F1EEE7';

                  const displaySubtitle = getBagItemSubtitle(item);

                  return (
                    <div
                      key={item.key}
                      className="flex items-start gap-3 sm:gap-4 w-full min-w-0 p-3 sm:p-3.5 rounded-2xl bg-[#F1EEE7]/65 border border-[#292925]/12"
                    >
                      <div
                        className="w-14 h-14 min-[390px]:w-16 min-[390px]:h-16 sm:w-20 sm:h-20 rounded-xl shrink-0 border border-[#292925]/10 p-1.5"
                        style={{ backgroundColor: bgTint }}
                      >
                        <img
                          src={imgSrc}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2.5 sm:gap-x-3 min-w-0">
                          <div className="min-w-0">
                            <h3 className="font-[family-name:var(--font-serif)] text-base sm:text-lg font-medium text-[#292925] leading-tight break-words">
                              {item.title}
                            </h3>
                            <p className="text-xs text-[#292925]/65 mt-0.5 leading-snug break-words">
                              {displaySubtitle}
                            </p>
                          </div>
                          <span className="font-mono text-sm font-medium tabular-nums text-[#292925] whitespace-nowrap shrink-0 text-right pt-0.5">
                            £{(item.unitPrice * item.quantity).toFixed(2)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-3 min-w-0">
                          <div className="inline-flex items-center shrink-0 border border-[#292925]/20 rounded-full bg-[#F7F5F0]">
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playSoftClick();
                                onUpdateQty(item.key, -1);
                              }}
                              className="p-1.5 text-[#292925] hover:bg-[#EAE8E2] rounded-l-full"
                              aria-label={`Decrease quantity of ${item.title}`}
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 font-mono text-xs font-medium tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playSoftClick();
                                onUpdateQty(item.key, 1);
                              }}
                              className="p-1.5 text-[#292925] hover:bg-[#EAE8E2] rounded-r-full"
                              aria-label={`Increase quantity of ${item.title}`}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playSoftClick();
                              onRemoveItem(item.key);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs text-[#292925]/65 hover:text-[#292925] hover:bg-[#292925]/8 transition-colors whitespace-nowrap shrink-0"
                            aria-label={`Remove ${item.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {items.length > 0 && (
              <div className="shrink-0 px-4 sm:px-6 py-4 sm:py-5 border-t border-[#292925]/12 bg-[#F7F5F0] space-y-2.5 sm:space-y-3">
                <div className="flex justify-between text-sm text-[#292925]/70">
                  <span>Subtotal</span>
                  <span className="font-mono font-medium tabular-nums text-[#292925]">
                    £{subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm text-[#292925]/70">
                  <span>UK Delivery</span>
                  <span className="font-mono font-medium tabular-nums text-[#292925]">
                    {shippingCost === 0 ? 'Free' : `£${shippingCost.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between text-lg font-medium pt-2.5 border-t border-[#292925]/12">
                  <span className="font-[family-name:var(--font-serif)] text-xl">Total</span>
                  <span className="font-mono tabular-nums text-[#292925]">
                    £{grandTotal.toFixed(2)}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 pt-1">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      soundEngine.playSoftClick();
                      setStep('checkout');
                    }}
                    className="w-full py-3.5 rounded-full bg-[#292925] text-[#F7F5F0] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#484F3D] transition-colors"
                  >
                    Checkout · £{grandTotal.toFixed(2)}
                  </motion.button>
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="w-full py-2 text-xs text-[#292925]/70 hover:text-[#292925] underline underline-offset-4"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Step 2: Checkout Form (Preserved functional checkout & payment options) */}
        {step === 'checkout' && (
          <form onSubmit={handlePlaceOrder} className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 sm:px-6 py-5 space-y-4">
              <div>
                <label
                  htmlFor="oozo-name"
                  className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#292925]/75 mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="oozo-name"
                  required
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Clara Bennett"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#292925]/25 bg-white text-sm focus:outline-none focus:border-[#484F3D]"
                />
              </div>

              <div>
                <label
                  htmlFor="oozo-email"
                  className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#292925]/75 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="oozo-email"
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="clara@example.co.uk"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#292925]/25 bg-white text-sm focus:outline-none focus:border-[#484F3D]"
                />
              </div>

              <div>
                <label
                  htmlFor="oozo-address"
                  className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#292925]/75 mb-1.5"
                >
                  Street Address
                </label>
                <input
                  id="oozo-address"
                  required
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="14 Kendrick Street, Stroud"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#292925]/25 bg-white text-sm focus:outline-none focus:border-[#484F3D]"
                />
              </div>

              <div>
                <label
                  htmlFor="oozo-postcode"
                  className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#292925]/75 mb-1.5"
                >
                  UK Postcode
                </label>
                <input
                  id="oozo-postcode"
                  required
                  type="text"
                  value={postcode}
                  onChange={(e) => setPostcode(e.target.value)}
                  placeholder="GL5 1AA"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#292925]/25 bg-white text-sm uppercase focus:outline-none focus:border-[#484F3D]"
                />
              </div>

              <div className="pt-2">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#292925]/75 mb-2">
                  Payment Method
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`px-3 py-3 rounded-xl border text-xs font-medium transition-colors ${
                      paymentMethod === 'card'
                        ? 'border-[#292925] bg-[#292925] text-[#F7F5F0]'
                        : 'border-[#292925]/20 bg-white text-[#292925]'
                    }`}
                  >
                    Card / Express Pay
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`px-3 py-3 rounded-xl border text-xs font-medium transition-colors ${
                      paymentMethod === 'cod'
                        ? 'border-[#292925] bg-[#292925] text-[#F7F5F0]'
                        : 'border-[#292925]/20 bg-white text-[#292925]'
                    }`}
                  >
                    Pay on Delivery
                  </button>
                </div>
              </div>
            </div>

            <div className="shrink-0 px-4 sm:px-6 py-4 sm:py-5 border-t border-[#292925]/12 bg-[#F7F5F0] space-y-3">
              <div className="flex justify-between text-base font-medium">
                <span>Order Total ({totalCount} items)</span>
                <span className="font-mono tabular-nums text-[#292925]">
                  £{grandTotal.toFixed(2)}
                </span>
              </div>
              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#292925] text-[#F7F5F0] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#484F3D] transition-colors"
              >
                Confirm Order · £{grandTotal.toFixed(2)}
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Confirmation Receipt */}
        {step === 'confirmed' && confirmedSummary && (
          <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
            <CheckCircle2 className="w-12 h-12 text-[#484F3D] mb-4" />
            <p className="font-mono text-xs tracking-wider text-[#292925]/60 mb-1">
              Order #{orderRef} Confirmed — Preparing Shipment
            </p>
            <h3 className="font-[family-name:var(--font-display)] text-3xl font-medium text-[#292925]">
              Thank you, {confirmedSummary.recipient}.
            </h3>
            <p className="text-sm text-[#292925]/75 leading-relaxed mt-3">
              Your {confirmedSummary.count} handcrafted oozo{' '}
              {confirmedSummary.count === 1 ? 'item is' : 'items are'} being wrapped in cotton
              belly-bands at our Stroud apothecary.
            </p>
            <div className="w-full mt-6 p-4 rounded-xl bg-[#F1EEE7] border border-[#292925]/12 text-sm font-medium flex justify-between">
              <span>Total Paid</span>
              <span className="font-mono tabular-nums">
                £{confirmedSummary.total.toFixed(2)}
              </span>
            </div>
            <button
              type="button"
              onClick={resetAndClose}
              className="mt-6 w-full py-3.5 rounded-full bg-[#292925] text-[#F7F5F0] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#484F3D] transition-colors"
            >
              Continue Exploring
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
