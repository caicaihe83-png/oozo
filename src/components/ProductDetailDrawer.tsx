import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Eye, ShoppingBag, X } from 'lucide-react';
import {
  SOAP_PRODUCTS,
  SOAP_VARIANTS,
  SoapId,
  SoapProduct,
  SoapVariantId,
} from '../data/products';
import { ExtractedAssetMap } from '../utils/soapImageExtractor';
import { soundEngine } from '../utils/sound';

interface ProductDetailDrawerProps {
  productId: SoapId | null;
  onClose: () => void;
  extractedAssets: ExtractedAssetMap | null;
  onAddToBag: (product: SoapProduct, variantId: SoapVariantId, e?: React.MouseEvent) => void;
  onInspect3D: (soapId: SoapId) => void;
}

export const ProductDetailDrawer: React.FC<ProductDetailDrawerProps> = ({
  productId,
  onClose,
  extractedAssets,
  onAddToBag,
  onInspect3D,
}) => {
  const [selectedVariant, setSelectedVariant] = useState<SoapVariantId>('wrapped');
  const [activeAngle, setActiveAngle] = useState<'front' | 'top'>('front');

  if (!productId) return null;

  const product = SOAP_PRODUCTS.find((p) => p.id === productId);
  if (!product) return null;

  const variant = SOAP_VARIANTS.find((v) => v.id === selectedVariant) ?? SOAP_VARIANTS[0];
  const finalPrice = product.price + variant.priceDelta;

  const imgSrc =
    activeAngle === 'front'
      ? extractedAssets?.[product.id]?.frontCard || product.frontImage
      : extractedAssets?.[product.id]?.topCard || product.detailImage;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`${product.name} product details`}
    >
      <div className="fixed inset-0 bg-[#292925]/45 backdrop-blur-[2px]" onClick={onClose} />

      <aside className="relative z-10 w-full max-w-lg bg-[#F7F5F0] text-[#292925] h-full flex flex-col border-l border-[#292925]/15 shadow-2xl overflow-y-auto">
        <div
          className="px-6 py-5 flex items-center justify-between border-b border-[#292925]/10"
          style={{ backgroundColor: product.palette.sectionBgHex }}
        >
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#292925]/65">
              {product.scentFamily} · {product.batchCode}
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-medium text-[#292925] mt-0.5">
              {product.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#F7F5F0] border border-[#292925]/20 hover:border-[#292925] transition-colors"
            aria-label="Close product details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {/* Dual-Angle Authentic Product Photography */}
          <div>
            <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-[#292925]/10 bg-[#F1EEE7] p-4">
              <img
                src={imgSrc}
                alt={`oozo ${product.name} ${activeAngle} view`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveAngle('front')}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium uppercase tracking-[0.12em] border transition-colors ${
                    activeAngle === 'front'
                      ? 'bg-[#292925] text-[#F7F5F0] border-[#292925]'
                      : 'bg-[#F7F5F0] text-[#292925] border-[#292925]/20 hover:border-[#292925]'
                  }`}
                >
                  Wrapped Front
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAngle('top')}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium uppercase tracking-[0.12em] border transition-colors ${
                    activeAngle === 'top'
                      ? 'bg-[#292925] text-[#F7F5F0] border-[#292925]'
                      : 'bg-[#F7F5F0] text-[#292925] border-[#292925]/20 hover:border-[#292925]'
                  }`}
                >
                  Botanical Top
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onInspect3D(product.id);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#484F3D] hover:underline underline-offset-4"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Open in Studio 3D</span>
              </button>
            </div>
          </div>

          <p className="text-sm text-[#292925]/80 leading-relaxed">{product.editorialNote}</p>

          {/* Preserved Packaging Options & Pricing Logic */}
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#292925]/60 mb-2.5">
              Packaging Options
            </p>
            <div className="space-y-2">
              {SOAP_VARIANTS.map((v) => {
                const active = selectedVariant === v.id;
                const vPrice = product.price + v.priceDelta;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playSoftClick();
                      setSelectedVariant(v.id);
                    }}
                    className={`w-full text-left px-4 py-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                      active
                        ? 'bg-[#F1EEE7] border-[#292925]'
                        : 'bg-[#F7F5F0] border-[#292925]/15 hover:border-[#292925]/50'
                    }`}
                  >
                    <div>
                      <span className="block text-sm font-medium text-[#292925]">{v.label}</span>
                      <span className="block text-xs text-[#292925]/65">{v.detail}</span>
                    </div>
                    <span className="font-mono text-sm font-medium tabular-nums text-[#292925]">
                      £{vPrice}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scent Notes & Batch Spec */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#292925]/10">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#292925]/55 mb-2">
                Scent Pyramid
              </p>
              <ul className="text-xs space-y-1.5 text-[#292925]/80">
                <li>
                  <span className="font-medium text-[#292925]">Top:</span> {product.aromaNotes.top}
                </li>
                <li>
                  <span className="font-medium text-[#292925]">Heart:</span> {product.aromaNotes.heart}
                </li>
                <li>
                  <span className="font-medium text-[#292925]">Base:</span> {product.aromaNotes.base}
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#292925]/55 mb-2">
                Batch & Weight
              </p>
              <ul className="text-xs space-y-1.5 text-[#292925]/80">
                <li>Weight: {product.weightGrams}g hand-cut loaf</li>
                <li>Batch: {product.batchCode} · 6-week cure</li>
                <li>{product.originNote}</li>
              </ul>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#292925]/55 mb-1.5">
              Botanical Ingredients
            </p>
            <p className="text-xs leading-relaxed text-[#292925]/75">
              {product.keyIngredients.join(' · ')}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#EAE8E2]/80 border border-[#292925]/10 text-xs text-[#292925]/80">
            <span className="font-medium text-[#292925]">UK Delivery:</span> Free Royal Mail Tracked
            48 on orders over £35 (£4.50 standard). Dispatched in plastic-free kraft mailers.
          </div>
        </div>

        {/* Sticky Drawer Buy Action */}
        <div className="sticky bottom-0 p-5 bg-[#F7F5F0] border-t border-[#292925]/10">
          <motion.button
            type="button"
            onClick={(e) => {
              soundEngine.playBubblePop(1);
              onAddToBag(product, selectedVariant, e);
              onClose();
            }}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.97 }}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-[#292925] text-[#F7F5F0] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#484F3D] transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Add {product.name} ({variant.label}) · £{finalPrice}</span>
          </motion.button>
        </div>
      </aside>
    </div>
  );
};
