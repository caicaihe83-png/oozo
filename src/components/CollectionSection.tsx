import React from 'react';
import { motion } from 'motion/react';
import { Eye, GripVertical, Plus, ShoppingBag, Sparkles } from 'lucide-react';
import { SOAP_PRODUCTS, SoapId, SoapProduct } from '../data/products';
import { ExtractedAssetMap } from '../utils/soapImageExtractor';
import { soundEngine } from '../utils/sound';

interface CollectionSectionProps {
  extractedAssets: ExtractedAssetMap | null;
  onAddToBag: (product: SoapProduct, e?: React.MouseEvent) => void;
  onInspect3D: (soapId: SoapId) => void;
  onOpenDetail: (soapId: SoapId) => void;
  onQuickPlaceTray: (soapId: SoapId) => void;
  onStartGlobalDrag: (product: SoapProduct, e: React.PointerEvent) => void;
}

export const CollectionSection: React.FC<CollectionSectionProps> = ({
  extractedAssets,
  onAddToBag,
  onInspect3D,
  onOpenDetail,
  onQuickPlaceTray,
  onStartGlobalDrag,
}) => {
  return (
    <section
      id="collection"
      className="bg-[#F7F5F0] text-[#292925] py-16 sm:py-24 border-t border-[#292925]/10"
    >
      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 mb-14 sm:mb-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#484F3D] mb-2">
              The Original Botanical Lineup
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-5xl sm:text-6xl font-medium tracking-tight text-[#292925] leading-[0.96]">
              Meet the bars.
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#292925]/70 max-w-md leading-relaxed">
            Hand-poured with French clays, cold-pressed oils, and whole botanicals. Grab any wrapped
            bar to drag it straight into your Shopping Bag.
          </p>
        </div>
      </div>

      {/* Three Spacious Contemporary Apothecary Exhibitions */}
      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 space-y-12 sm:space-y-16">
        {SOAP_PRODUCTS.map((product, index) => {
          const isReversed = index % 2 === 1;
          const frontImg = extractedAssets?.[product.id]?.frontCutout || product.frontImage;
          const topImg = extractedAssets?.[product.id]?.topCutout || product.detailImage;

          return (
            <article
              key={product.id}
              style={{ backgroundColor: product.palette.sectionBgHex }}
              className="relative rounded-3xl border border-[#292925]/10 overflow-hidden p-7 sm:p-12 lg:p-16"
            >
              {/* Subtle Monoline Botanical Watermark */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                <div
                  className="absolute -bottom-24 -right-20 w-80 h-80 rounded-full opacity-40"
                  style={{ backgroundColor: product.palette.sectionAccentHex }}
                />
              </div>

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                {/* Product Photography Column (Both Wrapped Front + Detail Botanical Face) */}
                <div
                  className={`lg:col-span-7 relative flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-0 ${
                    isReversed ? 'lg:order-2' : 'lg:order-1'
                  }`}
                >
                  {/* Wrapped Front Cutout (Draggable to Shopping Bag) */}
                  <motion.div
                    whileHover={{ scale: 1.03, rotate: isReversed ? 2 : -2 }}
                    onPointerDown={(e) => onStartGlobalDrag(product, e)}
                    data-no-bubble-pop
                    className={`relative z-20 w-60 sm:w-72 md:w-80 cursor-grab active:cursor-grabbing ${
                      isReversed ? 'sm:rotate-2' : 'sm:-rotate-2'
                    }`}
                    title="Drag directly to Shopping Bag"
                  >
                    <div
                      className="pointer-events-none absolute -bottom-3 left-1/2 -translate-x-1/2 w-[74%] h-5 rounded-full bg-[#292925]/15 blur-md"
                      aria-hidden="true"
                    />
                    <img
                      src={frontImg}
                      alt={`oozo ${product.name} wrapped handmade soap`}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="w-full h-auto object-contain drop-shadow-[0_18px_28px_rgba(41,41,37,0.14)] pointer-events-none"
                    />
                    <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7F5F0]/90 border border-[#292925]/15 text-[10px] font-medium uppercase tracking-[0.14em] text-[#292925]/75">
                      <GripVertical className="w-3 h-3" />
                      <span>Drag to Bag</span>
                    </div>
                  </motion.div>

                  {/* Unwrapped Botanical Top Face Cutout */}
                  <motion.div
                    whileHover={{ scale: 1.04, rotate: isReversed ? -4 : 4 }}
                    className={`relative z-10 w-52 sm:w-64 md:w-72 sm:-ml-10 sm:mt-16 ${
                      isReversed ? 'sm:-rotate-4' : 'sm:rotate-4'
                    }`}
                  >
                    <div
                      className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 w-[76%] h-4 rounded-full bg-[#292925]/12 blur-md"
                      aria-hidden="true"
                    />
                    <img
                      src={topImg}
                      alt={`oozo ${product.name} unwrapped botanical top`}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="w-full h-auto object-contain drop-shadow-[0_14px_22px_rgba(41,41,37,0.12)]"
                    />
                  </motion.div>
                </div>

                {/* Editorial Spec & Actions Column */}
                <div
                  className={`lg:col-span-5 flex flex-col items-start ${
                    isReversed ? 'lg:order-1' : 'lg:order-2'
                  }`}
                >
                  <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#292925]/60 mb-3">
                    <span>0{index + 1}</span>
                    <span aria-hidden="true">·</span>
                    <span>{product.scentFamily}</span>
                    <span aria-hidden="true">·</span>
                    <span>{product.weightGrams}g</span>
                  </div>

                  <div className="flex flex-wrap items-baseline gap-4">
                    <h3 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-medium tracking-tight text-[#292925]">
                      {product.name}
                    </h3>
                    <span className="font-[family-name:var(--font-serif)] text-2xl sm:text-3xl tabular-nums text-[#292925]">
                      £{product.price}
                    </span>
                  </div>

                  <p className="mt-4 text-sm sm:text-base text-[#292925]/80 leading-relaxed">
                    {product.shortDescription}
                  </p>

                  {/* Preserved Action Set */}
                  <div className="mt-8 flex flex-wrap items-center gap-2.5">
                    <motion.button
                      type="button"
                      onClick={(e) => {
                        soundEngine.playBubblePop(1);
                        onAddToBag(product, e);
                      }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#292925] text-[#F7F5F0] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[#484F3D] transition-colors whitespace-nowrap shrink-0"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Add to Bag</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      onClick={() => {
                        soundEngine.playSoftClick();
                        onInspect3D(product.id);
                      }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#F7F5F0] text-[#292925] text-xs font-medium uppercase tracking-[0.14em] border border-[#292925]/25 hover:border-[#292925] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Explore 3D</span>
                    </motion.button>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTrayDrop();
                        onQuickPlaceTray(product.id);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-full bg-[#F7F5F0]/75 text-[#292925] text-xs font-medium border border-[#292925]/15 hover:border-[#292925] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Bath Tray</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSoftClick();
                      onOpenDetail(product.id);
                    }}
                    className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-[#292925]/80 underline underline-offset-4 hover:text-[#484F3D] transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Formulation, Packaging & Scent Notes →</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
