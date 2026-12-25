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
  readPot,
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
import { BoxSheet, PotGuide, UnpackBox, ZoomImage, diameter, kitContents, priceText } from "./box-tools";
import { DiarySpread } from "./diary-spread";

const launchPlants = new Set(offers.filter(offer => offer.format === "box" && offerLink(offer)).map(offer => offer.plant));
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
  const pot = readPot(url.searchParams.get("pot"));
  const [picker, setPicker] = useState(false);
  const pickerButton = useRef<HTMLButtonElement>(null);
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
    const section = catalog.current;
    if (!section || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      section.dataset.shopping = String(entry.isIntersecting);
    }, { rootMargin: "-100px 0px -250px" });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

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
    (opener.current?.offsetWidth ? opener : pickerButton).current?.focus({ preventScroll: true });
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
        Выбери своё растение
      </h2>
      <div className="plant-selection">
        <button className="plant-picker" ref={pickerButton} aria-label="Выбрать растение" type="button" aria-haspopup="dialog" disabled={!interactive} onClick={() => setPicker(true)}>
          {productPage ? (
            <>
              <span>Сменить растение</span>
              <img src={paperAsset(`plant-identity/${plant.slug}.svg`)} width={23} height={23} alt=""/>
              {capitalize(plant.name)}
            </>
          ) : "Все"}
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg>
        </button>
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
              {!launchPlants.has(entry.slug) && <small className="plant-soon" aria-hidden="true">Скоро</small>}
            </button>
          ))}
          <button ref={opener} className="atelier-request-link" type="button" disabled={!interactive} aria-haspopup="dialog" aria-expanded={requestOpen} onClick={() => setRequestOpen(true)}>
            Нет твоего растения?
          </button>
        </div>
      </div>
      {picker && (
        <BoxSheet title="Какое растение?" onClose={() => setPicker(false)}>
          <form method="dialog" className="plant-list">
            {catalogPlants.map(entry => (
              <button type="submit" key={entry.slug} aria-pressed={plant.slug === entry.slug} onClick={() => choosePlant(entry, "catalog")}>
                <img src={paperAsset(`plant-identity/${entry.slug}.svg`)} width={32} height={32} alt="" />
                {capitalize(entry.name)}
                <small>{isBox && launchPlants.has(entry.slug) ? entry.volume.join(" / ") + " л" : "Скоро"}</small>
              </button>
            ))}
            <button type="submit" onClick={() => setRequestOpen(true)}>Нет твоего растения?</button>
          </form>
        </BoxSheet>
      )}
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
            Только грунт <small aria-hidden="true" className="soil-soon">Скоро</small>
          </button>
        </div>
        <div className="atelier-product-heading">
          <p className="atelier-edition">Collectio · N°{String(plantSlugs.indexOf(plant.slug) + 1).padStart(3, "0")}</p>
          <Heading className="direct-product-title" id="direct-product-title">
            {isBox ? "Бокс" : "Грунт"} для {plant.gen}
          </Heading>
          <p className="product-intro">{isBox
            ? "Грунт, дренаж, принадлежности для пересадки и дневник на год."
            : `Пачка грунта${plant.slug === "monstera" ? " 2,2 л" : ""}. Оставь почту — напишем, когда появится на Ozon.`}</p>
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
            pot={pot}
            interactive={interactive}
          />
          {!isBox && launchPlants.has(plant.slug) && (
            <button className="box-text-button soil-alternative" type="button" onClick={() => chooseFormat("box")}>Посмотреть бокс с этой смесью →</button>
          )}
          <div className="direct-kit-slot">
            <a href="#soil-title">Состав грунта ↓</a>
            <a className="direct-kit-link" href="#kit-legend" hidden={!isBox}>
              Что входит в бокс ↓
            </a>
          </div>
          {isBox && launchPlants.has(plant.slug) && <small className="box-hint">Горшок и растение в комплект не входят. Итоговая цена и доставка — на Ozon.</small>}
        </div>
      </section>
      <div className="direct-details">
        <Recipe key={plant.slug} plant={plant} fromBox={isBox} pot={pot} />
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
  const [sheet, setSheet] = useState<"photo" | "kit">();
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const lastSwipe = useRef(-Infinity);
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
      {isBox && (
        <>
          <button
            className="box-expand"
            type="button"
            aria-label="Рассмотреть фото"
            aria-haspopup="dialog"
            disabled={!interactive}
            onPointerDown={event => {
              if (event.isPrimary) {
                event.currentTarget.setPointerCapture(event.pointerId);
                swipe.current = { x: event.clientX, y: event.clientY };
              }
            }}
            onPointerCancel={() => { swipe.current = null; }}
            onPointerUp={event => {
              const start = swipe.current;
              swipe.current = null;
              const dx = start ? Math.abs(event.clientX - start.x) : 0;
              if (start && dx > 32 && dx > Math.abs(event.clientY - start.y)) {
                lastSwipe.current = performance.now();
                void showPhoto(1 - photo);
              }
            }}
            onClick={event => {
              if (!event.detail || performance.now() - lastSwipe.current > 350) setSheet("photo");
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>
            </svg>
          </button>
          <button type="button" className="box-unpack" aria-haspopup="dialog" disabled={!interactive} onClick={() => setSheet("kit")}>
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
              <path d="m2 8 6-3 4 2 4-2 6 3-4 4 4 3-6 3-4-3-4 3-6-3 4-3ZM6 12l6-3 6 3-6 3ZM6 17v2l6 3 6-3v-2m-6-2v7"/>
            </svg>
            Что внутри
          </button>
          {sheet && (
            <BoxSheet title={sheet === "kit" ? "Что входит в бокс" : `Бокс для ${plant.gen}`} onClose={() => setSheet(undefined)}>
              {sheet === "kit" ? <UnpackBox plant={plant} /> : (
                <>
                  <ZoomImage
                    key={photo}
                    src={photo ? boxImages[1].src : paperAsset(`box-print/box-${plant.slug}-1500.webp`)}
                    alt={boxImages[photo].alt}
                  />
                  <p className="box-hint">Нажми на фото, чтобы изменить масштаб.</p>
                  <button type="button" className="box-text-button" onClick={() => void showPhoto(1 - photo)}>
                    {photo ? "Открытый бокс" : "Грунт и дренаж"} →
                  </button>
                </>
              )}
            </BoxSheet>
          )}
        </>
      )}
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
            aria-label={label}
            aria-pressed={photo === index}
            onClick={() => void showPhoto(index)}
          >
            <img src={boxImages[index].src} srcSet={boxImages[index].srcSet} sizes={boxImages[index].sizes} width={48} height={54} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  );
}

