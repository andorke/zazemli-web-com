import type { Plant, Zone } from "@/content/paper/catalog";
import { rectangles, soilBounds, soilPhotoSize, labPhotoViewport as view, type SoilBounds } from "./soil-geometry";
import { soilTexture } from "./hero-texture";

type Material = { zone: Zone; bounds: SoilBounds };
type Pair = { from?: Material; to?: Material };
type Photo = { image: HTMLImageElement | HTMLCanvasElement; bounds: SoilBounds };
type Frame = { photo: Photo; materials: Material[] };

const duration = 680;
const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

export function heroFrame(plant: Plant, image: HTMLImageElement): Frame {
  const materials = (Object.keys(plant.zones) as Zone[]).flatMap((zone) =>
    rectangles(plant.zones[zone]).map((rectangle) => {
      const area = soilBounds(rectangle);
      const x = Math.max(view.x, area.x);
      const y = Math.max(view.y, area.y);
      return {
        zone,
        bounds: {
          x,
          y,
          width: Math.min(view.x + view.width, area.x + area.width) - x,
          height: Math.min(view.y + view.height, area.y + area.height) - y,
        },
      };
    }),
  );
  return { photo: { image, bounds: { x: 0, y: 0, ...soilPhotoSize } }, materials };
}

function distance(a: SoilBounds, b: SoilBounds) {
  return (a.x + a.width / 2 - b.x - b.width / 2) ** 2 +
    (a.y + a.height / 2 - b.y - b.height / 2) ** 2;
}

function matchMaterials(from: Frame, to: Frame) {
  const unused = new Set(to.materials);
  function takeNearest(material: Material, accepts: (candidate: Material) => boolean) {
    const target = [...unused].filter(accepts)
      .sort((a, b) => distance(material.bounds, a.bounds) - distance(material.bounds, b.bounds))[0];
    if (target) unused.delete(target);
    return target;
  }

  const matched = from.materials.map((material) => ({
    from: material,
    to: takeNearest(material, (candidate) => candidate.zone === material.zone),
  }));
  const darkSoils: Zone[] = ["dark", "peat", "humus"];
  for (const pair of matched) {
    if (!pair.to && darkSoils.includes(pair.from.zone)) {
      pair.to = takeNearest(pair.from, (candidate) => darkSoils.includes(candidate.zone));
    }
  }
  const pairs: Pair[] = matched;
  for (const material of unused) pairs.push({ to: material });
  return pairs;
}

function currentMaterials(pairs: Pair[], progress: number) {
  return pairs.flatMap(({ from, to }) => {
    if (!from) return to && progress > .38 ? [to] : [];
    if (!to) return progress < .62 ? [from] : [];
    return [{
      zone: progress < .5 ? from.zone : to.zone,
      bounds: {
        x: lerp(from.bounds.x, to.bounds.x, progress),
        y: lerp(from.bounds.y, to.bounds.y, progress),
        width: lerp(from.bounds.width, to.bounds.width, progress),
        height: lerp(from.bounds.height, to.bounds.height, progress),
      },
    }];
  });
}

function paint(ctx: CanvasRenderingContext2D, photo: Photo, opacity = 1) {
  const { image, bounds } = photo;
  const scaleX = (image instanceof HTMLImageElement ? image.naturalWidth : image.width) / bounds.width;
  const scaleY = (image instanceof HTMLImageElement ? image.naturalHeight : image.height) / bounds.height;
  ctx.globalAlpha = opacity;
  ctx.drawImage(image, (view.x - bounds.x) * scaleX, (view.y - bounds.y) * scaleY,
    view.width * scaleX, view.height * scaleY, view.x, view.y, view.width, view.height);
  ctx.globalAlpha = 1;
}

// The Canvas fallback uses the same crop and a softened, moving seam.
function paintWave(ctx: CanvasRenderingContext2D, from: Photo, to: Photo, progress: number, direction: number) {
  if (progress === 1) {
    paint(ctx, to);
    return;
  }
  paint(ctx, from);
  if (progress === 0) return;
  const y = view.y;
  const h = view.height;
  const edge = -.36 + progress * 1.72;
  const x = (at: number) => view.x + (direction > 0 ? at : 1 - at) * view.width;
  for (const [offset, opacity] of [[.06, .13], [.03, .25], [0, .4], [-.03, .66], [-.06, 1]]) {
    const front = edge + offset;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x(-.2), y);
    ctx.lineTo(x(front + .085), y);
    ctx.bezierCurveTo(x(front - .075), y + h * .32, x(front + .18), y + h * .72, x(front - .1), y + h);
    ctx.lineTo(x(-.2), y + h);
    ctx.closePath();
    ctx.clip();
    paint(ctx, to, opacity);
    ctx.restore();
  }
}

export function animateHeroMorph(webgl: HTMLCanvasElement, fallback: HTMLCanvasElement, from: Frame, to: Frame) {
  const pairs = matchMaterials(from, to);
  const tracks = pairs.flatMap((pair) =>
    pair.from && pair.to ? [{ from: pair.from.bounds, to: pair.to.bounds }] : [],
  );
  const lead = pairs.find((pair) => pair.from?.zone === "zeolite" && pair.to);
  const direction = lead?.from && lead.to && lead.to.bounds.x > lead.from.bounds.x ? -1 : 1;
  const texture = soilTexture(webgl, from.photo, to.photo, tracks, direction);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let request = 0;
  let progress = 0;
  let active: HTMLCanvasElement | undefined;
  let resolve!: (completed: boolean) => void;
  const finished = new Promise<boolean>((done) => { resolve = done; });

  function hide() {
    delete webgl.dataset.animating;
    delete fallback.dataset.animating;
  }

  function draw() {
    let next = webgl;
    if (!texture?.(progress)) {
      const ctx = fallback.getContext("2d");
      if (!ctx) return;
      const sx = fallback.width / view.width;
      const sy = fallback.height / view.height;
      ctx.setTransform(sx, 0, 0, sy, -view.x * sx, -view.y * sy);
      paintWave(ctx, from.photo, to.photo, progress, -direction);
      next = fallback;
    }
    if (next !== active) {
      hide();
      next.dataset.animating = "true";
      active = next;
    }
  }

  function stop(completed: boolean) {
    cancelAnimationFrame(request);
    resolve(completed);
  }

  function interrupt(): Frame {
    stop(false);
    if (!active) return from;
    // A WebGL buffer can be invalidated after paint. Draw this frame once
    // before copying it, so a quick second selection starts at the same pixels.
    draw();
    const snapshot = document.createElement("canvas");
    snapshot.width = active.width;
    snapshot.height = active.height;
    const context = snapshot.getContext("2d");
    if (!context) return from;
    context.drawImage(active, 0, 0);
    return { photo: { image: snapshot, bounds: view }, materials: currentMaterials(pairs, progress) };
  }

  draw();
  const started = performance.now();
  function step(now: number) {
    const time = reduced.matches ? 1 : Math.min(1, (now - started) / duration);
    progress = ease(time);
    draw();
    if (time === 1) stop(true);
    else request = requestAnimationFrame(step);
  }
  request = requestAnimationFrame(step);

  return { duration, finished, interrupt, hide, cancel: () => { stop(false); hide(); } };
}
