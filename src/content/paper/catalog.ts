import { buildOzonUrl } from "@/lib/utm";
import rows from "./plants.json";
import library from "./materials.json";

export const plantSlugs = [
  "monstera",
  "ficus",
  "anthurium",
  "aglaonema",
  "spathiphyllum",
  "zamioculcas",
  "epipremnum",
] as const;

export type PlantSlug = (typeof plantSlugs)[number];
export type Format = "box" | "soil";
export type Material = keyof typeof library.materials;
export type Zone = Material | "dark";
export type Rectangle = [number, number, number, number];

export type Plant = {
  slug: PlantSlug;
  name: string;
  gen: string;
  volume: string[];
  feature: string;
  leaflet: string;
  recipe: Partial<Record<Material, number>>;
  zones: Partial<Record<Zone, Rectangle | Rectangle[]>>;
};

export const plants = rows as Plant[];
export const materials = library.materials;
export const mixes = library.mixes;
export const silhouette = library.clip;

export function findPlant(slug: string | null | undefined) {
  return plants.find((plant) => plant.slug === slug);
}

export function materialName(material: Material) {
  return materials[material][0];
}

export function regionMaterials(plant: Plant, zone: Zone | null): Material[] {
  if (!zone) return [];
  if (zone !== "dark") return [zone];
  return (["peat", "acid", "humus"] as const).filter(
    (key) => plant.recipe[key] && !plant.zones[key],
  );
}

export function firstRegion(plant: Plant) {
  return (
    (Object.keys(plant.zones) as Zone[]).find((zone) => zone !== "dark") ?? null
  );
}

export const boxPrice: Readonly<Record<string, number>> = {
  "1,2": 1990,
  "2,2": 2390,
  "3,5": 2890,
};

export function paperAsset(path: string) {
  return `/warm-paper/assets/${path}`;
}

export function capitalize(value: string) {
  return value[0].toLocaleUpperCase("ru") + value.slice(1);
}

export type Offer = {
  id: string;
  plant: PlantSlug;
  format: Format;
  potVolume?: string;
  packageVolume?: string;
  priceRub: number;
  url: string;
  inStock: boolean;
  checkedAt: string;
};

// Объём нового горшка сверяем с заголовком и обложкой конкретной карточки Ozon.
export const potDiameters = { "1,2": "12–13", "2,2": "15–16", "3,5": "18–21" } as const;

export function readPot(value: string | null) {
  const volume = value?.replace(".", ",");
  return volume && Object.hasOwn(potDiameters, volume) ? volume : undefined;
}

function boxOffer(plant: PlantSlug, potVolume: keyof typeof potDiameters, url: string): Offer {
  return {
    id: `${plant}-box-${potVolume.replace(",", "-")}`,
    plant, format: "box", potVolume, priceRub: boxPrice[potVolume], url,
    inStock: true, checkedAt: "2026-12-25",
  };
}

// Первым идёт размер, выбранный при прямом входе без параметра pot.
export const offers: readonly Offer[] = [
  boxOffer("monstera", "2,2", "https://www.ozon.ru/product/zazemli-monsteru-nabor-dlya-peresadki-v-gorshok-na-2-2-l-produmano-vse-ot-peresadki-do-zaboty-na-6576210168/"),
  boxOffer("monstera", "3,5", "https://www.ozon.ru/product/zazemli-monsteru-nabor-dlya-peresadki-v-gorshok-na-3-5-l-produmano-vse-ot-peresadki-do-zaboty-na-6576177527/"),
  boxOffer("ficus", "3,5", "https://www.ozon.ru/product/zazemli-fikus-nabor-dlya-peresadki-v-gorshok-na-3-5-l-produmano-vse-ot-peresadki-do-zaboty-na-6576052793/"),
  boxOffer("ficus", "2,2", "https://www.ozon.ru/product/zazemli-fikus-nabor-dlya-peresadki-v-gorshok-na-2-2-l-produmano-vse-ot-peresadki-do-zaboty-na-6574930895/"),
  boxOffer("zamioculcas", "2,2", "https://www.ozon.ru/product/zazemli-zamiokulkas-nabor-dlya-peresadki-v-gorshok-na-2-2-l-produmano-vse-ot-peresadki-do-zaboty-na-6576323190/"),
  boxOffer("zamioculcas", "1,2", "https://www.ozon.ru/product/zazemli-zamiokulkas-nabor-dlya-peresadki-v-gorshok-na-1-2-l-produmano-vse-ot-peresadki-do-zaboty-na-6576350630/"),
  boxOffer("zamioculcas", "3,5", "https://www.ozon.ru/product/zazemli-zamiokulkas-nabor-dlya-peresadki-v-gorshok-na-3-5-l-produmano-vse-ot-peresadki-do-zaboty-na-6576294124/"),
];

export function offerLink(offer: Offer | undefined) {
  if (!offer?.inStock) return undefined;
  let url: URL;
  try {
    url = new URL(offer.url);
  } catch {
    return undefined;
  }
  if (
    url.protocol !== "https:" ||
    !["ozon.ru", "www.ozon.ru"].includes(url.hostname) ||
    !url.pathname.startsWith("/product/")
  )
    return undefined;
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_campaign", "zazemli");
  const skuNumber = String(plantSlugs.indexOf(offer.plant) + 1).padStart(3, "0");
  return buildOzonUrl(url.href, { skuNumber: `N°${skuNumber}` });
}
