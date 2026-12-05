"use client";

/* eslint-disable @next/next/no-img-element -- Развороты уже оптимизированы для сайта. */
import { useRef, useState } from "react";
import { paperAsset, type Plant } from "@/content/paper/catalog";
import notes from "@/content/paper/diary-spreads.json";

type DiaryPage = "spring" | "calendar";

const pages = { spring: "Весна", calendar: "Календарь заботы" } as const;

export function DiarySpread({ plant }: { plant: Plant }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState<DiaryPage>("spring");
  const [large, setLarge] = useState(false);
  const reading = notes[plant.slug];
  const image = (side: DiaryPage | "spread") => paperAsset(`diary-sample/${plant.slug}-${side}.webp`);

  function show() {
    setPage("spring");
    setLarge(matchMedia("(max-width: 600px)").matches);
    dialog.current?.showModal();
  }

  return (
    <div className="atelier-diary-thumbnail" id="diary-sample">
      <button ref={opener} type="button" aria-haspopup="dialog" className="atelier-diary-preview" onClick={show}>
        <span className="atelier-diary-paper">
          <img src={image("spread")} width={1024} height={675} loading="lazy" alt="" />
        </span>
        <span className="atelier-diary-caption">Рассмотреть разворот</span>
      </button>
      <dialog
        ref={dialog}
        className="atelier-reader"
        aria-labelledby="diary-reader-title"
        onClose={() => opener.current?.focus({ preventScroll: true })}
      >
        <header className="atelier-reader-header">
          <h2 id="diary-reader-title">Дневник для {plant.gen}</h2>
          <button className="atelier-reader-close" type="button" onClick={() => dialog.current?.close()}>Закрыть</button>
        </header>
        <div className="atelier-reader-tools">
          <div className="atelier-reader-pages" role="group" aria-label="Страницы дневника">
            {Object.entries(pages).map(([key, text]) => (
              <button
                type="button"
                key={key}
                aria-pressed={page === key}
                onClick={() => {
                  setPage(key as DiaryPage);
                  scroll.current?.scrollTo(0, 0);
                }}
              >{text}</button>
            ))}
          </div>
          <button
            className="atelier-reader-mode"
            type="button"
            onClick={() => {
              setLarge(!large);
              scroll.current?.scrollTo(0, 0);
            }}
          >{large ? "Печатная страница" : "Крупный текст"}</button>
        </div>
        <div className="atelier-reader-scroll" ref={scroll}>
          {large ? (
            <article className="atelier-reader-copy">
              {page === "spring" ? (
                <>
                  <h3>Что важно весной</h3>
                  <ul>{reading.care.map((instruction) => <li key={instruction}>{instruction}</li>)}</ul>
                  <p className="atelier-reading-note">{reading.note}</p>
                </>
              ) : (
                <>
                  <h3>Март, апрель, май</h3>
                  <dl className="atelier-reading-calendar">{reading.calendar.map(([action, frequency]) => (
                    <div key={action}><dt>{action}</dt><dd>{frequency}</dd></div>
                  ))}</dl>
                  <h4>Измерения до сезона</h4>
                  <p>{reading.measure}</p>
                </>
              )}
            </article>
          ) : <img src={image(page)} alt={`${pages[page]} · дневник для ${plant.gen}`} loading="lazy" />}
        </div>
      </dialog>
    </div>
  );
}
