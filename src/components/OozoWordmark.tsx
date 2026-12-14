import React, { useState } from 'react';
import { motion } from 'motion/react';
import { soundEngine } from '../utils/sound';

interface OozoWordmarkProps {
  variant?: 'nav' | 'footer' | 'badge';
  className?: string;
  interactive?: boolean;
}

/**
 * Refined lowercase serif oozo brand mark matching the physical packaging
 * letterforms while preserving the subtle expansion/bounce on the two 'o's.
 */
export const OozoWordmark: React.FC<OozoWordmarkProps> = ({
  variant = 'nav',
  className = '',
  interactive = true,
}) => {
  const [hovered, setHovered] = useState(false);

  const sizeClass =
    variant === 'footer'
      ? 'text-[4.75rem] sm:text-[6.5rem] lg:text-[8rem]'
      : variant === 'badge'
        ? 'text-[1.45rem]'
        : 'text-[1.85rem] sm:text-[2.1rem]';

  const inkClass = variant === 'footer' ? 'text-[#F7F5F0]' : 'text-[#292925]';
  const oOneColor = variant === 'footer' ? 'text-[#DCD5E5]' : 'text-[#292925]';
  const oTwoColor = variant === 'footer' ? 'text-[#EACDB4]' : 'text-[#484F3D]';

  return (
    <span
      onMouseEnter={() => {
        if (!interactive) return;
        setHovered(true);
        soundEngine.playBubblePop(2);
      }}
      onMouseLeave={() => interactive && setHovered(false)}
      className={`inline-flex items-baseline font-[family-name:var(--font-logo)] font-normal tracking-[0.06em] leading-none whitespace-nowrap shrink-0 select-none ${sizeClass} ${inkClass} ${className}`}
    >
      <motion.span
        animate={
          interactive && hovered
            ? { scale: [1, 1.18, 0.96, 1.04, 1], y: [0, -3, 0.5, -1, 0] }
            : { scale: 1, y: 0 }
        }
        transition={{ duration: 0.58, ease: [0.34, 1.56, 0.64, 1] }}
        className={`inline-block ${oOneColor}`}
      >
        o
      </motion.span>
      <motion.span
        animate={
          interactive && hovered
            ? { scale: [1, 1.16, 0.95, 1.03, 1], y: [0, -4, 1, -0.5, 0] }
            : { scale: 1, y: 0 }
        }
        transition={{ duration: 0.62, delay: 0.05, ease: [0.34, 1.56, 0.64, 1] }}
        className={`inline-block ${oTwoColor}`}
      >
        o
      </motion.span>
      <span className="inline-block">zo</span>
    </span>
  );
};
