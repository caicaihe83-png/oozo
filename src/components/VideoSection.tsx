import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Maximize2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { SOAP_PRODUCTS } from '../data/products';
import { resolvePublicAsset } from '../utils/assetUrl';
import { soundEngine } from '../utils/sound';

interface VideoSectionProps {
  /** Path under public/ or external URL for the studio campaign MP4 */
  videoSrc?: string;
}

const CAMPAIGN_CAPTIONS_VTT = `WEBVTT

00:00.800 --> 00:02.000
oozo.

00:02.100 --> 00:04.200
A swirl of lavender.

00:04.500 --> 00:06.500
A flash of citrus.

00:06.800 --> 00:08.800
A little charcoal mist.

00:09.000 --> 00:11.200
Poured by hand in Gloucestershire.

00:11.300 --> 00:14.000
Each bar has a pattern all its own.

00:14.200 --> 00:17.200
Just add water and let the bubbles take over.

00:17.500 --> 00:21.500
oozo. Handmade soap.
`;

export const VideoSection: React.FC<VideoSectionProps> = ({
  videoSrc = 'assets/aistudio/oozo-campaign_b925784b.mp4',
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  const resolvedVideoSrc = videoSrc ? resolvePublicAsset(videoSrc) : '';
  const hasVideo = Boolean(resolvedVideoSrc);

  const captionsUrl = useMemo(() => {
    if (typeof URL === 'undefined' || typeof Blob === 'undefined') return '';
    const blob = new Blob([CAMPAIGN_CAPTIONS_VTT], { type: 'text/vtt' });
    return URL.createObjectURL(blob);
  }, []);

  useEffect(() => {
    return () => {
      if (captionsUrl) {
        URL.revokeObjectURL(captionsUrl);
      }
    };
  }, [captionsUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !video.textTracks || video.textTracks.length === 0) return;
    video.textTracks[0].mode = showCaptions ? 'showing' : 'hidden';
  }, [showCaptions, resolvedVideoSrc]);

  const togglePlay = () => {
    soundEngine.playSoftClick();
    if (!hasVideo || !videoRef.current) return;
    if (videoRef.current.paused) {
      setHasStarted(true);
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  };

  const handleReplay = () => {
    soundEngine.playSoftClick();
    if (!videoRef.current) return;
    setHasStarted(true);
    videoRef.current.currentTime = 0;
    videoRef.current.play().catch(() => {});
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
          className="group relative aspect-video w-full rounded-3xl overflow-hidden border border-[#292925]/15 bg-[#F1EEE7] shadow-[0_16px_44px_rgba(41,41,37,0.08)]"
        >
          {hasVideo ? (
            <video
              ref={videoRef}
              src={`${resolvedVideoSrc}#t=0.001`}
              preload="metadata"
              playsInline
              muted={isMuted}
              onClick={togglePlay}
              onPlay={() => {
                setIsPlaying(true);
                setHasStarted(true);
              }}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
              className="w-full h-full object-cover cursor-pointer"
            >
              {captionsUrl && (
                <track
                  kind="captions"
                  src={captionsUrl}
                  label="English"
                  srcLang="en"
                />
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

          {/* Center Play Overlay (shown when paused / before playback starts) */}
          {(!hasVideo || !isPlaying) && (
            <div
              className={`absolute inset-0 flex flex-col items-center justify-center p-6 text-center transition-opacity duration-300 ${
                hasVideo ? 'bg-[#292925]/12 cursor-pointer' : ''
              }`}
              onClick={hasVideo ? togglePlay : undefined}
            >
              <motion.button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlay();
                }}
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

              {!hasStarted && (
                <div className="mt-4 px-5 py-1.5 rounded-full bg-[#F7F5F0]/95 text-[#292925] border border-[#292925]/15 shadow-xs">
                  <span className="font-[family-name:var(--font-serif)] text-sm sm:text-base font-medium">
                    {hasVideo ? 'Watch oozo Studio Reel' : 'Film coming soon.'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Video Control Bar (revealed on hover/focus) */}
          {hasVideo && (
            <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-[#292925]/90 text-[#F7F5F0] opacity-0 pointer-events-none translate-y-2 transition-all duration-300 ease-out group-hover:opacity-100 group-hover:pointer-events-auto group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-y-0">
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
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                    showCaptions ? 'bg-[#F7F5F0] text-[#292925]' : 'bg-white/15 text-[#F7F5F0]'
                  }`}
                  aria-pressed={showCaptions}
                  aria-label="Toggle captions"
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
