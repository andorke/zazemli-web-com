"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ReadingSections } from "./reading-sections";

const cards = [
  ["things", "Что понадобится"],
  ["pot", "Перед пересадкой"],
  ["free", "Освободи корни"],
  ["inspect", "Проверь корни"],
  ["trim", "Если корни повреждены"],
  ["drain", "Дренаж"],
  ["fit", "Проверь глубину посадки"],
  ["plant", "Заполни горшок грунтом"],
  ["water", "Первый полив"],
  ["diary", "Дневник из бокса"],
] as const;

const sections = [
  { id: "guide-title", title: "Начало гайда" },
  { id: "step-00", title: "Подготовка" },
  { id: "step-01", title: "Забота о руках и корнях" },
  { id: "step-02", title: "Дренаж" },
  { id: "step-03", title: "Грунт и посадка" },
  { id: "step-04", title: "Дневник" },
];

const prefix = "#peresadka/";
const savedStep = "zazemli-guide-step";
const cardIndex = (key: string | null) => cards.findIndex(([id]) => id === key);

function currentStep() {
  if (location.hash.startsWith(prefix)) return cardIndex(location.hash.slice(prefix.length));
  const query = new URLSearchParams(location.search);
  const requested = query.get("step") ?? query.get("walk");
  if (!requested) return -1;
  const byKey = cardIndex(requested);
  if (byKey >= 0) return byKey;
  if (requested === "1" || requested === "true" || requested === "start") return 0;
  return -1;
}

