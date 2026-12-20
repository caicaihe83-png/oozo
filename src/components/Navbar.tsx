import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { OozoWordmark } from './OozoWordmark';
import { soundEngine } from '../utils/sound';

interface NavbarProps {
  bagCount: number;
  isDraggingSoap: boolean;
  isOverBag: boolean;
  bagBounceKey: number;
  onOpenBag: () => void;
  bagTargetRef: React.RefObject<HTMLButtonElement | null>;
  onMobileMenuChange?: (open: boolean) => void;
}

const NAV_LINKS = [
  { href: '#studio-3d', label: 'Studio 3D' },
  { href: '#collection', label: 'Collection' },
  { href: '#bath-tray', label: 'Bath Tray' },
  { href: '#our-craft', label: 'Our Craft' },
];

export const Navbar: React.FC<NavbarProps> = ({
  bagCount,
  isDraggingSoap,
  isOverBag,
  bagBounceKey,
  onOpenBag,
  bagTargetRef,
  onMobileMenuChange,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    onMobileMenuChange?.(mobileOpen);
  }, [mobileOpen, onMobileMenuChange]);

  return (
    <header className="sticky top-0 z-40 bg-[#F7F5F0]/95 backdrop-blur-sm border-b border-[#292925]/10">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-6">
        {/* Interactive lowercase serif oozo wordmark */}
        <a
          href="#top"
          className="inline-flex items-center whitespace-nowrap shrink-0"
          aria-label="oozo home"
        >
          <OozoWordmark variant="nav" />
        </a>

        {/* Desktop Nav Links with Fine Animated Underlines */}
        <nav
          className="hidden md:flex items-center gap-8 text-xs font-medium uppercase tracking-[0.16em] text-[#292925]/80"
          aria-label="Primary navigation"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="group relative py-1 whitespace-nowrap shrink-0 hover:text-[#292925] transition-colors"
            >
              <span>{link.label}</span>
              <svg
                viewBox="0 0 100 8"
                preserveAspectRatio="none"
                className="absolute left-0 -bottom-0.5 w-full h-2 overflow-visible pointer-events-none"
                aria-hidden="true"
              >
                <path
                  d="M2,5 Q50,2 98,5"
                  fill="none"
                  stroke="#484F3D"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  className="[stroke-dasharray:120] [stroke-dashoffset:120] group-hover:[stroke-dashoffset:0] transition-[stroke-dashoffset] duration-300 ease-out"
                />
              </svg>
            </a>
          ))}
        </nav>

        {/* Right Controls: Mobile Menu + Refined Shopping Bag Dropzone */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative">
            {isDraggingSoap && (
              <div
                className={`pointer-events-none absolute -bottom-10 right-0 px-3 py-1 rounded-full text-xs font-[family-name:var(--font-hand)] font-medium whitespace-nowrap shadow-sm border transition-transform duration-150 ${
                  isOverBag
                    ? 'bg-[#484F3D] border-[#484F3D] text-[#F7F5F0] scale-105'
                    : 'bg-[#F1EEE7] border-[#292925]/20 text-[#292925] scale-100'
                }`}
              >
                Drop me in!
              </div>
            )}

            <motion.button
              ref={bagTargetRef}
              key={bagBounceKey}
              type="button"
              onClick={() => {
                soundEngine.playSoftClick();
                onOpenBag();
              }}
              initial={bagBounceKey > 0 ? { scale: 1.16, rotate: -4 } : false}
              animate={{
                scale: isOverBag ? 1.12 : isDraggingSoap ? 1.06 : 1,
                rotate: 0,
              }}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 400, damping: 22 }}
              className={`relative inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full border transition-colors whitespace-nowrap shrink-0 ${
                isOverBag
                  ? 'bg-[#DCD5E5] border-[#292925] text-[#292925] shadow-md'
                  : isDraggingSoap
                    ? 'bg-[#F1EEE7] border-[#292925] text-[#292925] shadow-sm'
                    : 'bg-[#F7F5F0] border-[#292925]/25 text-[#292925] hover:border-[#292925] hover:bg-[#F1EEE7]'
              }`}
              aria-label={`Shopping bag with ${bagCount} items`}
            >
              {/* Minimalist Apothecary Tote Line-Art SVG */}
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 shrink-0"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M8.5 9V6.8C8.5 4.98 10.07 3.5 12 3.5C13.93 3.5 15.5 4.98 15.5 6.8V9"
                  stroke="#292925"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <path
                  d="M5.2 9.5C5.2 8.95 5.65 8.5 6.2 8.5H17.8C18.35 8.5 18.8 8.95 18.8 9.5L19.8 19.5C19.86 20.1 19.39 20.6 18.78 20.6H5.22C4.61 20.6 4.14 20.1 4.2 19.5L5.2 9.5Z"
                  fill="#F1EEE7"
                  stroke="#292925"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>

              <span className="hidden sm:inline text-[11px] font-medium uppercase tracking-[0.14em]">
                Bag
              </span>

              <span className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#484F3D] text-[#F7F5F0] text-[11px] font-medium tabular-nums">
                {bagCount}
              </span>
            </motion.button>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playSoftClick();
              setMobileOpen((o) => !o);
            }}
            className="md:hidden p-2 rounded-full border border-[#292925]/25 bg-[#F7F5F0] text-[#292925]"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Compact Mobile Drawer Menu */}
      {mobileOpen && (
        <nav
          className="md:hidden border-t border-[#292925]/10 bg-[#F7F5F0] px-5 py-4 flex flex-col gap-3"
          aria-label="Mobile navigation"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="py-2 font-[family-name:var(--font-display)] text-2xl font-medium text-[#292925] flex items-center justify-between border-b border-[#292925]/8 last:border-b-0"
            >
              <span>{link.label}</span>
              <span className="text-sm text-[#484F3D]">↗</span>
            </a>
          ))}
        </nav>
      )}
    </header>
  );
};
