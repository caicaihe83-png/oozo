import React, { useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowUp, X } from 'lucide-react';
import { SOAP_PRODUCTS } from '../data/products';
import { ExtractedAssetMap } from '../utils/soapImageExtractor';
import { OozoWordmark } from './OozoWordmark';
import { soundEngine } from '../utils/sound';

interface CraftAndFooterProps {
  extractedAssets: ExtractedAssetMap | null;
  onOpenBag: () => void;
}

type InfoDocKey = 'contact' | 'delivery' | 'privacy' | null;

const INFO_DOCS: Record<
  Exclude<InfoDocKey, null>,
  { title: string; body: string[] }
> = {
  contact: {
    title: 'Contact oozo Studio',
    body: [
      'Workshop & Apothecary: Loft 4, Kendrick Mill, Stroud, Gloucestershire GL5 1AA, United Kingdom.',
      'Studio Email: hello@oozosoap.co.uk · Trade & University Press Enquiries: press@oozosoap.co.uk.',
      'Pouring days run Tuesday to Thursday. Visitors are welcome by appointment on Fridays.',
    ],
  },
  delivery: {
    title: 'Delivery & Returns',
    body: [
      'Free Royal Mail Tracked 48 UK shipping on all orders over £35 (£4.50 standard delivery below £35).',
      'Orders placed before 2pm GMT ship within 1–2 working days in plastic-free honeycomb paper mailers.',
      'Unused bars in their original cotton paper belly-band may be returned within 30 days for a full refund.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'Your shopping bag and bath tray selections are saved locally in your browser so you never lose your choices.',
      'Checkout details are used solely to prepare and dispatch your handcrafted soap order.',
      'oozo never sells customer contact details or tracks browsing across third-party sites.',
    ],
  },
};

