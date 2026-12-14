import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { soundEngine } from '../utils/sound';

interface Bubble {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

interface PopParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  color: string;
}

export interface BubbleCanvasHandle {
  spawnBurst: (x: number, y: number, count?: number) => void;
}

interface BubbleCanvasProps {
  enabled: boolean;
  onPopCount?: (count: number) => void;
}

export const BubbleCanvas = React.forwardRef<BubbleCanvasHandle, BubbleCanvasProps>(
  ({ enabled, onPopCount }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const popTotalRef = useRef(0);
    const onPopCountRef = useRef(onPopCount);
    onPopCountRef.current = onPopCount;

    const bubblesRef = useRef<Bubble[]>([]);
    const particlesRef = useRef<PopParticle[]>([]);

    useImperativeHandle(ref, () => ({
      spawnBurst: (x: number, y: number, count = 12) => {
        const tints = [
          'rgba(255, 255, 255, 0.92)',
          'rgba(214, 204, 236, 0.88)',
          'rgba(202, 224, 245, 0.88)',
          'rgba(242, 212, 224, 0.86)',
        ];
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
          const spd = 1.8 + Math.random() * 3.4;
          particlesRef.current.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 0.9,
            r: 2.5 + Math.random() * 3.5,
            life: 1,
            color: tints[i % tints.length],
          });
        }
        for (let j = 0; j < 2; j++) {
          bubblesRef.current.push({
            x: x + (Math.random() - 0.5) * 36,
            y: y + (Math.random() - 0.5) * 18,
            r: 14 + Math.random() * 14,
            vx: (Math.random() - 0.5) * 0.65,
            vy: -(0.6 + Math.random() * 0.7),
            phase: Math.random() * Math.PI * 2,
            alpha: 0.58,
          });
        }
      },
    }));

    useEffect(() => {
      if (!enabled) return;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let width = window.innerWidth;
      let height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const resize = () => {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();

      const makeBubble = (startAtBottom = false): Bubble => {
        const r = 15 + Math.random() * 25;
        const sideChoice = Math.random();
        const x =
          sideChoice < 0.36
            ? Math.random() * (width * 0.16)
            : sideChoice < 0.72
              ? width - Math.random() * (width * 0.16)
              : Math.random() * width;

        return {
          x,
          y: startAtBottom ? height + r + Math.random() * 80 : Math.random() * height,
          r,
          vx: (Math.random() - 0.5) * 0.2,
          vy: -(0.2 + Math.random() * 0.34),
          phase: Math.random() * Math.PI * 2,
          // ~30% stronger visibility on warm ivory background while retaining mostly transparent centres
          alpha: 0.44 + Math.random() * 0.22,
        };
      };

      const baseCount = width < 768 ? 6 : 11;
      bubblesRef.current = Array.from({ length: baseCount }, () => makeBubble(false));

      const pointer = { x: -9999, y: -9999 };
      const onPointerMove = (e: PointerEvent) => {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      };

      const onWindowClick = (e: MouseEvent) => {
        const target = e.target as HTMLElement | null;
        if (target && target.closest('button, a, input, select, textarea, [data-no-bubble-pop]')) {
          return;
        }

        const cx = e.clientX;
        const cy = e.clientY;
        const bubbles = bubblesRef.current;

        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          const dist = Math.hypot(cx - b.x, cy - b.y);
          if (dist <= b.r + 14) {
            soundEngine.playBubblePop(i % 4);
            popTotalRef.current += 1;
            onPopCountRef.current?.(popTotalRef.current);

            const tints = [
              'rgba(255, 255, 255, 0.92)',
              'rgba(214, 204, 236, 0.88)',
              'rgba(202, 224, 245, 0.88)',
              'rgba(242, 212, 224, 0.86)',
            ];
            for (let p = 0; p < 10; p++) {
              const ang = (p / 10) * Math.PI * 2 + Math.random() * 0.3;
              const spd = 1.4 + Math.random() * 2.2;
              particlesRef.current.push({
                x: b.x + Math.cos(ang) * (b.r * 0.55),
                y: b.y + Math.sin(ang) * (b.r * 0.55),
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                r: 1.8 + Math.random() * 2.2,
                life: 1,
                color: tints[p % tints.length],
              });
            }

            if (bubbles.length > baseCount) {
              bubbles.splice(i, 1);
            } else {
              bubbles[i] = makeBubble(true);
            }
            break;
          }
        }
      };

      window.addEventListener('resize', resize);
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('click', onWindowClick);

      let rafId = 0;
      let time = 0;

      const tick = () => {
        time += 0.016;
        ctx.clearRect(0, 0, width, height);

        const bubbles = bubblesRef.current;
        for (let i = 0; i < bubbles.length; i++) {
          const b = bubbles[i];
          b.phase += 0.018;
          b.x += b.vx + Math.sin(b.phase) * 0.22;
          b.y += b.vy;

          const dx = b.x - pointer.x;
          const dy = b.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 115 && dist > 0.1) {
            const push = ((115 - dist) / 115) * 0.9;
            b.x += (dx / dist) * push;
            b.y += (dy / dist) * push;
          }

          if (b.y < -b.r - 24) {
            if (bubbles.length > baseCount) {
              bubbles.splice(i, 1);
              i--;
              continue;
            }
            bubbles[i] = makeBubble(true);
            continue;
          }
          if (b.x < -b.r) b.x = width + b.r;
          if (b.x > width + b.r) b.x = -b.r;

          ctx.save();
          const wobbleX = 1 + Math.sin(time * 2.0 + b.phase) * 0.032;
          const wobbleY = 1 + Math.cos(time * 2.0 + b.phase) * 0.032;
          ctx.translate(b.x, b.y);
          ctx.scale(wobbleX, wobbleY);

          // Transparent center with delicate thin-film soap iridescence toward edge
          const grad = ctx.createRadialGradient(
            -b.r * 0.28,
            -b.r * 0.28,
            b.r * 0.08,
            0,
            0,
            b.r,
          );
          grad.addColorStop(0, `rgba(255, 255, 255, ${b.alpha * 0.14})`);
          grad.addColorStop(0.55, `rgba(205, 224, 244, ${b.alpha * 0.10})`);
          grad.addColorStop(0.78, `rgba(218, 206, 238, ${b.alpha * 0.28})`);
          grad.addColorStop(0.91, `rgba(242, 208, 222, ${b.alpha * 0.36})`);
          grad.addColorStop(1, `rgba(148, 152, 160, ${b.alpha * 0.44})`);

          ctx.beginPath();
          ctx.arc(0, 0, b.r, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();

          // Defined subtle translucent outer refraction rim (noticeable on cream background)
          const rimGrad = ctx.createLinearGradient(-b.r, -b.r, b.r, b.r);
          rimGrad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.95, b.alpha * 1.45)})`);
          rimGrad.addColorStop(0.38, `rgba(195, 218, 242, ${Math.min(0.85, b.alpha * 1.15)})`);
          rimGrad.addColorStop(0.72, `rgba(222, 205, 238, ${Math.min(0.85, b.alpha * 1.15)})`);
          rimGrad.addColorStop(1, `rgba(130, 128, 122, ${Math.min(0.7, b.alpha * 0.9)})`);

          ctx.lineWidth = 1.35;
          ctx.strokeStyle = rimGrad;
          ctx.stroke();

          // Crisp upper-left window specular highlight
          ctx.beginPath();
          ctx.arc(-b.r * 0.33, -b.r * 0.33, b.r * 0.28, Math.PI * 0.95, Math.PI * 1.58);
          ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(0.96, b.alpha * 1.65)})`;
          ctx.lineWidth = 1.9;
          ctx.lineCap = 'round';
          ctx.stroke();

          // Tiny specular pinpoint beside arc
          ctx.beginPath();
          ctx.arc(-b.r * 0.56, -b.r * 0.14, Math.max(1.1, b.r * 0.055), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.92, b.alpha * 1.5)})`;
          ctx.fill();

          // Soft secondary iridescent reflection at lower-right inner rim
          ctx.beginPath();
          ctx.arc(b.r * 0.1, b.r * 0.1, b.r * 0.62, Math.PI * 0.12, Math.PI * 0.42);
          ctx.strokeStyle = `rgba(235, 224, 248, ${Math.min(0.65, b.alpha * 1.05)})`;
          ctx.lineWidth = 1.3;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.restore();
        }

        const particles = particlesRef.current;
        for (let p = particles.length - 1; p >= 0; p--) {
          const pt = particles[p];
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.vy += 0.06;
          pt.life -= 0.04;
          if (pt.life <= 0) {
            particles.splice(p, 1);
            continue;
          }
          ctx.globalAlpha = pt.life;
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('click', onWindowClick);
      };
    }, [enabled]);

    if (!enabled) return null;

    return (
      <canvas
        ref={canvasRef}
        className="fixed inset-0 z-30 pointer-events-none"
        aria-hidden="true"
      />
    );
  },
);
