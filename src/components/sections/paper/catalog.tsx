"use client";

/* eslint-disable @next/next/no-img-element -- Оригинальные WebP и точное кадрирование передачи. */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import {
  boxPrice,
  capitalize,
  findPlant,
  materialName,
  offerLink,
  offers,
  paperAsset,
  plantSlugs,
  plants,
  type Format,
  type Offer,
  type Plant,
  type PlantSlug,
  type Material,
} from "@/content/paper/catalog";
import { reachGoal } from "@/lib/metrika";
import { JourneyLink } from "./journey-link";
import { EmailForm, WishDialog } from "./forms";
import { decodeProductPhoto, productPhoto, revealSelectedChip, startPaperTransition, useFirstPaperImages } from "./motion";
import { DiarySpread } from "./diary-spread";

const launchPlants = new Set(["monstera", "ficus", "zamioculcas"]);
const catalogPlants = [
  ...plants.filter((plant) => launchPlants.has(plant.slug)),
  ...plants.filter((plant) => !launchPlants.has(plant.slug)),
];

const locationChanged = "zazemli-location";
const catalogAnchors = new Set(["#collectio", "#formats", "#boxes", "#soils"]);

function subscribeLocation(onChange: () => void) {
  const events = ["hashchange", "popstate", locationChanged];
  events.forEach((event) => window.addEventListener(event, onChange));
  return () =>
    events.forEach((event) => window.removeEventListener(event, onChange));
}

const getLocation = () => window.location.href;
const rubles = new Intl.NumberFormat("ru-RU");
type CatalogChoice = { from: string; plant: Plant; format: Format };
type ProductRouter = Pick<ReturnType<typeof useRouter>, "push" | "prefetch">;

