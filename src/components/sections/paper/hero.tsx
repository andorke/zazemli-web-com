"use client";

/* eslint-disable @next/next/no-img-element -- Образец материала использует локальное макрофото. */
import { useEffect, useRef, useState } from "react";
import { findPlant, materialName, paperAsset, regionMaterials, type Material, type Zone } from "@/content/paper/catalog";
import { decodeLabPhoto } from "./motion";
import { SoilMap } from "./soil-map";

const montage = [
  "anthurium", "zamioculcas", "monstera", "ficus",
  "aglaonema", "spathiphyllum", "epipremnum", "ficus",
] as const;

export function PaperHero() {
  const [frame, setFrame] = useState(0);
  const [sample, setSample] = useState<{ zone: Zone; index: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const plant = findPlant(montage[frame])!;
  const material = sample?.zone;
  const darkMaterials = material === "dark" ? regionMaterials(plant, "dark") : [];
  const darkNonHumus = darkMaterials.filter((item) => item !== "humus");
  const resolvedMaterial: Material | null = !material
    ? null
    : material !== "dark"
      ? material
      : sample?.index === 0 && darkMaterials.includes("humus")
        ? "humus"
        : sample?.index === 1 && darkNonHumus.length === 1
          ? darkNonHumus[0]
          : null;
  const darkFallback = material === "dark"
    ? (sample?.index === 1 && darkNonHumus.length ? darkNonHumus : darkMaterials)
    : [];

  useEffect(() => {
    const photo = stage.current;
    if (!photo || typeof matchMedia !== "function" || typeof IntersectionObserver !== "function") return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const events = new AbortController();
    const options = { signal: events.signal };
    let index = 0;
    let timer: number | undefined;
    let visible = false;
    let ready = false;
    let hovered = false;
    let focused = false;
    let touching = false;

    function show(next: number) {
      index = next;
      setSample(null);
      setFrame(next);
    }

    function schedule() {
      window.clearTimeout(timer);
      if (!ready || !visible || document.hidden || reduced.matches || hovered || focused || touching) return;
      timer = window.setTimeout(() => {
        show((index + 1) % montage.length);
        schedule();
      }, montage[index] === "ficus" ? 4000 : 650);
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.4;
      if (!entry.isIntersecting) touching = false;
      schedule();
    }, { threshold: [0, 0.4] });
    observer.observe(photo);

    photo.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse") return;
      hovered = true;
      schedule();
    }, options);
    photo.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "mouse") return;
      hovered = false;
      if (!focused) setSample(null);
      schedule();
    }, options);
    photo.addEventListener("focusin", (event) => {
      focused = event.target instanceof Element && event.target.matches(":focus-visible");
      schedule();
    }, options);
    photo.addEventListener("focusout", (event) => {
      if (photo.contains(event.relatedTarget as Node | null)) return;
      focused = false;
      if (!hovered && !touching) setSample(null);
      schedule();
    }, options);
    document.addEventListener("pointerdown", (event) => {
      touching = event.pointerType !== "mouse" && event.target instanceof Node && photo.contains(event.target);
      schedule();
    }, options);
    photo.addEventListener("pointercancel", () => {
      touching = false;
      schedule();
    }, options);
    photo.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      touching = false;
      schedule();
    }, options);
    document.addEventListener("visibilitychange", schedule, options);
    reduced.addEventListener("change", () => {
      if (reduced.matches) show(3);
      schedule();
    }, options);

    void Promise.resolve().then(async () => {
      if (events.signal.aborted) return;
      if (reduced.matches) show(3);
      await Promise.all([...new Set(montage)].map(decodeLabPhoto));
      if (events.signal.aborted) return;
      ready = true;
      schedule();
    }).catch(() => {});

    return () => {
      events.abort();
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <section className="hero atelier-hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <h1 id="hero-title"><span>Заземли растение.</span> <span>Заземли себя.</span></h1>
        <p className="hero-product">Боксы для пересадки комнатных растений.</p>
        <hr className="hero-rule" />
        <p className="hero-lead">Грунт для твоего растения, дренаж и дневник на год.</p>
      </div>
      <div className="hero-bottom">
        <div className="sample-area">
          <div id="sample" aria-live="polite" aria-atomic="true">
            <div className="sample-inner" key={resolvedMaterial ?? (material ? `${material}-${sample?.index ?? 0}` : "prompt")}>
              {!material ? (
                <>
                  <span className="sample-disc" aria-hidden="true">⊙</span>
                  <span className="sample-text">
                    Что в смеси? <span className="atelier-pointer-hint">Наведи курсор на фото.</span>
                    <span className="atelier-touch-hint">Коснись фото.</span>
                  </span>
                </>
              ) : resolvedMaterial ? (
                <>
                  <img src={paperAsset(`macro-${resolvedMaterial}.webp`)} alt="" />
                  <strong>{materialName(resolvedMaterial)}</strong>
                </>
              ) : (
                <span className="sample-text">{darkFallback.map(materialName).join(" / ")}</span>
              )}
            </div>
          </div>
        </div>
        <div className="hero-actions">
          <a className="action light" href="#formats">Выбрать бокс <span aria-hidden="true">↓</span></a>
        </div>
      </div>
      <div className="material-stage" id="stage" ref={stage} data-plant={plant.slug}>
        <SoilMap
          variant="hero"
          plant={plant}
          active={material ?? null}
          activeIndex={sample?.index}
          onInspect={(zone, index = 0) => setSample(zone ? { zone, index } : null)}
        />
        <p className="visually-hidden" id="stage-caption">Грунт для {plant.gen}</p>
      </div>
    </section>
  );
}