export function AtelierGuide({ children }: { children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const returnTo = useRef("#guide-outline");
  const [step, setStep] = useState(-1);
  const [completed, setCompleted] = useState(false);
  const [selectedSection, setSelectedSection] = useState("");
  const [wakeSupported, setWakeSupported] = useState(false);
  const [stayAwake, setStayAwake] = useState(false);
  const [wakeStatus, setWakeStatus] = useState("");
  const walkthroughOpen = step >= 0;

  useEffect(() => {
    const sync = () => {
      const index = currentStep();
      setWakeSupported("wakeLock" in navigator);
      setSelectedSection(location.hash);
      if (index >= 0) setStep(index);
      else if (dialog.current?.open) dialog.current.close();
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  useEffect(() => {
    if (!stayAwake || !walkthroughOpen) return;
    let active = true;
    let pending = false;
    let lock: WakeLockSentinel | undefined;

    async function acquire() {
      if (document.hidden || pending || (lock && !lock.released)) return;
      pending = true;
      try {
        const acquired = await navigator.wakeLock.request("screen");
        if (!active || document.hidden) {
          await acquired.release();
          return;
        }
        lock = acquired;
        acquired.addEventListener("release", () => {
          if (!active || document.hidden) return;
          setStayAwake(false);
          setWakeStatus("Экран может погаснуть сам.");
        }, { once: true });
      } catch {
        if (!active || document.hidden) return;
        setStayAwake(false);
        setWakeStatus("Экран может погаснуть сам.");
      } finally {
        pending = false;
      }
    }

    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release().catch(() => {});
    };
  }, [stayAwake, walkthroughOpen]);

  useEffect(() => {
    if (step < 0 || !dialog.current || !content.current) return;
    if (!dialog.current.open) dialog.current.showModal();
    const [key] = cards[step];
    const blocks = Array.from(main.current?.querySelectorAll<HTMLElement>(`[data-walk="${key}"]`) ?? []);
    const instructions = blocks.filter((block) => block.tagName !== "FIGURE");
    const illustrations = blocks.filter((block) => block.tagName === "FIGURE");
    const copies = [...instructions, ...illustrations].map((block) => {
      const copy = block.cloneNode(true) as HTMLElement;
      for (const element of [copy, ...copy.querySelectorAll("*")]) {
        element.removeAttribute("id");
        element.removeAttribute("aria-labelledby");
        element.removeAttribute("data-walk");
      }
      if (copy.tagName !== "LI") return copy;
      const instruction = document.createElement("div");
      instruction.className = "walk-instruction";
      instruction.append(...copy.childNodes);
      return instruction;
    });
    content.current.replaceChildren(...copies);
    content.current.parentElement?.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
    try { localStorage.setItem(savedStep, key); } catch { /* URL сохраняет текущий шаг. */ }
  }, [step]);

  useEffect(() => {
    for (const anchor of main.current?.querySelectorAll<HTMLAnchorElement>(".guide-navigation a") ?? []) {
      if (anchor.hash === selectedSection) anchor.setAttribute("aria-current", "location");
      else anchor.removeAttribute("aria-current");
    }
  }, [selectedSection]);

  function change(index: number, entry = false) {
    if (!cards[index]) return;
    const url = new URL(location.href);
    url.hash = prefix + cards[index][0];
    if (entry) history.pushState(history.state, "", url);
    else history.replaceState(history.state, "", url);
    setStep(index);
  }

  function start() {
    returnTo.current = location.hash || "#guide-outline";
    setCompleted(false);
    let last = -1;
    try { last = cardIndex(localStorage.getItem(savedStep)); } catch { /* Начинаем с первого шага. */ }
    change(Math.max(0, last), true);
  }

  function onArticleClick(event: MouseEvent<HTMLElement>) {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest("#walk-start")) {
      start();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    const link = event.target.closest<HTMLAnchorElement>(".guide-navigation a[href^='#']");
    if (!link) return;
    const section = document.getElementById(link.hash.slice(1));
    if (!section) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(history.state, "", link.hash);
    setSelectedSection(link.hash);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: "start" });
  }

  function close() {
    setStep(-1);
    setStayAwake(false);
    setWakeStatus("");
    if (currentStep() >= 0) history.replaceState(history.state, "", returnTo.current);
    const opener = main.current?.querySelector<HTMLElement>("#walk-start");
    const focus = opener?.getClientRects().length ? opener : main.current?.querySelector<HTMLElement>("#guide-title");
    if (focus) {
      focus.tabIndex = focus === opener ? 0 : -1;
      focus.focus({ preventScroll: true });
    }
  }

  function next() {
    if (step < cards.length - 1) {
      change(step + 1);
      return;
    }
    try { localStorage.removeItem(savedStep); } catch { /* Завершение доступно без хранилища. */ }
    setCompleted(true);
    dialog.current?.close();
  }

  return (
    <>
      <ReadingSections name="Разделы гайда" sections={sections} />
      <main className="manual atelier-guide" id="main" ref={main} onClick={onArticleClick}>
        {children}
        {completed && <p className="atelier-guide-done" role="status">Пересадка завершена. Отметь дату в дневнике.</p>}
      </main>
      <dialog ref={dialog} className="walk-dialog" aria-labelledby="walk-title" aria-describedby="walk-count" onClose={close}>
        <div className="walk-top">
          <span id="walk-count">Шаг {step + 1} из {cards.length}</span>
          <button id="walk-exit" type="button" onClick={() => dialog.current?.close()}>Закрыть <span aria-hidden="true">×</span></button>
        </div>
        <progress id="walk-progress" value={step + 1} max={cards.length} aria-label="Ход пересадки" />
        <div className="walk-page">
          <h2 id="walk-title" ref={heading} tabIndex={-1}>{cards[step]?.[1]}</h2>
          <div id="walk-copy" ref={content} />
          {step === 3 && <button id="walk-skip" type="button" onClick={() => change(5)}>К дренажу →</button>}
        </div>
        <div className="walk-dock">
          {wakeSupported && (
            <label className="walk-light">
              <input type="checkbox" checked={stayAwake} onChange={(event) => {
                setWakeStatus("");
                setStayAwake(event.target.checked);
              }} />
              Оставить экран включённым
            </label>
          )}
          <div className="walk-controls">
            <button id="walk-prev" type="button" disabled={step <= 0} onClick={() => change(step - 1)}>Назад</button>
            <button id="walk-next" type="button" onClick={next}>{step === cards.length - 1 ? "Завершить" : "Дальше →"}</button>
          </div>
          <p id="walk-status" role="status">{wakeStatus}</p>
        </div>
      </dialog>
    </>
  );
}
