"use client";

/* eslint-disable @next/next/no-img-element -- Фото из локальной коллекции «Ателье». */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { materialName, paperAsset, potDiameters, type Offer, type Plant } from "@/content/paper/catalog";

export function BoxSheet({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      className="box-sheet"
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) ref.current?.close();
      }}
    >
      <div className="box-sheet-body">
        <header>
          <h2>{title}</h2>
          <button type="button" aria-label="Закрыть" onClick={() => ref.current?.close()}>
            ×
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function ZoomImage({ src, alt }: { src: string; alt: string }) {
  const [large, setLarge] = useState(false);
  return (
    <div className="box-zoom">
      <button
        type="button"
        aria-label={large ? "Уменьшить фото" : "Увеличить фото"}
        aria-pressed={large}
        onClick={(event) => {
          const image = event.currentTarget;
          const frame = image.parentElement!;
          const { left, top, width, height } = image.getBoundingClientRect();
          const x = event.detail ? (event.clientX - left) / width : 0.5;
          const y = event.detail ? (event.clientY - top) / height : 0.5;
          setLarge(!large);
          requestAnimationFrame(() => {
            frame.scrollLeft = x * image.offsetWidth - frame.clientWidth / 2;
            frame.scrollTop = y * image.offsetHeight - frame.clientHeight / 2;
          });
        }}
      >
        <img src={src} alt={alt} />
      </button>
    </div>
  );
}

export function kitContents(plant: Plant) {
  const feminine = plant.slug === "monstera" || plant.slug === "aglaonema";
  const owner = `${feminine ? "твоей" : "твоего"} ${plant.gen}`;
  return [
    { key: "mix", name: "Грунт", photo: `soil-${plant.slug}`, text: `Готовая питательная земля для ${owner}.` },
    {
      key: "drain",
      name: "Дренаж",
      photo: "clay",
      text: "Керамзит для нижнего слоя в горшке. В боксе он лежит в отдельном пакете.",
    },
    { key: "envelope", name: "Перчатки", photo: "gloves", text: "Перчатки для работы с грунтом." },
    {
      key: "sticks",
      name: "Палочки для корней",
      photo: "sticks",
      text: "Две деревянные палочки, чтобы бережно распутать корни и распределить грунт между ними.",
    },
    {
      key: "charcoal",
      name: "Угольная пудра",
      photo: "charcoal",
      text: "Если при пересадке пришлось подрезать корень, пудрой можно присыпать срез.",
    },
    {
      key: "powder",
      name: "Корневин",
      photo: "kornevin",
      text: "Средство для корнеобразования. Способ применения указан на упаковке.",
    },
    {
      key: "diary",
      name: "Дневник",
      photo: `diary-${plant.slug}`,
      text: `Дневник для ${owner} на год. Мы собрали рекомендации по уходу именно за ${feminine ? "ней" : "ним"}, опираясь на исследования и руководства по выращиванию.`,
    },
  ];
}

export function UnpackBox({ plant }: { plant: Plant }) {
  const parts = kitContents(plant);
  const [index, setIndex] = useState(0);
  const [detail, setDetail] = useState(false);
  const active = parts[index];
  if (detail)
    return (
      <>
        <button type="button" className="box-text-button" onClick={() => setDetail(false)}>
          ← К комплекту
        </button>
        {active.key === "mix" ? (
          <ul className="box-recipe">
            {Object.entries(plant.recipe).map(([id, share]) => (
              <li key={id}>
                {materialName(id as keyof Plant["recipe"])}
                <b>{share}%</b>
              </li>
            ))}
          </ul>
        ) : (
          <ZoomImage src={paperAsset(`diary-sample/${plant.slug}-spread.webp`)} alt={`Дневник для ${plant.gen}`} />
        )}
      </>
    );
  return (
    <>
      <div className="unpacked" role="group" aria-label="Семь предметов в боксе">
        {parts.map((part, i) => (
          <button
            key={part.key}
            type="button"
            data-part={part.key}
            aria-pressed={i === index}
            style={{ "--i": i } as CSSProperties}
            onClick={() => setIndex(i)}
          >
            <img src={paperAsset(`box-grid/${part.photo}.webp`)} width={110} height={80} alt="" />
            {part.name}
          </button>
        ))}
      </div>
      <div className="box-explanation" aria-live="polite">
        <p key={active.key}>{active.text}</p>
        {(active.key === "mix" || active.key === "diary") && (
          <button className="box-text-button" type="button" onClick={() => setDetail(true)}>
            {active.key === "mix" ? "Посмотреть состав" : "Открыть дневник"} →
          </button>
        )}
      </div>
      <form method="dialog">
        <button className="box-confirm">Вернуться к боксу</button>
      </form>
    </>
  );
}