function openProduct(router: ProductRouter, href: string, slug: PlantSlug) {
  return new Promise<void>((resolve) => {
    const done = () => {
      observer.disconnect();
      window.clearTimeout(timeout);
      resolve();
    };
    const observer = new MutationObserver(() => {
      if (document.getElementById("formats")?.dataset.plant === slug) done();
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    const timeout = window.setTimeout(done, 1000);
    router.push(href, { scroll: false });
  });
}

export function PaperProductCatalog({ initial }: { initial: PlantSlug }) {
  const router = useRouter();
  return <PaperCatalog initial={initial} productRouter={router} />;
}

export function PaperCatalog({
  initial = "monstera",
  productRouter,
}: {
  initial?: PlantSlug;
  productRouter?: ProductRouter;
}) {
  const productPage = Boolean(productRouter);
  const htmlPath = productPage ? `/collectio/${initial}` : "/";
  const currentHref = useSyncExternalStore(subscribeLocation, getLocation, () => htmlPath);
  const url = new URL(currentHref, "https://zazemli.com");
  const interactive = currentHref !== htmlPath;
  const plant =
    findPlant(productPage ? initial : url.searchParams.get("plant")) ??
    plants[0];
  const format: Format = url.hash === "#soils" ? "soil" : "box";
  useFirstPaperImages("catalog", plant.slug, format);
  const title = useRef<HTMLHeadingElement>(null);
  const catalog = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const pendingChoice = useRef<CatalogChoice | null>(null);
  const transitionFinished = useRef<Promise<void> | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    revealSelectedChip(track.current);
  }, [plant.slug]);

  useEffect(() => {
    function handleJump(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor = (
        event.target as Element | null
      )?.closest<HTMLAnchorElement>("a[href^='#']");
      if (!anchor || !catalogAnchors.has(anchor.hash)) return;
      event.preventDefault();
      const next = new URL(location.href);
      const oldFormat = next.hash === "#soils" ? "soil" : "box";
      next.hash = anchor.hash;
      const newFormat = next.hash === "#soils" ? "soil" : "box";
      if (next.href !== location.href) history.pushState(null, "", next);
      window.dispatchEvent(new Event(locationChanged));
      catalog.current?.scrollIntoView({ block: "start" });
      title.current?.focus({ preventScroll: true });
      if (oldFormat !== newFormat) {
        reachGoal("format_select", {
          plant_slug:
            findPlant(next.searchParams.get("plant"))?.slug ?? initial,
          format: newFormat,
          source: "navigation",
        });
      }
    }
    document.addEventListener("click", handleJump);
    return () => document.removeEventListener("click", handleJump);
  }, [initial]);

  function chooseCatalog(
    entry: Plant,
    nextFormat: Format,
    source: "catalog" | "waitlist",
  ) {
    const from = location.href;
    const choice = { from, plant: entry, format: nextFormat };
    const changesPlant = entry.slug !== plant.slug;
    const changesFormat = nextFormat !== format;
    pendingChoice.current = choice;
    if (!changesPlant && !changesFormat) {
      pendingChoice.current = null;
      return;
    }
    const isLatest = () =>
      pendingChoice.current === choice && location.href === from;
    const next = new URL(from);
    if (changesPlant) {
      if (productRouter) {
        next.pathname = `/collectio/${entry.slug}`;
        next.searchParams.delete("plant");
      } else {
        next.searchParams.set("plant", entry.slug);
      }
    }
    if (changesFormat) next.hash = nextFormat === "box" ? "boxes" : "soils";
    const productHref = productRouter && changesPlant
      ? `${next.pathname}${next.search}${next.hash}`
      : undefined;
    if (productHref) productRouter?.prefetch(productHref);
    const commit = () => {
      if (!isLatest()) return;
      pendingChoice.current = null;
      if (changesPlant) {
        reachGoal("plant_select", { plant_slug: entry.slug, source });
      }
      if (changesFormat) {
        reachGoal("format_select", {
          plant_slug: entry.slug,
          format: nextFormat,
          source: "catalog",
        });
      }
      if (productRouter && productHref) return openProduct(productRouter, productHref, entry.slug);
      if (changesFormat) {
        history.pushState(null, "", next);
      } else {
        history.replaceState(history.state, "", next);
      }
      window.dispatchEvent(new Event(locationChanged));
    };

    void decodeProductPhoto(entry.slug, nextFormat).then(async () => {
      await transitionFinished.current;
      if (!isLatest()) return;
      const update = async () => {
        if (!isLatest()) return;
        if (productHref) await commit();
        else flushSync(commit);
        const painted = document.getElementById("formats")?.querySelector<HTMLImageElement>(
          nextFormat === "box" ? ".direct-box-shot.is-current" : "#soil-pouch",
        );
        await painted?.decode().catch(() => {});
      };
      transitionFinished.current = startPaperTransition(update);
    }, async () => {
      await transitionFinished.current;
      if (isLatest()) void commit();
    });
  }

  function choosePlant(entry: Plant, source: "catalog" | "waitlist") {
    const queued = pendingChoice.current;
    chooseCatalog(
      entry,
      queued?.from === location.href ? queued.format : format,
      source,
    );
  }

  function chooseFormat(next: Format) {
    const queued = pendingChoice.current;
    chooseCatalog(
      queued?.from === location.href ? queued.plant : plant,
      next,
      "catalog",
    );
  }

  function findKnown(name: string) {
    const normalize = (value: string) =>
      value.toLocaleLowerCase("ru").replaceAll("ё", "е");
    const entry = plants.find(
      (candidate) => normalize(candidate.name) === normalize(name),
    );
    if (entry) choosePlant(entry, "waitlist");
    return !!entry;
  }

  function closeRequest() {
    setRequestOpen(false);
    opener.current?.focus({ preventScroll: true });
  }

  const Heading = productPage ? "h1" : "h3";
  const isBox = format === "box";
  return (
    <section
      id="formats"
      data-plant={plant.slug}
      className={productPage ? "direct-catalog atelier-catalog" : "direct-catalog direct-catalog-home atelier-catalog"}
      aria-labelledby="formats-title"
      ref={catalog}
    >
      {["collectio", "boxes", "soils"].map((id) => (
        <span
          className="direct-catalog-anchor"
          id={id}
          key={id}
          aria-hidden="true"
        />
      ))}
      <h2 id="formats-title" tabIndex={-1} ref={title}>
        Соберём землю под твоё растение
      </h2>
      <div
        className="direct-chips"
        role="group"
        aria-labelledby="formats-title"
        ref={track}
      >
        {catalogPlants.map((entry) => (
          <button
            key={entry.slug}
            type="button"
            data-slug={entry.slug}
            disabled={!interactive}
            aria-pressed={entry.slug === plant.slug}
            onClick={() => choosePlant(entry, "catalog")}
          >
            <span className="atelier-plant-label"><img src={paperAsset(`plant-identity/${entry.slug}.svg`)} width={24} height={24} alt="" />{capitalize(entry.name)}</span>
          </button>
        ))}
        <button ref={opener} className="atelier-request-link" type="button" disabled={!interactive} aria-haspopup="dialog" aria-expanded={requestOpen} onClick={() => setRequestOpen(true)}>
          Нет твоего растения?
        </button>
      </div>
      <section
        className="direct-product"
        aria-labelledby="direct-product-title"
      >
        <div
          className="direct-formats"
          role="group"
          aria-label="Формат покупки"
        >
          <button
            type="button"
            disabled={!interactive}
            aria-pressed={isBox}
            onClick={() => chooseFormat("box")}
          >
            Бокс для пересадки
          </button>
          <button
            type="button"
            disabled={!interactive}
            aria-pressed={!isBox}
            onClick={() => chooseFormat("soil")}
          >
            Только грунт
          </button>
        </div>
        <div className="atelier-product-heading">
          <p className="atelier-edition">Collectio · N°{String(plantSlugs.indexOf(plant.slug) + 1).padStart(3, "0")}</p>
          <Heading className="direct-product-title" id="direct-product-title">
            {isBox ? "Бокс" : "Грунт"} для {plant.gen}
          </Heading>
          <img className="atelier-plant-mark" src={paperAsset(`plant-identity/${plant.slug}.svg`)} width={44} height={44} alt="" />
        </div>
        <ProductPhotos key={plant.slug} plant={plant} isBox={isBox} interactive={interactive} />
        <div className="direct-product-copy">
          <p className="atelier-box-summary" hidden={!isBox}>{describeBox(plant)}</p>
          <p id="soil-description" hidden={isBox}>
            {plant.leaflet}
          </p>
          <Purchase
            key={`${plant.slug}:${format}`}
            plant={plant}
            format={format}
          />
          <div className="direct-kit-slot">
            <a href="#soil-title">Состав грунта ↓</a>
            <a className="direct-kit-link" href="#kit-legend" hidden={!isBox}>
              Что входит в бокс ↓
            </a>
          </div>
        </div>
      </section>
      <div className="direct-details">
        <Recipe key={plant.slug} plant={plant} />
        <Kit plant={plant} />
      </div>
      {requestOpen && (
        <WishDialog
          onFind={findKnown}
          onDismiss={closeRequest}
        />
      )}
    </section>
  );
}

