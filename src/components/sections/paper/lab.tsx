"use client";

/* eslint-disable @next/next/no-img-element -- Исходный размер и кадрирование лабораторных фото. */
import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { flushSync } from "react-dom";
import {
  capitalize,
  findPlant,
  materialName,
  materials,
  mixes,
  paperAsset,
  plants,
  regionMaterials,
  readPot,
  type Material,
  type Plant,
  type Zone,
} from "@/content/paper/catalog";
import { reachGoal } from "@/lib/metrika";
import glossary from "@/content/paper/lab-glossary.json";
import { JourneyLink } from "./journey-link";
import { decodeLabPhoto, useFirstPaperImages } from "./motion";
import { rectangles } from "./soil-geometry";
import { LabSoilMorph } from "./lab-soil-morph";
import { animateRecipeArrival, captureRecipeLayout, fadeRecipeChanges } from "./lab-recipe-motion";
import { ReadingSections } from "./reading-sections";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  window.addEventListener("zazemli-lab", onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener("popstate", onChange);
    window.removeEventListener("zazemli-lab", onChange);
  };
}

function selectedSlug() {
  const hash = location.hash.slice(1).replace(/^rec-/, "");
  return findPlant(hash)?.slug ?? new URLSearchParams(location.search).get("plant");
}
const initialSlug = () => "monstera";

// The homepage groups the dark areas. The lab handoff identifies the upper
// area as humus and the lower one as peat on these five photos.
const labPlants = plants.map((plant) => {
  const { dark, ...zones } = plant.zones;
  if (!dark) return plant;
  const [humus, peat] = rectangles(dark);
  return { ...plant, zones: { ...zones, humus, peat } };
});

export function PaperLab({ glossary }: { glossary: ReactNode }) {
  const slug = useSyncExternalStore(subscribe, selectedSlug, initialSlug);
  const target = labPlants.find((entry) => entry.slug === slug) ?? labPlants[0];
  const [plant, setPlant] = useState(labPlants[0]);
  useFirstPaperImages("lab", plant.slug);
  const [focused, setFocused] = useState<string>();
  const [loadingPlant, setLoadingPlant] = useState<Plant["slug"]>();
  const selectionRequest = useRef(0);

  function preparePhoto(entry: Plant) {
    if (entry.slug !== target.slug) void decodeLabPhoto(entry.slug).catch(() => {});
  }

  async function choose(entry: Plant) {
    const request = ++selectionRequest.current;
    const loading = entry.slug !== target.slug;
    setLoadingPlant(loading ? entry.slug : undefined);
    if (!loading) return;

    const before = location.href;
    const photo = await decodeLabPhoto(entry.slug).catch(() => null);
    if (request !== selectionRequest.current) return;
    setLoadingPlant(undefined);
    if (!photo || location.href !== before) return;

    const url = new URL(before);
    url.hash = entry.slug;
    if (url.searchParams.has("plant")) url.searchParams.set("plant", entry.slug);
    history.replaceState(history.state, "", url);
    window.dispatchEvent(new Event("zazemli-lab"));
    reachGoal("plant_select", { plant_slug: entry.slug, source: "lab" });
  }

  function focusMaterial(id: Material) {
    const card = document.getElementById(`component-${id}`);
    if (!card) return;
    setFocused(id);
    card.tabIndex = -1;
    card.scrollIntoView({ block: "start" });
    card.focus({ preventScroll: true });
  }

  return (
    <main id="main" className="reading atelier-lab" data-plant={plant.slug} data-current-material={focused}>
      <ReadingSections
        name="Разделы лаборатории"
        plant={plant.slug}
        sections={[
          { id: "lab-plant-label", title: "Выбери растение" },
          { id: "mix-title", title: `Смесь для ${plant.gen}` },
          { id: "glossary-title", title: "Компоненты наших грунтов" },
          { id: "group-foundation-title", title: "Основа и питание" },
          { id: "group-air-title", title: "Воздух у корней" },
          { id: "group-water-title", title: "Влага между поливами" },
          { id: "group-structure-title", title: "Структура и вес" },
        ]}
      />
      <div className="atelier-lab-heading">
        <h1>Лаборатория грунта</h1>
        <a href="#glossary-title" onClick={(event) => {
          event.preventDefault();
          const url = new URL(location.href);
          url.searchParams.set("plant", plant.slug);
          url.hash = "glossary-title";
          history.pushState(history.state, "", url);
          window.dispatchEvent(new Event("zazemli-lab"));
          document.getElementById("glossary-title")?.scrollIntoView();
        }}>Компоненты наших грунтов ↓</a>
      </div>
      <section className="lab-plant-choice" aria-labelledby="lab-plant-label">
        <h2 id="lab-plant-label">Выбери растение</h2>
        <div
          className="lab-plant-picker"
          id="lab-plant-picker"
          role="group"
          aria-labelledby="lab-plant-label"
        >
          {plants.map((entry) => (
            <button
              key={entry.slug}
              type="button"
              data-plant={entry.slug}
              aria-pressed={entry.slug === target.slug}
              aria-busy={loadingPlant === entry.slug || undefined}
              onFocus={() => preparePhoto(entry)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") preparePhoto(entry);
              }}
              onClick={() => void choose(entry)}
            >
              <span className="atelier-plant-label"><img src={paperAsset(`plant-identity/${entry.slug}.svg`)} width={24} height={24} alt="" />{capitalize(entry.name)}</span>
            </button>
          ))}
        </div>
      </section>
      <LabRecipe plant={plant} target={target} onSettled={setPlant} onRead={focusMaterial} />
      {glossary}
    </main>
  );
}

