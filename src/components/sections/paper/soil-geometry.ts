import { silhouette, type Rectangle } from "@/content/paper/catalog";

export const soilPhotoSize = { width: 1000, height: 696 };
export const soilPhotoViewport = { x: 40, y: 27.84, width: 920, height: 640.32 };
export type SoilBounds = typeof soilPhotoViewport;

const labCropHeight = 660.3076923076923;
export const labPhotoViewport = {
  ...soilPhotoViewport,
  y: (soilPhotoSize.height - labCropHeight) / 2,
  height: labCropHeight,
};

// The silhouette describes the entire photo. Express it in the cropped frame
// so the SVG and both animation surfaces share exactly the same edges.
export const labPhotoClip = `polygon(${[...silhouette.matchAll(/[ML]([\d.]+)\s+([\d.]+)/g)].map(([, x, y]) =>
  `${((Number(x) * soilPhotoSize.width - labPhotoViewport.x) / labPhotoViewport.width * 100).toFixed(4)}% ${((Number(y) * soilPhotoSize.height - labPhotoViewport.y) / labPhotoViewport.height * 100).toFixed(4)}%`,
).join(", ")})`;

export function rectangles(shape: Rectangle | Rectangle[] | undefined): Rectangle[] {
  if (!shape) return [];
  return Array.isArray(shape[0]) ? (shape as Rectangle[]) : [shape as Rectangle];
}

export function soilBounds([left, top, right, bottom]: Rectangle): SoilBounds {
  return {
    x: left * 10,
    y: top * 6.96,
    width: (right - left) * 10,
    height: (bottom - top) * 6.96,
  };
}
