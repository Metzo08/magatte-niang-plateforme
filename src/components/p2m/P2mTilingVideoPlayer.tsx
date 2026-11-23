'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, VolumeX } from 'lucide-react';

export default function P2mTilingVideoPlayer() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = true;
    vid.defaultMuted = true;
    vid.volume = 0;

    const tryPlay = () => {
      const promise = vid.play();
      if (promise !== undefined) {
        promise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    };

    tryPlay();
  }, []);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = true;
    vid.volume = 0;
    if (vid.paused) {
      vid
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div className="relative w-full max-w-[340px] rounded-2xl overflow-hidden border-2 border-accent-400/40 bg-black shadow-2xl group">
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        controls
        preload="auto"
        poster="/media/p2m/p2m-carrelage-poster.jpg"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        className="w-full h-auto max-h-[460px] object-cover block"
      >
        <source src="/media/p2m/p2m-carrelage-appartement.mp4" type="video/mp4" />
        Votre navigateur ne prend pas en charge la lecture de cette vidéo.
      </video>

      {/* Badge muet discret */}
      <div className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-xs text-[11px] font-mono text-white/90 border border-white/15">
        <VolumeX className="w-3.5 h-3.5 text-accent-400" />
        <span>Vidéo sans son</span>
      </div>

      {/* Bouton lecture visible si le navigateur bloque l'autoplay */}
      {!isPlaying && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Lancer la vidéo carrelage P2M"
          className="absolute inset-0 flex items-center justify-center bg-black/35 hover:bg-black/25 transition-colors cursor-pointer"
        >
          <span className="w-16 h-16 rounded-full bg-accent-500 text-white flex items-center justify-center shadow-2xl ring-4 ring-white/30">
            <Play className="w-7 h-7 fill-white ml-1" />
          </span>
        </button>
      )}

      {/* Petit bouton pause au survol */}
      {isPlaying && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Mettre la vidéo en pause"
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
        >
          <Pause className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
