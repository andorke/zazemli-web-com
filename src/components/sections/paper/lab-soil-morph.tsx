"use client";

import { useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import type { Plant, Zone } from "@/content/paper/catalog";
import { animateHeroMorph, heroFrame } from "./hero-morph";
import { prepareSoilTexture } from "./hero-texture";
import { decodeLabPhoto } from "./motion";
import { labPhotoClip, labPhotoViewport } from "./soil-geometry";
import { SoilMap } from "./soil-map";

type Props = {
  displayed: Plant;
  target: Plant;
  active: Zone | null;
  onInspect: (zone: Zone | null) => void;
  onMorphStart: (plant: Plant, duration: number) => ((interrupted?: boolean) => void) | undefined;
  onSettled: (plant: Plant, animated: boolean) => void;
};

// The masters are 1400 px wide, while the SVG coordinates use 1000 units.
const resolution = {
  width: Math.round(labPhotoViewport.width * 1.4),
  height: Math.round(labPhotoViewport.height * 1.4),
};

export function LabSoilMorph({ displayed, target, active, onInspect, onMorphStart, onSettled }: Props) {
  const webgl = useRef<HTMLCanvasElement>(null);
  const fallback = useRef<HTMLCanvasElement>(null);
  const playback = useRef<ReturnType<typeof animateHeroMorph> | null>(null);

  useEffect(() => {
    const preload = () => {
      if (webgl.current && !document.hidden && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        prepareSoilTexture(webgl.current);
      }
    };
    const prepare = window.setTimeout(preload, 240);
    return () => {
      clearTimeout(prepare);
      playback.current?.cancel();
    };
  }, []);

  useEffect(() => {
    if (displayed === target && !playback.current) return;
    let cancelled = false;
    let cancelRecipe: ((interrupted?: boolean) => void) | undefined;

    function stopRecipe(interrupted = false) {
      cancelRecipe?.(interrupted);
      cancelRecipe = undefined;
    }

    async function switchPhoto() {
      const next = await decodeLabPhoto(target.slug);
      if (cancelled) return;
      const firstPaint = document.documentElement.dataset.paperWaitingFor === "lab-" + target.slug;
      const skipMotion = firstPaint || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (skipMotion || !webgl.current || !fallback.current) {
        playback.current?.cancel();
        playback.current = null;
        onSettled(target, false);
        return;
      }

      const previous = await decodeLabPhoto(displayed.slug);
      if (cancelled) return;
      const from = playback.current?.interrupt() ?? heroFrame(displayed, previous);
      const motion = animateHeroMorph(webgl.current, fallback.current, from, heroFrame(target, next));
      playback.current = motion;
      cancelRecipe = onMorphStart(target, motion.duration);
      if (!(await motion.finished) || cancelled) return;
      stopRecipe();
      playback.current = null;
      flushSync(() => onSettled(target, true));
      motion.hide();
    }

    void switchPhoto().catch(() => {
      if (cancelled) return;
      stopRecipe(true);
      playback.current?.cancel();
      playback.current = null;
    });
    return () => {
      cancelled = true;
      stopRecipe(true);
    };
  }, [displayed, target, onMorphStart, onSettled]);

  return (
    <div className="lab-soil-morph" data-soil-morph="lab" data-plant={displayed.slug} style={{ clipPath: labPhotoClip }}>
      <SoilMap variant="lab" plant={displayed} active={active} onInspect={onInspect} />
      <canvas ref={webgl} {...resolution} aria-hidden="true" />
      <canvas ref={fallback} {...resolution} aria-hidden="true" />
    </div>
  );
}