export const priceText = (value: number) => value.toLocaleString("ru-RU") + " ₽";
export const diameter = (volume: string) => potDiameters[volume as keyof typeof potDiameters];

function PotSketch({ volume }: { volume?: string }) {
  return (
    <svg className="pot-sketch" viewBox="0 0 360 245" aria-hidden="true">
      <defs>
        <linearGradient id="terracotta">
          <stop stopColor="var(--pot-edge)" />
          <stop offset=".25" stopColor="var(--pot-light)" />
          <stop offset=".72" stopColor="var(--pot-clay)" />
          <stop offset="1" stopColor="var(--pot-shade)" />
        </linearGradient>
        <linearGradient id="potLip" x2="0" y2="1">
          <stop stopColor="var(--pot-inside)" />
          <stop offset="1" stopColor="var(--pot-inner-lip)" />
        </linearGradient>
        <pattern id="grit" width="17" height="21" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="12" r="1" fill="var(--pot-grain)" />
          <circle cx="9" cy="2" r="1.3" fill="var(--pot-grain-dark)" />
          <circle cx="14" cy="16" r=".65" fill="var(--pot-grain-warm)" />
        </pattern>
      </defs>
      <ellipse cx="180" cy="218" rx="121" ry="12" fill="currentColor" opacity=".085" />
      <g className="pot-art" style={{ scale: volume === "1,2" ? 0.74 : volume === "2,2" ? 0.875 : 1 }}>
        <path d="M80 76h200l-28 126c-8 24-136 24-144 0Z" fill="url(#terracotta)" />
        <path d="M80 76h200l-28 126c-8 24-136 24-144 0Z" fill="url(#grit)" opacity=".16" />
        <path
          d="M82 89c13 28 186 29 196 0l-2 12c-20 23-178 22-192 0Z"
          fill="var(--pot-rim-shadow)"
          opacity=".32"
        />
        <path d="M72 73h216l-4 20c-4 26-205 26-208 0Z" fill="url(#terracotta)" />
        <ellipse cx="180" cy="74" rx="108" ry="21" fill="var(--pot-rim)" />
        <ellipse cx="180" cy="74" rx="99" ry="16.5" fill="url(#potLip)" />
        <ellipse cx="180" cy="77" rx="92" ry="13" fill="var(--pot-soil)" />
        <ellipse cx="180" cy="77" rx="92" ry="13" fill="url(#grit)" opacity=".85" />
        <g fill="none" stroke="var(--pot-stamp)" strokeWidth="1.2">
          <path d="M148 150h12l8 13h24l10-17h11M165 144l15 11 15-11" />
          <circle cx="180" cy="153" r="22" />
        </g>
        <g fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M72 63V31M288 63V31M72 39h216M80 35l-8 4 8 4m200-8 8 4-8 4" />
        </g>
        <text key={volume} textAnchor="middle" className="pot-measure" x="180" y="24">
          {volume ? "Ø ≈ " + diameter(volume) + " см" : "Выбери объём"}
        </text>
      </g>
    </svg>
  );
}

export function PotGuide({
  options,
  selected,
  onSelect,
}: {
  options: Offer[];
  selected?: Offer;
  onSelect: (offer: Offer) => void;
}) {
  const [draft, setDraft] = useState(selected);
  return (
    <form
      method="dialog"
      onSubmit={() => {
        if (draft) onSelect(draft);
      }}
    >
      <p>
        Посмотри литраж на донышке нового горшка или в описании. У горшков разной высоты одинаковый диаметр может
        означать разный объём.
      </p>
      <PotSketch volume={draft?.potVolume} />
      <div className="pot-options">
        {options.map((offer) => (
          <button
            className="pot-choice"
            key={offer.id}
            type="button"
            aria-pressed={offer.id === draft?.id}
            onClick={() => setDraft(offer)}
          >
            <strong>{offer.potVolume} л</strong>
            <small>Ø ≈ {diameter(offer.potVolume!)} см</small>
          </button>
        ))}
      </div>
      <p className="box-hint">
        Диаметр приблизительный. Здесь указан объём горшка. Объём смеси в пакете может отличаться.
      </p>
      <button type="submit" className="box-confirm" disabled={!draft}>
        {draft ? `Выбрать ${draft.potVolume} л · ${priceText(draft.priceRub)}` : "Укажи объём горшка"}
      </button>
    </form>
  );
}