export const CraftAndFooter: React.FC<CraftAndFooterProps> = ({
  extractedAssets,
  onOpenBag,
}) => {
  const craftRef = useRef<HTMLElement | null>(null);
  const [infoModal, setInfoModal] = useState<InfoDocKey>(null);

  const { scrollYProgress } = useScroll({
    target: craftRef,
    offset: ['start end', 'end start'],
  });
  const soapRotateA = useTransform(scrollYProgress, [0, 1], [-10, 10]);
  const soapRotateB = useTransform(scrollYProgress, [0, 1], [8, -8]);

  const lavImg =
    extractedAssets?.['lavender-swirl']?.unwrappedBodyCutout ||
    SOAP_PRODUCTS[0].unwrappedImage;
  const citImg =
    extractedAssets?.['citrus-peel']?.trimmedTopCutout ||
    extractedAssets?.['citrus-peel']?.topCutout ||
    SOAP_PRODUCTS[1].detailImage;

  return (
    <>
      {/* Editorial Brand Craft Section */}
      <section
        id="our-craft"
        ref={craftRef}
        className="relative bg-[#F1EEE7] text-[#292925] pt-12 sm:pt-16 pb-20 border-t border-[#292925]/10 overflow-hidden"
      >
        {/* Subtle Apothecary Marquee Strip */}
        <div className="border-y border-[#292925]/12 bg-[#F7F5F0] py-3 mb-14 overflow-hidden select-none">
          <div className="oozo-marquee-track font-[family-name:var(--font-serif)] text-lg sm:text-xl tracking-[0.14em] uppercase text-[#292925]/80">
            {Array.from({ length: 6 }).map((_, idx) => (
              <span key={idx} className="inline-flex items-center gap-6 mx-6 whitespace-nowrap">
                <span>Cold-Process British Soap</span>
                <span className="text-[#484F3D]">·</span>
                <span>Six-Week Ash Cure</span>
                <span className="text-[#484F3D]">·</span>
                <span>Uncoated Cotton Belly-Band</span>
                <span className="text-[#484F3D]">·</span>
              </span>
            ))}
          </div>
        </div>

        <div className="max-w-[1320px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#484F3D] mb-3">
                Our Craft · Stroud, Gloucestershire
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-5xl sm:text-6xl lg:text-[4.25rem] font-medium tracking-tight leading-[0.96] text-[#292925]">
                Small batches.
                <br />
                Big bubbles.
              </h2>

              <p className="mt-6 text-sm sm:text-base text-[#292925]/80 leading-relaxed max-w-lg">
                Every oozo loaf is poured by hand in Gloucestershire, swirled with mineral clays
                and British botanicals, and dressed only around its waist in tactile uncoated
                cotton paper so scent and surface texture stay open to the air.
              </p>

              <div className="mt-8 grid grid-cols-3 gap-4 max-w-md">
                <div className="p-4 rounded-xl bg-[#F7F5F0] border border-[#292925]/12">
                  <span className="block font-[family-name:var(--font-serif)] text-2xl font-medium text-[#292925] tabular-nums">
                    42 Days
                  </span>
                  <span className="block text-[11px] text-[#292925]/65 mt-0.5">
                    Slow rack cure
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-[#F7F5F0] border border-[#292925]/12">
                  <span className="block font-[family-name:var(--font-serif)] text-2xl font-medium text-[#484F3D] tabular-nums">
                    125g
                  </span>
                  <span className="block text-[11px] text-[#292925]/65 mt-0.5">
                    Hand-cut bars
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-[#F7F5F0] border border-[#292925]/12">
                  <span className="block font-[family-name:var(--font-serif)] text-2xl font-medium text-[#292925] tabular-nums">
                    0%
                  </span>
                  <span className="block text-[11px] text-[#292925]/65 mt-0.5">
                    Plastic wrap
                  </span>
                </div>
              </div>
            </div>

            {/* Asymmetrical Front + Side-Detail Cutout Showcase */}
            <div className="lg:col-span-6 relative h-[380px] sm:h-[450px] flex items-center justify-center">
              <div className="absolute w-72 h-72 sm:w-88 sm:h-88 rounded-full bg-[#F7F5F0] border border-[#292925]/10" />

              {/* Left / Upper: Front-facing unwrapped Lavender Swirl (~18% larger) */}
              <motion.div
                style={{ rotate: soapRotateA }}
                whileHover={{ scale: 1.03, y: -4 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                className="relative z-10 w-52 sm:w-64 -translate-x-5 sm:-translate-x-8 -translate-y-7 sm:-translate-y-10 -rotate-4"
              >
                <div
                  className="pointer-events-none absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-[78%] h-5 rounded-full bg-[#292925]/16 blur-md"
                  aria-hidden="true"
                />
                <img
                  src={lavImg}
                  alt="oozo Lavender Swirl unwrapped marbled front"
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="relative w-full h-auto object-contain drop-shadow-[0_16px_24px_rgba(41,41,37,0.16)]"
                />
              </motion.div>

              {/* Right / Lower: Horizontal Citrus Peel botanical side-detail */}
              <motion.div
                style={{ rotate: soapRotateB }}
                whileHover={{ scale: 1.04, y: -3 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                className="relative z-20 w-44 sm:w-56 -ml-10 sm:-ml-12 translate-y-12 sm:translate-y-16 rotate-5"
              >
                <div
                  className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 w-[80%] h-4 rounded-full bg-[#292925]/16 blur-md"
                  aria-hidden="true"
                />
                <img
                  src={citImg}
                  alt="oozo Citrus Peel calendula and honeycomb detail"
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="relative w-full h-auto object-contain drop-shadow-[0_14px_22px_rgba(41,41,37,0.18)]"
                />
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Deep Charcoal Apothecary Footer */}
      <footer className="relative bg-[#292925] text-[#F7F5F0] pt-16 pb-12 overflow-hidden">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10 pb-12 border-b border-[#F7F5F0]/12">
            <div>
              <OozoWordmark variant="footer" />
              <p className="text-sm text-[#F7F5F0]/65 mt-4 max-w-md leading-relaxed">
                Independent British handmade soap studio · Cotswolds, England · Free UK delivery
                over £35.
              </p>
            </div>

            {/* Delicate Translucent Back-to-Top Floating Bubble */}
            <motion.button
              type="button"
              onClick={() => {
                soundEngine.playBubblePop(3);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              whileHover={{ scale: 1.07, y: -3 }}
              whileTap={{ scale: 0.94 }}
              className="self-start lg:self-end w-20 h-20 rounded-full border border-[#F7F5F0]/35 flex flex-col items-center justify-center gap-0.5 text-[11px] uppercase tracking-[0.16em] text-[#F7F5F0] cursor-pointer"
              style={{
                background:
                  'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.22), rgba(220,213,229,0.12) 60%, rgba(72,79,61,0.35))',
              }}
              aria-label="Float back to top"
            >
              <ArrowUp className="w-4 h-4" />
              <span>Top</span>
            </motion.button>
          </div>

          <div className="pt-8 grid grid-cols-2 sm:grid-cols-4 gap-6 text-sm">
            <div className="space-y-2.5">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#AAA9A2]">
                Explore
              </p>
              <a href="#collection" className="block text-[#F7F5F0]/80 hover:text-[#EACDB4]">
                Collection
              </a>
              <a href="#studio-3d" className="block text-[#F7F5F0]/80 hover:text-[#EACDB4]">
                Studio 3D
              </a>
              <a href="#bath-tray" className="block text-[#F7F5F0]/80 hover:text-[#EACDB4]">
                Bath Tray
              </a>
            </div>

            <div className="space-y-2.5">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#AAA9A2]">
                Studio
              </p>
              <a href="#our-craft" className="block text-[#F7F5F0]/80 hover:text-[#EACDB4]">
                Our Craft
              </a>
              <button
                type="button"
                onClick={onOpenBag}
                className="block text-left text-[#F7F5F0]/80 hover:text-[#EACDB4]"
              >
                Shopping Bag
              </button>
            </div>

            <div className="space-y-2.5">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#AAA9A2]">
                Care & Info
              </p>
              <button
                type="button"
                onClick={() => setInfoModal('contact')}
                className="block text-left text-[#F7F5F0]/80 hover:text-[#EACDB4]"
              >
                Contact
              </button>
              <button
                type="button"
                onClick={() => setInfoModal('delivery')}
                className="block text-left text-[#F7F5F0]/80 hover:text-[#EACDB4]"
              >
                Delivery & Returns
              </button>
              <button
                type="button"
                onClick={() => setInfoModal('privacy')}
                className="block text-left text-[#F7F5F0]/80 hover:text-[#EACDB4]"
              >
                Privacy Policy
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#AAA9A2]">
                The Three Bars
              </p>
              <p className="text-xs text-[#F7F5F0]/65 leading-relaxed">
                Lavender Swirl · £14
                <br />
                Citrus Peel · £14
                <br />
                Charcoal Mist · £15
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* Footer Legal & Studio Info Modal */}
      {infoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={INFO_DOCS[infoModal].title}
        >
          <div
            className="fixed inset-0 bg-[#292925]/55 backdrop-blur-[2px]"
            onClick={() => setInfoModal(null)}
          />
          <div className="relative z-10 max-w-md w-full rounded-2xl bg-[#F7F5F0] text-[#292925] border border-[#292925]/15 shadow-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-[family-name:var(--font-display)] text-2xl font-medium">
                {INFO_DOCS[infoModal].title}
              </h3>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="p-1.5 rounded-full border border-[#292925]/20 hover:border-[#292925]"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm text-[#292925]/80 leading-relaxed">
              {INFO_DOCS[infoModal].body.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
