import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Maximize2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { SOAP_PRODUCTS } from '../data/products';
import { resolvePublicAsset } from '../utils/assetUrl';
import { soundEngine } from '../utils/sound';

interface VideoSectionProps {
  /** Drop an MP4 path here later (e.g. "/assets/oozo-studio-film.mp4") to activate full video playback */
  videoSrc?: string;
}

export const VideoSection: React.FC<VideoSectionProps> = ({ videoSrc = '' }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);

  const resolvedVideoSrc = videoSrc ? resolvePublicAsset(videoSrc) : '';
  const hasVideo = Boolean(resolvedVideoSrc);

  const togglePlay = () => {
    soundEngine.playSoftClick();
    if (!hasVideo || !videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleReplay = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = 0;
    videoRef.current.play().catch(() => {});
    setIsPlaying(true);
  };

  const handleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      containerRef.current.requestFullscreen?.().catch(() => {});
    }
  };

  return (
    <section
      id="studio-film"
      className="relative bg-[#F7F5F0] text-[#292925] py-16 sm:py-24 border-t border-[#292925]/10 overflow-hidden"
    >
      <div className="relative max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#484F3D] mb-2">
              Studio Dispatch · Behind the Pour
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-5xl sm:text-6xl font-medium tracking-tight text-[#292925] leading-[0.96]">
              Things get bubbly.
            </h2>
            <p className="mt-3 text-base text-[#292925]/70">
              A little look inside our soap studio.
            </p>
          </div>

          <p className="hidden sm:block text-xs uppercase tracking-[0.18em] text-[#292925]/55">
            Stroud Workshop · 16:9 Studio Reel
          </p>
        </div>

        {/* 16:9 Softly Framed Apothecary Studio Reel Frame */}
        <div
          ref={containerRef}
          className="relative aspect-video w-full rounded-3xl overflow-hidden border border-[#292925]/15 bg-[#F1EEE7] shadow-[0_16px_44px_rgba(41,41,37,0.08)]"
        >
          {hasVideo ? (
            <video
              ref={videoRef}
              src={resolvedVideoSrc}
              poster={SOAP_PRODUCTS[0].frontImage}
              playsInline
              muted={isMuted}
              onEnded={() => setIsPlaying(false)}
              className="w-full h-full object-cover"
            >
              {showCaptions && (
                <track kind="captions" label="English" default srcLang="en" />
              )}
            </video>
          ) : (
            /* Curated Studio Still-Life Poster using the 3 Actual Uploaded Product Cutouts */
            <div className="relative w-full h-full bg-gradient-to-br from-[#F1EEE7] via-[#EAE8E2] to-[#E5E0D6] flex items-center justify-center p-6 sm:p-12">
              <div className="grid grid-cols-3 gap-4 sm:gap-10 items-end w-full max-w-4xl">
                {SOAP_PRODUCTS.map((prod, idx) => (
                  <div key={prod.id} className="relative flex flex-col items-center">
                    <div
                      className="pointer-events-none absolute -bottom-2 w-[78%] h-4 rounded-full bg-[#292925]/15 blur-md"
                      aria-hidden="true"
                    />
                    <img
                      src={idx === 1 ? prod.detailImage : prod.frontImage}
                      alt={`oozo ${prod.name}`}
                      className={`w-full max-h-44 sm:max-h-64 object-contain drop-shadow-[0_14px_24px_rgba(41,41,37,0.14)] ${
                        idx === 0 ? '-rotate-3' : idx === 2 ? 'rotate-3' : ''
                      }`}
                    />
                  </div>
                ))}
              </div>
              <div className="absolute inset-0 bg-[#292925]/18" />
            </div>
          )}

          {/* Center Minimal Play / Coming Soon Trigger */}
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <motion.button
              type="button"
              onClick={togglePlay}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.95 }}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#F7F5F0]/95 text-[#292925] border border-[#292925]/25 shadow-lg flex items-center justify-center transition-colors hover:bg-[#292925] hover:text-[#F7F5F0]"
              aria-label={
                hasVideo ? (isPlaying ? 'Pause studio film' : 'Play studio film') : 'Film coming soon'
              }
            >
              {hasVideo && isPlaying ? (
                <Pause className="w-6 h-6" />
              ) : (
                <Play className="w-6 h-6 ml-0.5" />
              )}
            </motion.button>

            <div className="mt-4 px-5 py-1.5 rounded-full bg-[#F7F5F0]/95 text-[#292925] border border-[#292925]/15 shadow-xs">
              <span className="font-[family-name:var(--font-serif)] text-sm sm:text-base font-medium">
                {hasVideo ? 'oozo Studio Reel' : 'Film coming soon.'}
              </span>
            </div>
          </div>

          {/* Video Control Bar (active when MP4 source is supplied) */}
          {hasVideo && (
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-[#292925]/90 text-[#F7F5F0]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="p-1.5 rounded-full hover:bg-white/15"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleReplay}
                  className="p-1.5 rounded-full hover:bg-white/15"
                  aria-label="Replay"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsMuted((m) => !m)}
                  className="p-1.5 rounded-full hover:bg-white/15"
                  aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCaptions((c) => !c)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                    showCaptions ? 'bg-[#F7F5F0] text-[#292925]' : 'bg-white/15 text-[#F7F5F0]'
                  }`}
                >
                  CC
                </button>
                <button
                  type="button"
                  onClick={handleFullscreen}
                  className="p-1.5 rounded-full hover:bg-white/15"
                  aria-label="Fullscreen"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
