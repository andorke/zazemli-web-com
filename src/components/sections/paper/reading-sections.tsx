"use client";

import { useEffect, useRef, useState } from "react";

type Section = { id: string; title: string };

export function ReadingSections({
  name, sections, plant,
}: { name: string; sections: readonly Section[]; plant?: string }) {
  const [active, setActive] = useState(sections[0].id);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      if (!nav.current?.getClientRects().length) return;
      const marker = nav.current.getBoundingClientRect().bottom + 24;
      const current = sections.findLast(({ id }) =>
        (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= marker,
      );
      setActive(current?.id ?? sections[0].id);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [sections]);

  return (
    <nav ref={nav} className="atelier-sections" aria-label={name}>
      <label>
        <span>Разделы</span>
        <select
          aria-label={name}
          value={active}
          onChange={(event) => {
            const id = event.target.value;
            const target = document.getElementById(id);
            if (!target) return;
            const url = new URL(location.href);
            if (plant) url.searchParams.set("plant", plant);
            url.hash = id;
            if (url.href !== location.href) {
              history.pushState(history.state, "", url);
              window.dispatchEvent(new HashChangeEvent("hashchange"));
            }
            setActive(id);
            target.tabIndex = -1;
            target.focus({ preventScroll: true });
            target.scrollIntoView({ block: "start", behavior: "instant" });
          }}
        >
          {sections.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
        </select>
      </label>
    </nav>
  );
}
