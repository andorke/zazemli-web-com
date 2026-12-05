import type { Material, Plant } from "@/content/paper/catalog";

const settleEase = "cubic-bezier(0.22, 0.61, 0.36, 1)";
const exitDuration = 112;
const reducedMotion = "(prefers-reduced-motion: reduce)";

function recipeParts(list: HTMLDivElement) {
  const origin = list.getBoundingClientRect().top;
  return Array.from(list.querySelectorAll<HTMLElement>("[data-recipe-motion]")).flatMap((element) => {
    // The last group has no divider.
    const bounds = element.getBoundingClientRect();
    if (!bounds.height) return [];
    const share = element.querySelector<HTMLElement>("[data-recipe-share]");
    return [{
      key: element.dataset.recipeMotion!,
      element,
      share,
      top: bounds.top - origin,
      value: share?.dataset.recipeShare ?? element.dataset.recipeValue,
    }];
  });
}

export function captureRecipeLayout(list: HTMLDivElement) {
  return new Map(recipeParts(list).map(({ key, top, value }) => [key, { top, value }]));
}

export function fadeRecipeChanges(list: HTMLDivElement | null, next: Plant, duration: number) {
  if (!list?.animate) return;
  const exits: { element: HTMLElement; animation: Animation }[] = [];
  for (const button of list.querySelectorAll<HTMLButtonElement>("button[data-id]")) {
    if (button === document.activeElement) continue;
    const after = next.recipe[button.dataset.id as Material];
    const share = button.querySelector<HTMLElement>("[data-recipe-share]");
    if (share && share.dataset.recipeShare === String(after)) continue;
    const element = after === undefined ? button : share;
    if (!element) continue;
    const animation = element.animate(
      [{ opacity: 1 }, { opacity: after === undefined ? 0.14 : 0.28 }],
      { duration: exitDuration, delay: Math.max(0, duration - 154), easing: "ease-in", fill: "forwards" },
    );
    exits.push({ element, animation });
  }
  return (interrupted = false) => {
    const restore = interrupted && list.isConnected && !document.hidden && !matchMedia(reducedMotion).matches
      ? exits.map(({ element }) => ({ element, opacity: Number(getComputedStyle(element).opacity) }))
      : [];
    exits.forEach(({ animation }) => animation.cancel());
    for (const { element, opacity } of restore) {
      if (opacity < 0.99) element.animate([{ opacity }, { opacity: 1 }], { duration: 105, easing: settleEase });
    }
  };
}

export function animateRecipeArrival(list: HTMLDivElement, previous: ReturnType<typeof captureRecipeLayout>) {
  const media = matchMedia(reducedMotion);
  if (media.matches || document.hidden) return;
  // Measure the whole list before starting any transforms.
  const current = recipeParts(list);
  const animations: Animation[] = [];
  let entering = 0;
  for (const { key, element, share, top, value } of current) {
    const before = previous.get(key);
    if (!before) {
      animations.push(element.animate(
        [{ opacity: 0, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }],
        { duration: 175, delay: 82 + Math.min(entering++ * 14, 42), easing: settleEase, fill: "backwards" },
      ));
      continue;
    }
    const offset = before.top - top;
    const groupChanged = !share && value !== before.value;
    if (Math.abs(offset) > 0.5 || groupChanged) {
      animations.push(element.animate(
        [{ transform: `translateY(${offset}px)`, opacity: groupChanged ? 0.74 : 1 }, { transform: "none", opacity: 1 }],
        { duration: 245, easing: settleEase, fill: "backwards" },
      ));
    }
    if (share && value !== before.value) {
      animations.push(share.animate(
        [{ opacity: 0.28, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }],
        { duration: 190, easing: settleEase },
      ));
    }
  }

  const cancel = () => animations.forEach((animation) => animation.cancel());
  media.addEventListener("change", cancel);
  return () => {
    media.removeEventListener("change", cancel);
    cancel();
  };
}
