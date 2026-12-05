// Источник разметки: «Ателье», патч № 1, e8a4d74.
import { CookieSettings } from "./cookie";
import { JourneyLink } from "./journey-link";

function AtelierHeader({ section }: { section: "home" | "lab" | "guide" | "diary" }) {
  const home = section === "home";
  return (
    <header className="atelier-header">
      <a className="brand" href={home ? "#main" : "/"} aria-label="ЗАЗЕМЛИ, на главную">ЗАЗЕМЛИ</a>
      <nav className="primary-navigation" aria-label="Главное меню">
        <JourneyLink href={home ? "#formats" : "/#formats"} aria-current={home ? "page" : undefined}>Коллекция</JourneyLink>
        <JourneyLink href="/lab" aria-current={section === "lab" ? "page" : undefined}>Лаборатория</JourneyLink>
        <JourneyLink href="/guide" aria-label="Гайд по пересадке" aria-current={section === "guide" ? "page" : undefined}>
          <span className="nav-wide">Гайд по пересадке</span>
          <span className="nav-short">Пересадка</span>
        </JourneyLink>
      </nav>
    </header>
  );
}

export function HomeHeader() {
  return <AtelierHeader section="home" />;
}

export function HomeFooter({ home = true }: { home?: boolean } = {}) {
  return (
    <footer className="atelier-footer" id="footer">
      <div className="atelier-footer-primary">
        <div className="atelier-footer-brand">
          <a href={home ? "#main" : "/"} className="atelier-footer-wordmark">ЗАЗЕМЛИ</a>
          <p>Заземли растение. Заземли себя.</p>
        </div>
        <div className="atelier-footer-groups">
          <nav aria-label="Коллекция">
            <h2>Коллекция</h2>
            <ul>
              <li><JourneyLink href={home ? "#soils" : "/#soils"}>Грунты</JourneyLink></li>
              <li><JourneyLink href={home ? "#boxes" : "/#boxes"}>Боксы</JourneyLink></li>
              <li><JourneyLink href="/lab">Лаборатория</JourneyLink></li>
              <li><JourneyLink href="/guide">Гайд по пересадке</JourneyLink></li>
            </ul>
          </nav>
          <nav aria-label="Информация">
            <h2>Информация</h2>
            <ul>
              <li><a href="/terms">Условия использования</a></li>
              <li><a href="/privacy" aria-label="Политика конфиденциальности">Конфиденциальность</a></li>
              <li><a href="#main">Наверх ↑</a></li>
              <li><CookieSettings /></li>
            </ul>
          </nav>
          <section className="atelier-footer-contact">
            <h2>Написать нам</h2>
            <ul>
              <li><a href="mailto:team@zazemli.com">team@zazemli.com</a></li>
              <li><JourneyLink href="/diary-signup">Подписаться на дневник</JourneyLink></li>
            </ul>
          </section>
        </div>
      </div>
      <div className="atelier-footer-legal">
        <p>
          © 2026 ЗАЗЕМЛИ · ИП Минетто А. А. · ОГРНИП 326330000022761
          <br />
          Информация на сайте не является публичной офертой.
        </p>
      </div>
    </footer>
  );
}
export function ReadingHeader({ section }: { section: "lab" | "guide" }) {
  return <AtelierHeader section={section} />;
}

export function LabFooter() {
  return <HomeFooter home={false} />;
}

export function GuideFooter() {
  return <HomeFooter home={false} />;
}

export function DiaryHeader() {
  return <AtelierHeader section="diary" />;
}