function Purchase({ plant, format, pot, interactive }: {
  plant: Plant;
  format: Format;
  pot?: string;
  interactive: boolean;
}) {
  const isBox = format === "box";
  const available = offers.filter(offer =>
    offer.plant === plant.slug && offer.format === format && offerLink(offer),
  );
  const [pack, setPack] = useState<string>();
  const [guide, setGuide] = useState(false);
  const selected = isBox && pot
    ? available.find(offer => offer.potVolume === pot)
    : available.find(offer => offer.id === pack) ?? available[0];
  const link = offerLink(selected);
  const selectedIndex = plant.volume.findIndex(volume => volume === selected?.potVolume);

  function select(offer: Offer) {
    if (offer.potVolume) {
      // Не теряем осознанный выбор при смене растения, формата или возврате из лаборатории.
      const next = new URL(location.href);
      next.searchParams.set("pot", offer.potVolume.replace(",", "."));
      if (next.href !== location.href) {
        history.replaceState(history.state, "", next);
        window.dispatchEvent(new Event(locationChanged));
      }
    } else {
      setPack(offer.id);
    }
    if (offer.id !== selected?.id) reachGoal("offer_select", {
      plant_slug: plant.slug, format, offer_id: offer.id, source: "catalog",
    });
  }

  return (
    <>
      {isBox && (
        <div className="direct-box-size" style={{ "--volume-count": plant.volume.length } as CSSProperties}>
          <div className="pot-heading">
            <p className="box-price-heading" id="box-price-heading">Объём нового горшка</p>
            {available.length > 0 && (
              <button type="button" className="box-text-button" disabled={!interactive} aria-haspopup="dialog" onClick={() => setGuide(true)}>Как выбрать</button>
            )}
          </div>
          {pot && !selected && available.length > 0 && (
            <p className="pot-warning" role="status">Для {plant.gen} пока нет бокса на {pot} л. Проверь объём нового горшка.</p>
          )}
          <div className="box-pair-grid pot-options" role="group" aria-labelledby="box-price-heading">
            {selectedIndex >= 0 && <span aria-hidden="true" className="pot-marker" style={{ "--index": selectedIndex } as CSSProperties} />}
            {plant.volume.map(volume => {
              const offer = available.find(entry => entry.potVolume === volume);
              const price = priceText(offer?.priceRub ?? boxPrice[volume]);
              return (
                <button
                  key={volume}
                  type="button"
                  className="box-price-pair pot-choice"
                  aria-label={`Горшок ${volume} л, диаметр примерно ${diameter(volume)} см, ${price}${offer ? "" : ", скоро"}`}
                  aria-pressed={selected?.potVolume === volume}
                  disabled={!offer || !interactive}
                  onClick={() => offer && select(offer)}
                >
                  <strong>{volume} л</strong>
                  <small>Ø ≈ {diameter(volume)} см</small>
                  <span className="pot-price">{price}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="purchase" id={isBox ? "box-purchase" : "soil-purchase"}>
        {!isBox && (selected?.packageVolume || plant.slug === "monstera") && (
          <p id="pouch-volume">Объём пачки · {selected?.packageVolume ?? "2,2 л"}</p>
        )}
        {!isBox && available.length > 1 && (
          <div className="direct-photo-controls" role="group" aria-label="Фасовка грунта">
            {available.map(offer => (
              <button key={offer.id} type="button" aria-pressed={selected?.id === offer.id} onClick={() => select(offer)}>
                {offer.packageVolume}
              </button>
            ))}
          </div>
        )}
        {link && selected ? (
          <div className="box-buy-bar">
            <div className="box-cost" aria-live="polite" aria-atomic="true">
              <strong key={selected.id}>{priceText(selected.priceRub)}</strong>
              <small>Цена на сайте</small>
            </div>
            <a className="buy-action" href={link}
              aria-label={`Купить ${isBox ? "бокс" : "грунт"} для ${plant.gen} на Ozon`}
              aria-describedby={isBox ? "active-pot" : undefined}
              onClick={() => reachGoal("ozon-click", {
                plant_slug: plant.slug, format, offer_id: selected.id, source: "catalog",
              })}
            >
              <span className="purchase-caption">
                На Ozon{selected.potVolume && <span id="active-pot"> · {selected.potVolume} л</span>}
                <span className="purchase-arrow" aria-hidden="true"> ↗</span>
              </span>
            </a>
          </div>
        ) : available.length ? (
          <button type="button" className="box-confirm" onClick={() => setGuide(true)}>Выбрать объём</button>
        ) : (
          <ProductWaitlist plant={plant} format={format} />
        )}
      </div>
      {guide && (
        <BoxSheet title="Как выбрать объём" onClose={() => setGuide(false)}>
          <PotGuide
            options={available.slice().sort((a, b) => plant.volume.indexOf(a.potVolume!) - plant.volume.indexOf(b.potVolume!))}
            selected={selected}
            onSelect={select}
          />
        </BoxSheet>
      )}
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

function Recipe({ plant, fromBox, pot }: { plant: Plant; fromBox: boolean; pot?: string }) {
  const origin = fromBox ? `?box=${plant.slug}${pot ? "&pot=" + pot.replace(",", ".") : ""}` : "";
  return (
    <section className="direct-soil atelier-recipe" aria-labelledby="soil-title">
      <h2 id="soil-title">Состав грунта для {plant.gen}</h2>
      {!fromBox && <p className="soil-note">{plant.leaflet}</p>}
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
        <JourneyLink href={`/lab${origin}#rec-${plant.slug}`} className="atelier-recipe-link">Рассмотреть состав в лаборатории →</JourneyLink>
      </div>
    </section>
  );
}

function Kit({ plant }: { plant: Plant }) {
  const kitParts = kitContents(plant);
  return (
    <section id="catalog-kit" className="direct-kit atelier-kit" aria-labelledby="kit-legend">
      <h2 id="kit-legend">Что входит в бокс</h2>
      <ul className="atelier-kit-list">
        {kitParts.map((part) => {
          return (
            <li key={part.key} data-component={part.key} className="atelier-kit-item">
              <div className="atelier-kit-photo">
                <img src={paperAsset(`box-grid/${part.photo}.webp`)} width={440} height={320} alt="" loading="lazy" />
              </div>
              <div className="atelier-kit-copy">
                <h3>{part.name}</h3>
                <p>{part.text}</p>
              </div>
              {part.key === "diary" && <DiarySpread key={plant.slug} plant={plant} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
