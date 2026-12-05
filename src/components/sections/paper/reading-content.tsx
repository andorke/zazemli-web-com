// Иллюстрации и текст справочника «Ателье», e8a4d74.
/* eslint-disable @next/next/no-img-element -- Оригинальные размеры и кадрирование эталона. */
import { JourneyLink } from "./journey-link";
import glossary from "@/content/paper/lab-glossary.json";

export function LabGlossary() {
  return (
    <section className="component-atlas" aria-labelledby="glossary-title">
      <div className="atlas-intro">
        <h2 id="glossary-title" tabIndex={-1}>Компоненты наших грунтов</h2>
        <p className="atlas-deck">{glossary.lead}</p>
        <ol className="atlas-principles">
          {glossary.principles.map(([title, copy]) => (
            <li key={title}><p><strong>{title}</strong> {copy}</p></li>
          ))}
        </ol>
        <p className="atlas-direction">{glossary.direction}</p>
        <nav className="atlas-nav" aria-label="Группы компонентов">
          {glossary.groups.map((group) => <a key={group.id} href={`#${group.id}`}>{group.title}</a>)}
        </nav>
      </div>
      {glossary.groups.map((group) => (
        <section className={`glossary-group ${group.id}`} id={group.id} key={group.id} aria-labelledby={`${group.id}-title`}>
          <div className="group-heading">
            <h3 id={`${group.id}-title`}>{group.title}</h3>
            <p>{group.description}</p>
          </div>
          <div className="specimen-grid">
            {group.cards.map((card) => (
              <article className="glossary-card" id={card.id} key={card.id} aria-labelledby={`${card.id}-name`}>
                <div className="sample-frame">
                  <img src={card.image} width={1080} height={905} loading="lazy" decoding="async" alt="" />
                </div>
                <div className="sample-text">
                  <h4 id={`${card.id}-name`}>{card.title}</h4>
                  {card.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </section>
  );
}

export function MissingContent() {
  return (
    <main id={"main"} className={"page-result"}>
      <h1>Страница не нашлась</h1>
      <p>
        Возможно, ссылка изменилась. Найди своё растение в каталоге или открой
        инструкцию, если бокс уже у тебя.
      </p>
      <div className={"result-actions"}>
        <JourneyLink className={"book-cta"} href={"/#boxes"}>
          Открыть каталог
        </JourneyLink>
        <JourneyLink href={"/guide"}>Гайд по пересадке</JourneyLink>
      </div>
    </main>
  );
}