const recipeGroups = glossary.groups.map((group) => ({
  ...group,
  materials: group.cards.map((card) => card.id.replace("component-", "") as Material),
}));

function selectionCopy(plant: Plant, material: Material) {
  return plant.zones[material] ? materials[material][1] : "На фото у этого компонента нет отдельного участка.";
}

function RecipeRows({ plant, current, note, onPick, onRowClick, onRead }: {
  plant: Plant;
  current?: Material;
  note?: Material;
  onPick?: (material: Material) => void;
  onRowClick?: (material: Material, button: HTMLButtonElement) => void;
  onRead?: (material: Material) => void;
}) {
  return recipeGroups.map((group) => {
    const rows = group.materials.filter((material) => material in plant.recipe);
    if (!rows.length) return null;
    return (
      <div className="atelier-recipe-group" key={group.id}>
        <h3 data-recipe-motion={group.id} data-recipe-value={rows.map((material) => `${material}:${plant.recipe[material]}`).join(",")}>
          {group.title}
        </h3>
        <ul>
          {rows.map((material) => {
            const share = plant.recipe[material];
            const label = <><span>{materialName(material)}</span><span data-recipe-share={share}>{share} %</span></>;
            return (
              <li key={material}>
                {onPick ? (
                  <button
                    className="atelier-recipe-line"
                    type="button"
                    data-id={material}
                    data-recipe-motion={material}
                    aria-pressed={current === material}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") onPick(material);
                    }}
                    onFocus={() => onPick(material)}
                    onClick={(event) => onRowClick?.(material, event.currentTarget)}
                  >{label}</button>
                ) : <span className="atelier-recipe-line">{label}</span>}
                {note === material && (
                  <div className="atelier-recipe-note">
                    <p>{selectionCopy(plant, material)}</p>
                    <button type="button" className="atelier-caption-link" onClick={() => onRead?.(material)}>
                      Подробнее о компоненте ↓
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <span className="atelier-recipe-divider" data-recipe-motion={`${group.id}-divider`} aria-hidden="true" />
      </div>
    );
  });
}

function LabRecipe({ plant, target, onRead, onSettled }: {
  plant: Plant;
  target: Plant;
  onRead: (material: Material) => void;
  onSettled: (plant: Plant) => void;
}) {
  const [selection, setSelection] = useState<{ plant: Plant; material: Material | null; inline?: boolean }>();
  const search = useSyncExternalStore(subscribe, () => location.search, () => "");
  const params = new URLSearchParams(search);
  const fromBox = params.get("box") === plant.slug;
  const pot = readPot(params.get("pot"));
  const returnTo = fromBox ? `/collectio/${plant.slug}${pot ? "?pot=" + pot.replace(",", ".") : ""}#boxes` : `/?plant=${plant.slug}#soils`;
  const activeSelection = selection?.plant === plant ? selection : undefined;
  const picked = activeSelection?.material;
  const ingredients = Object.entries(plant.recipe) as [Material, number][];
  const selected = picked && picked in plant.recipe ? picked : ingredients[0][0];
  const zone: Zone | null = picked === null || !plant.zones[selected] ? null : selected;
  const ledger = useRef<HTMLDivElement>(null);
  const previousLayout = useRef<ReturnType<typeof captureRecipeLayout> | null>(null);

  const beginRecipeMotion = useCallback((next: Plant, duration: number) => {
    return fadeRecipeChanges(ledger.current, next, duration);
  }, []);

  const commitRecipe = useCallback((next: Plant, animated: boolean) => {
    previousLayout.current = animated && plant !== next && ledger.current?.animate
      ? captureRecipeLayout(ledger.current)
      : null;
    onSettled(next);
  }, [plant, onSettled]);

  useLayoutEffect(() => {
    const before = previousLayout.current;
    previousLayout.current = null;
    if (!before || !ledger.current) return;
    return animateRecipeArrival(ledger.current, before);
  }, [plant]);

  function pick(material: Material | null) {
    setSelection({ plant, material });
  }

  function pickFromRow(material: Material, button: HTMLButtonElement) {
    if (!matchMedia("(max-width: 700px)").matches) {
      pick(material);
      return;
    }
    const before = button.getBoundingClientRect().top;
    flushSync(() => setSelection({ plant, material, inline: true }));
    if (before >= 0 && before < window.innerHeight) {
      window.scrollBy({ top: button.getBoundingClientRect().top - before, behavior: "instant" });
      button.nextElementSibling?.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }

  function inspect(next: Zone | null) {
    if (!next) {
      pick(null);
      return;
    }
    const [material] = regionMaterials(plant, next);
    if (material) pick(material);
  }

  return (
    <section className="atelier-lab-recipe" aria-labelledby="mix-title">
      {plants.map((entry) => (
        <span key={entry.slug} className="lab-recipe-anchor" id={`rec-${entry.slug}`} aria-hidden="true" />
      ))}
      <div className="atelier-lab-lead">
        <div className="atelier-lab-reserve">
          {plants.map((entry) => (
            <span className="atelier-lab-title atelier-lab-measure" key={entry.slug} aria-hidden="true">Смесь для {entry.gen}</span>
          ))}
          <h2 id="mix-title" className="atelier-lab-title">Смесь для {plant.gen}</h2>
        </div>
        <div className="atelier-lab-reserve">
          {plants.map((entry) => (
            <span className="atelier-lab-purpose atelier-lab-measure" key={entry.slug} aria-hidden="true">{mixes[entry.slug]}</span>
          ))}
          <p id="mix-purpose" className="atelier-lab-purpose">{mixes[plant.slug]}</p>
        </div>
      </div>
      <div className="atelier-lab-spread">
        <figure className="lab-map">
          <LabSoilMorph
            displayed={plant}
            target={target}
            active={zone}
            onInspect={inspect}
            onMorphStart={beginRecipeMotion}
            onSettled={commitRecipe}
          />
          <figcaption className="atelier-lab-caption">
            <div className="atelier-caption-stack" id="material-info" aria-live="polite">
              {ingredients.map(([material, share]) => (
                <div key={material} aria-hidden={selected !== material} data-active={selected === material}>
                  <h3>{materialName(material)} · {share} %</h3>
                  <p>{selectionCopy(plant, material)}</p>
                </div>
              ))}
            </div>
            <button type="button" className="atelier-caption-link" onClick={() => onRead(selected)}>
              Подробнее о компоненте ↓
            </button>
          </figcaption>
        </figure>
        <aside className="atelier-lab-ingredients">
          <div id="lab-list" className="atelier-lab-reserve">
            {plants.map((entry) => (
              <div className="atelier-lab-measure" key={entry.slug} aria-hidden="true"><RecipeRows plant={entry} /></div>
            ))}
            <div ref={ledger}>
              <RecipeRows
                plant={plant}
                current={selected}
                note={activeSelection?.inline ? selected : undefined}
                onPick={pick}
                onRowClick={pickFromRow}
                onRead={onRead}
              />
            </div>
          </div>
          <p>Выбери участок фото или строку состава.</p>
          <div className="atelier-lab-reserve atelier-lab-return">
            {plants.map((entry) => (
              <span className="atelier-lab-product atelier-lab-measure" key={entry.slug} aria-hidden="true">Грунт для {entry.gen} в коллекции <span>→</span></span>
            ))}
            <JourneyLink
              className="atelier-lab-product"
              id="lab-product"
              href={returnTo}
              onClick={() => reachGoal("lab-to-collectio", { plant_slug: plant.slug })}
            >{fromBox ? `Вернуться к боксу для ${plant.gen}` : `Грунт для ${plant.gen} в коллекции`} <span aria-hidden="true">→</span></JourneyLink>
          </div>
        </aside>
      </div>
    </section>
  );
}
