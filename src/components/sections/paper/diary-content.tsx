// Текст и фото подписки из утверждённого патча «Ателье», e8a4d74.
/* eslint-disable @next/next/no-img-element -- Фото письма подготовлено в двух размерах. */
import { EmailForm } from "./forms";

const letter = "/warm-paper/assets/subscription/letter-zeolite";

export function DiaryContent() {
  return (
    <main id="main" className="launch-diary subscription-spread">
      <section className="subscription-entry" aria-labelledby="subscription-title">
        <p className="subscription-label">Подписка на письма</p>
        <h1 id="subscription-title">Дневник растения</h1>
        <p className="subscription-intro">
          Семь личных писем от Насти к бумажному дневнику ЗАЗЕМЛИ. О поливе,
          подкормках и заботе о растении в разные сезоны.
        </p>
        <div data-diary-mount="">
          <EmailForm purpose="diary" />
        </div>
      </section>
      <figure className="subscription-art">
        <img
          src={`${letter}-1440.webp`}
          srcSet={`${letter}-720.webp 720w, ${letter}-1440.webp 1440w`}
          sizes="(max-width: 760px) 100vw, 45vw"
          width="1440"
          height="960"
          alt="Конверт с сургучной печатью ЗАЗЕМЛИ и письмо от Насти."
        />
      </figure>
    </main>
  );
}
