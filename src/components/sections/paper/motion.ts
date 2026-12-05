import { useEffect } from "react";
import { paperAsset, type Format, type PlantSlug } from "@/content/paper/catalog";

export function productPhoto(slug: PlantSlug, format: Format) {
  const box = format === "box";
  const base = box ? `box-print/box-${slug}` : `soil-still-life/soil-${slug}`;
  return {
    src: paperAsset(box ? `${base}-960.webp` : `${base}.webp`),
    srcSet: box
      ? [480, 768, 960, 1500, 1920].map((width) => `${paperAsset(`${base}-${width}.webp`)} ${width}w`).join(", ")
      : `${paperAsset(`${base}-600.webp`)} 600w, ${paperAsset(`${base}.webp`)} 1200w`,
    sizes: "(max-width: 760px) calc(100vw - 36px), min(49vw, 816px)",
  };
}

export function decodeProductPhoto(slug: PlantSlug, format: Format) {
  const photo = productPhoto(slug, format);
  const image = new Image();
  image.sizes = photo.sizes;
  image.srcset = photo.srcSet;
  image.src = photo.src;
  return image.decode().then(() => image);
}

export function decodePaperImage(file: string) {
  const image = new Image();
  image.src = paperAsset(file);
  return image.decode().then(() => image);
}

const labPhotos = new Map<PlantSlug, Promise<HTMLImageElement>>();

export function decodeLabPhoto(slug: PlantSlug) {
  const cached = labPhotos.get(slug);
  if (cached) return cached;
  const photo = decodePaperImage(`soil-${slug}.webp`).catch((error: unknown) => {
    labPhotos.delete(slug);
    throw error;
  });
  labPhotos.set(slug, photo);
  return photo;
}

export function useFirstPaperImages(page: "catalog" | "lab", slug: PlantSlug, format?: Format) {
  useEffect(() => {
    const data = document.documentElement.dataset;
    const key = format ? `${page}-${slug}-${format}` : `${page}-${slug}`;
    if (data.paperWaitingFor !== key) return;
    let active = true;
    const files = format
      ? [decodeProductPhoto(slug, format)]
      : [decodeLabPhoto(slug)];
    void Promise.allSettled(files).then(() => {
      if (active) delete data.paperWaitingFor;
    });
    return () => { active = false; };
  }, [page, slug, format]);
}

export function revealSelectedChip(container: HTMLElement | null) {
  if (!container || container.scrollWidth <= container.clientWidth) return;
  const chip = container.querySelector('[aria-pressed="true"]');
  if (!chip) return;
  const current = chip.getBoundingClientRect();
  const bounds = container.getBoundingClientRect();
  const offset = current.right > bounds.right - 6
    ? current.right - bounds.right + 6
    : Math.min(0, current.left - bounds.left - 3);
  if (offset) {
    container.scrollBy({
      left: offset,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
}

export function startPaperTransition(
  update: () => void | Promise<void>,
  type?: string,
): Promise<void> {
  if (
    !document.startViewTransition ||
    document.hidden ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return Promise.resolve(update());
  }
  const transition = type && CSS.supports(`selector(:active-view-transition-type(${type}))`)
    ? document.startViewTransition({ update, types: [type] })
    : document.startViewTransition(update);
  void transition.ready.catch(() => {});
  return transition.finished.catch(() => {});
}