function describeBox(plant: Plant) {
  if (plant.slug === "ficus") return "Смешали 9 компонентов грунта.\nОтмерили крупный дренаж.\nРасписали уход по сезонам.";
  if (plant.slug !== "monstera" && plant.slug !== "zamioculcas") {
    return "Грунт, дренаж, принадлежности и дневник ухода на год.";
  }
  const count = Object.values(plant.recipe).filter((share) => share > 0).length;
  return `Смешали ${count} компонентов грунта.\nОтмерили керамзит для дренажа.\nВ дневнике расписали уход по сезонам.`;
}

function ProductPhotos({
  plant,
  isBox,
  interactive,
}: {
  plant: Plant;
  isBox: boolean;
  interactive: boolean;
}) {
  const [photo, setPhoto] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const shots = useRef<(HTMLImageElement | null)[]>([]);
  const lastRequest = useRef(0);

  const showPhoto = useCallback(async (index: number) => {
    const request = ++lastRequest.current;
    const next = shots.current[index];
    const frame = frameRef.current;
    if (!next || !frame || frame.hidden) return false;
    if (!next.complete) next.loading = "eager";
    try {
      await next.decode();
    } catch {
      return false;
    }
    if (
      request !== lastRequest.current ||
      !next.isConnected ||
      frame.hidden
    ) {
      return false;
    }
    setPhoto(index);
    return true;
  }, []);

  const boxImages: { src: string; srcSet?: string; sizes?: string; alt: string }[] = [
    {
      ...productPhoto(plant.slug, "box"),
      alt: `Открытый бокс для пересадки ${plant.gen}`,
    },
    {
      src: paperAsset(`box-photo/${plant.slug}.webp`),
      alt: `Грунт для ${plant.gen} и керамзит для дренажа`,
    },
  ];
  return (
    <div id="product-photo" className={isBox ? "direct-photo" : "direct-photo direct-photo-soil"}>
      <div className="direct-photo-window">
        <div className="direct-photo-frame" ref={frameRef} hidden={!isBox}>
          {boxImages.map((item, index) => (
            <img
              key={item.src}
              ref={(element) => {
                shots.current[index] = element;
              }}
              className={
                photo === index ? "direct-box-shot is-current" : "direct-box-shot"
              }
              src={item.src}
              srcSet={item.srcSet}
              sizes={item.sizes}
              alt={item.alt}
              aria-hidden={photo !== index}
              loading={index === 0 ? "eager" : "lazy"}
            />
          ))}
        </div>
        <img
          id="soil-pouch"
          {...productPhoto(plant.slug, "soil")}
          alt={`Пачка грунта для ${plant.gen} и горсть смеси`}
          hidden={isBox}
          loading={isBox ? "lazy" : "eager"}
        />
      </div>
      <div
        className="direct-photo-controls"
        data-photo={photo}
        role="group"
        aria-label="Фотографии бокса"
        hidden={!isBox}
      >
        {["Открытый бокс", "Грунт и дренаж"].map((label, index) => (
          <button
            key={label}
            type="button"
            disabled={!interactive}
            aria-pressed={photo === index}
            onClick={() => void showPhoto(index)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

const potDiameters: Record<string, string> = { "1,2": "12–13", "2,2": "15–16", "3,5": "18–21" };

function Purchase({ plant, format }: { plant: Plant; format: Format }) {
  const isBox = format === "box";
  const availableOffers = offers.filter(
    (offer) => offer.plant === plant.slug && offer.format === format,
  );
  const [selection, setSelection] = useState<string>();
  const selected =
    availableOffers.find((offer) => offer.id === selection) ??
    (isBox
      ? plant.volume
          .flatMap((volume) =>
            availableOffers.filter((offer) => offer.potVolume === volume),
          )
          .find(offerLink)
      : availableOffers.find(offerLink));
  const link = offerLink(selected);

  function select(offer: Offer) {
    if (offer.id === selected?.id) return;
    setSelection(offer.id);
    reachGoal("offer_select", {
      plant_slug: plant.slug,
      format,
      offer_id: offer.id,
      source: "catalog",
    });
  }

  return (
    <>
      {isBox && (
        <div
          className="direct-box-size"
          style={{ "--volume-count": plant.volume.length } as CSSProperties}
        >
          <p className="box-price-heading" id="box-price-heading">
            Объём нового горшка
          </p>
          <dl className="box-pair-grid" aria-labelledby="box-price-heading" aria-describedby="pot-measure-hint">
            {plant.volume.map((volume) => {
              const offer = availableOffers.find(
                (entry) => entry.potVolume === volume,
              );
              const price =
                rubles.format(offer?.priceRub ?? boxPrice[volume]) + "\u00a0₽";
              return (
                <div className="box-price-pair" key={volume}>
                  <dt>
                    {volume}&nbsp;л
                    {potDiameters[volume] && <span className="pot-diameter">Ø≈{potDiameters[volume]} см</span>}
                  </dt>
                  <dd>
                    {offer && offerLink(offer) ? (
                      <button
                        className="paper-offer"
                        type="button"
                        aria-label={`Горшок ${volume} л, ${price}`}
                        aria-pressed={selected?.id === offer.id}
                        onClick={() => select(offer)}
                      >
                        {price}
                      </button>
                    ) : (
                      price
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
          <p className="pot-measure-hint" id="pot-measure-hint">
            Измерь горшок по верхнему краю. У горшков одного диаметра объём может различаться.
          </p>
        </div>
      )}
      <div className="purchase" id={isBox ? "box-purchase" : "soil-purchase"}>
        {!isBox && selected && (
          <p id="pouch-volume">Объём пачки · {selected.packageVolume}</p>
        )}
        {!isBox && !selected && plant.slug === "monstera" && (
          <p id="pouch-volume">Объём пачки · 2,2 л</p>
        )}
        {!isBox && availableOffers.length > 1 && (
          <div
            className="direct-photo-controls"
            role="group"
            aria-label="Фасовка грунта"
          >
            {availableOffers.map((offer) => (
              <button
                key={offer.id}
                type="button"
                disabled={!offerLink(offer)}
                aria-pressed={selected?.id === offer.id}
                onClick={() => select(offer)}
              >
                {offer.packageVolume}
              </button>
            ))}
          </div>
        )}
        {link && selected ? (
          <a
            className="buy-action"
            href={link}
            aria-label={`Купить ${isBox ? "бокс" : "грунт"} для ${plant.gen} на Ozon`}
            onClick={() =>
              reachGoal("ozon-click", {
                plant_slug: plant.slug,
                format,
                offer_id: selected.id,
                source: "catalog",
              })
            }
          >
            <span className="purchase-caption">
              Купить на Ozon
              <span className="purchase-arrow" aria-hidden="true">
                {" "}
                ↗
              </span>
            </span>
          </a>
        ) : (
          <ProductWaitlist plant={plant} format={format} />
        )}
      </div>
    </>
  );
}

function ProductWaitlist({ plant, format }: { plant: Plant; format: Format }) {
  const title = `${format === "box" ? "бокс" : "грунт"} для ${plant.gen}`;
  return (
    <div className="atelier-product-waitlist">
      <span className="atelier-stock" role="link" aria-disabled="true">Скоро на Ozon</span>
      <p className="atelier-stock-intro">Оставь почту — напишем, когда {title} появится на Ozon.</p>
      <EmailForm key={`${plant.slug}-${format}`} purpose="waitlist" product={{ slug: plant.slug, format, gen: plant.gen }} />
    </div>
  );
}

const recipeOrder = ["peat", "acid", "bark", "coconut", "moss", "humus", "biochar", "zeolite", "diatom", "foam", "sand"] satisfies Material[];

function Recipe({ plant }: { plant: Plant }) {
  return (
    <section className="direct-soil atelier-recipe" aria-labelledby="soil-title">
      <h2 id="soil-title">Состав грунта для {plant.gen}</h2>
      <div className="atelier-recipe-body">
        <ul className="direct-recipe" id="direct-recipe" aria-label="Компоненты и доли по объёму">
          {recipeOrder.filter((key) => key in plant.recipe).map((key) => (
            <li key={key} className="atelier-recipe-row" data-material={key}>
              <img src={paperAsset(`macro-${key}.webp`)} width={48} height={48} alt="" loading="lazy" />
              <span>{key === "zeolite" ? "Цеолит" : materialName(key)}</span>
              <strong>{plant.recipe[key]}%</strong>
            </li>
          ))}
        </ul>
        <JourneyLink href={`/lab#rec-${plant.slug}`} className="atelier-recipe-link">Рассмотреть состав в лаборатории →</JourneyLink>
      </div>
    </section>
  );
}

const kitParts = [
  { key: "mix", name: "Грунт", photo: null, text: null },
  { key: "drain", name: "Дренаж", photo: "clay", text: "Керамзит для нижнего слоя в горшке. В боксе он лежит в отдельном пакете." },
  { key: "envelope", name: "Перчатки", photo: "gloves", text: "Перчатки для работы с грунтом." },
  { key: "sticks", name: "Палочки для корней", photo: "sticks", text: "Две деревянные палочки, чтобы бережно распутать корни и распределить грунт между ними." },
  { key: "charcoal", name: "Угольная пудра", photo: "charcoal", text: "Если при пересадке пришлось подрезать корень, пудрой можно присыпать срез." },
  { key: "powder", name: "Корневин", photo: "kornevin", text: "Средство для корнеобразования. Способ применения указан на упаковке." },
  { key: "diary", name: "Дневник", photo: null, text: null },
] as const;

function Kit({ plant }: { plant: Plant }) {
  const feminine = plant.slug === "monstera" || plant.slug === "aglaonema";
  const owner = `${feminine ? "твоей" : "твоего"} ${plant.gen}`;
  return (
    <section id="catalog-kit" className="direct-kit atelier-kit" aria-labelledby="kit-legend">
      <h2 id="kit-legend">Что входит в бокс</h2>
      <ul className="atelier-kit-list">
        {kitParts.map((part) => {
          const image = part.photo ?? (part.key === "mix" ? `soil-${plant.slug}` : `diary-${plant.slug}`);
          const text = part.text ?? (part.key === "mix"
            ? `Готовая питательная земля для ${owner}.`
            : `Дневник для ${owner} на год. Мы собрали рекомендации по уходу именно за ${feminine ? "ней" : "ним"}, опираясь на исследования и руководства по выращиванию.`);
          return (
            <li key={part.key} data-component={part.key} className="atelier-kit-item">
              <div className="atelier-kit-photo">
                <img src={paperAsset(`box-grid/${image}.webp`)} width={440} height={320} alt="" loading="lazy" />
              </div>
              <div className="atelier-kit-copy">
                <h3>{part.name}</h3>
                <p>{text}</p>
              </div>
              {part.key === "diary" && <DiarySpread key={plant.slug} plant={plant} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
