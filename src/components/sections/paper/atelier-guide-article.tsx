// Текст и иллюстрации утверждённого гайда, e8a4d74.
/* eslint-disable @next/next/no-img-element -- Иллюстрации поставляются в готовых WebP. */
import { JourneyLink } from "./journey-link";

export function AtelierGuideArticle() {
  return (
    <>
      <section className={"guide-slide guide-cover"} id={"cover"} aria-labelledby={"guide-title"} data-slide={"cover"}>
        <div className={"slide-copy cover-copy"}>
          <p className={"guide-kicker"}>
            {"Полная замена грунта"}
          </p>
          <h1 id={"guide-title"}>
            {"Как пересадить растение"}
          </h1>
          <p>
            {"Как освободить корни от старой земли, проверить их состояние и посадить растение в свежий грунт."}
          </p>
          <div className={"cover-links"}>
            <button type={"button"} id={"walk-start"} aria-haspopup={"dialog"}>
              {"Пересаживать по шагам"}
            </button>
            <a className={"book-cta cover-start"} href={"#guide-supplies"}>
              <span className="cover-prepare">К подготовке ↓</span>
              <span className="cover-read">Читать целиком ↓</span>
            </a>
          </div>
        </div>
        <figure className={"cover-plate"}>
          <img src={"/warm-paper/assets/atelier-guide/art/cover.webp"} alt={"Фикус в горшке едет на маленькой тележке к новому горшку. Рядом коробочка с палочками и перчатка."} width={"1448"} height={"1086"} decoding={"async"} fetchPriority={"high"} />
        </figure>
      </section>
      <div className={"guide-body"}>
        <nav className={"guide-navigation"} id="guide-outline" aria-labelledby={"guide-contents-label"}>
          <p className={"contents-label"} id={"guide-contents-label"}>
            {"В этом гайде"}
          </p>
          <ol className={"guide-outline"} aria-label={"Порядок пересадки"}>
            <li>
              <a href={"#step-00"}>
                <span className={"step-num"}>
                  {"00"}
                </span>
                {"Подготовка"}
              </a>
            </li>
            <li>
              <a href={"#step-01"}>
                <span className={"step-num"}>
                  {"01"}
                </span>
                {"Забота о руках и корнях"}
              </a>
            </li>
            <li>
              <a href={"#step-02"}>
                <span className={"step-num"}>
                  {"02"}
                </span>
                {"Дренаж"}
              </a>
            </li>
            <li>
              <a href={"#step-03"}>
                <span className={"step-num"}>
                  {"03"}
                </span>
                {"Грунт и посадка"}
              </a>
            </li>
            <li>
              <a href={"#step-04"}>
                <span className={"step-num"}>
                  {"04"}
                </span>
                {"Дневник"}
              </a>
            </li>
          </ol>
        </nav>
        <div className={"guide-chapters"}>
          <section className={"guide-slide guide-chapter"} data-slide={"prepare"} id={"slide-00"} aria-labelledby={"step-00"}>
            <div className={"slide-head"}>
              <h2 id={"step-00"}>
                <span className={"step-num"}>
                  {"00"}
                </span>
                {"Подготовка"}
              </h2>
            </div>
            <div className={"slide-copy"}>
              <section className={"guide-supplies"} aria-labelledby={"guide-supplies"}>
                <h3 id={"guide-supplies"}>
                  {"Что понадобится"}
                </h3>
                <p className={"guide-time"}>
                  {"Примерно 10–30 минут"}
                </p>
                <div className={"guide-supply-grid"}>
                  <div className={"home-supplies"}>
                    <h4 data-walk={"things"}>
                      {"Подготовь дома"}
                    </h4>
                    <ul data-walk={"things"}>
                      <li>
                        {"Пакет для стола или поднос"}
                      </li>
                      <li>
                        {"Горшок с отверстиями для стока и поддон"}
                      </li>
                      <li>
                        {"Секатор или ножницы"}
                      </li>
                      <li>
                        {"Миску для грунта"}
                      </li>
                      <li>
                        {"Отстоянную воду комнатной температуры"}
                      </li>
                    </ul>
                    <figure data-walk={"pot"} className={"story-vignette"}>
                      <img src={"/warm-paper/assets/atelier-guide/art-revised/prepare.webp"} alt={"Рядом с фикусом проверяют отверстия на дне нового горшка. На столе лежат секатор и перчатка."} width={"1448"} height={"1086"} loading={"lazy"} decoding={"async"} />
                    </figure>
                  </div>
                  <div className={"guide-box-supplies"}>
                    <h4 data-walk={"things"}>
                      {"Грунт и принадлежности"}
                    </h4>
                    <ul data-walk={"things"}>
                      <li>
                        {"Грунт под твоё растение"}
                      </li>
                      <li>
                        {"Дренаж — керамзит"}
                      </li>
                      <li>
                        {"Угольная пудра"}
                      </li>
                      <li>
                        {"Корневин"}
                      </li>
                      <li>
                        {"Перчатки"}
                      </li>
                      <li>
                        {"Палочки для разбора корневого кома"}
                      </li>
                    </ul>
                    <p>
                      {"Мы собрали всё из этого списка в бокс для твоего растения."}
                    </p>
                    <JourneyLink className={"book-cta"} href={"/#boxes"}>
                      {"Посмотреть боксы →"}
                    </JourneyLink>
                  </div>
                </div>
              </section>
              <section className={"guide-step"} aria-labelledby={"step-00"}>
                <ol data-walk={"pot"}>
                  <li>
                    {"Выбери новый горшок с отверстиями для стока."}
                    <details className={"guide-note"}>
                      <summary>
                        {"Как выбрать горшок"}
                      </summary>
                      <div>
                        <ul>
                          <li>
                            {"Проверь дренажные отверстия. Вода должна свободно стекать."}
                          </li>
                          <li>
                            {"Если хочется поставить растение в кашпо, сначала посади его в горшок с отверстиями. В прозрачном горшке проще следить за корнями."}
                          </li>
                          <li>
                            {"Для замиокулькаса удобен пластиковый горшок. Если клубни упрутся в стенки, при следующей пересадке горшок можно разрезать."}
                          </li>
                          <li>
                            {"Если растению стало тесно, возьми горшок чуть шире прежнего. В слишком большом объёме земля дольше сохнет."}
                          </li>
                        </ul>
                      </div>
                    </details>
                  </li>
                  <li>
                    <strong className={"instruction-lead"}>
                      {"Очисти горшок и инструмент."}
                    </strong>
                    {" Горшок можно вымыть мыльным раствором, лезвия протереть спиртовой салфеткой."}
                  </li>
                  <li>
                    <strong className={"instruction-lead"}>
                      {"Дай земляному кому подсохнуть перед пересадкой."}
                    </strong>
                    {" Так его легче вынуть из горшка."}
                  </li>
                </ol>
              </section>
            </div>
          </section>
          <section className={"guide-slide guide-chapter"} data-slide={"roots"} id={"slide-01"} aria-labelledby={"step-01"}>
            <div className={"slide-head"}>
              <h2 id={"step-01"}>
                <span className={"step-num"}>
                  {"01"}
                </span>
                {"Забота о руках и корнях"}
              </h2>
            </div>
            <div className={"slide-copy"}>
              <section className={"guide-step"} aria-labelledby={"step-01"}>
                <div className={"roots-demonstration"}>
                  <ol data-walk={"free"} className={"root-actions"}>
                    <li>
                      <strong className={"instruction-lead"}>
                        {"Перед работой с корнями надень перчатки."}
                      </strong>
                      {" Так проще сохранить руки чистыми, пока разбираешь ком."}
                    </li>
                    <li>
                      <strong className={"instruction-lead"}>
                        {"Если горшок пластиковый, слегка обомни стенки."}
                      </strong>
                      {" Вынь растение, держа за основание и поддерживая ком рукой. За листья не тяни."}
                    </li>
                    <li>
                      <strong className={"instruction-lead"}>
                        {"Палочкой бережно освободи корни от старой земли."}
                      </strong>
                      {" Двигайся корень за корнем."}
                    </li>
                  </ol>
                  <figure data-walk={"free"} className={"story-vignette"}>
                    <img src={"/warm-paper/assets/atelier-guide/art/roots.webp"} alt={"Рука в перчатке придерживает ком, другая деревянной палочкой освобождает корни фикуса."} width={"1448"} height={"1086"} loading={"lazy"} decoding={"async"} />
                  </figure>
                </div>
                <ol start={4}>
                  <li data-walk={"inspect"}>
                    {"Осмотри освободившиеся корни."}
                    <ul>
                      <li>
                        <strong>
                          {"Здоровый корень"}
                        </strong>
                        {" упругий и плотный на ощупь."}
                      </li>
                      <li>
                        <strong>
                          {"У гнилого корня"}
                        </strong>
                        {" ткань мягкая и тёмная. Кожица легко сходит, корень расползается под пальцами."}
                      </li>
                      <li>
                        <strong>
                          {"Сухой отмерший корень"}
                        </strong>
                        {" ломкий и пустой внутри."}
                      </li>
                    </ul>
                    {" Если они целые, переходи к дренажу."}
                  </li>
                  <li data-walk={"trim"}>
                    <strong className={"instruction-lead"}>
                      {"Повреждённые участки срежь чистым острым инструментом до живой ткани."}
                    </strong>
                    {" Присыпь угольной пудрой только сам срез и дай ей осесть."}
                  </li>
                  <li data-walk={"trim"}>
                    <strong className={"instruction-lead"}>
                      {"Если применяешь корневин, следуй инструкции на упаковке."}
                    </strong>
                    {" Остаток отсыпанного порошка не возвращай в пакет."}
                  </li>
                </ol>
                <details data-walk={"trim"} className={"guide-note"}>
                  <summary>
                    {"Уголь и корневин — это одно и то же?"}
                  </summary>
                  <div>
                    <p>
                      {"Угольную пудру наносят на плоскость среза. Корневин используют для корнеобразования, прежде всего при черенковании. Сверь способ применения с инструкцией на упаковке."}
                    </p>
                    <p>
                      {"Биочар уже входит в состав грунта. В смеси у него другая задача."}
                    </p>
                  </div>
                </details>
                <details data-walk={"trim"} className={"guide-note"}>
                  <summary>
                    {"Если черенкуешь"}
                  </summary>
                  <div>
                    <ul>
                      <li>
                        {"Ранку на материнском растении присыпь угольной пудрой."}
                      </li>
                      <li>
                        {"Нижний срез черенка оставь без угля. Если используешь корневин, нанеси его по инструкции для черенков."}
                      </li>
                      <li>
                        {"Для укоренения подойдёт мох или смесь мха с пеностеклом поровну."}
                      </li>
                      <li>
                        {"Если делишь куст и подрезаешь корни, обработай свежие срезы по шагу выше."}
                      </li>
                    </ul>
                  </div>
                </details>
              </section>
            </div>
          </section>
          <section className={"guide-slide guide-chapter"} data-slide={"drainage"} id={"slide-02"} aria-labelledby={"step-02"}>
            <div className={"chapter-scene"}>
              <div className={"scene-reading"}>
                <div className={"slide-head"}>
                  <h2 id={"step-02"}>
                    <span className={"step-num"}>
                      {"02"}
                    </span>
                    {"Дренаж"}
                  </h2>
                </div>
                <div className={"slide-copy"}>
                  <section className={"guide-step"} aria-labelledby={"step-02"}>
                    <ol data-walk={"drain"}>
                      <li>
                        <strong className={"instruction-lead"}>
                          {"Насыпь керамзит на дно."}
                        </strong>
                        {" В боксе ЗАЗЕМЛИ его количество рассчитано примерно на четверть объёма подходящего горшка."}
                      </li>
                      <li>
                        {"Проверь, что гранулы не закрыли отверстия для стока."}
                      </li>
                    </ol>
                  </section>
                </div>
              </div>
              <figure data-walk={"drain"} className={"story-vignette"}>
                <img src={"/warm-paper/assets/atelier-guide/art/drainage.webp"} alt={"Керамзит ссыпается с лопатки на дно горшка, показанного в разрезе."} width={"1448"} height={"1086"} loading={"lazy"} decoding={"async"} />
              </figure>
            </div>
          </section>
          <section className={"guide-slide guide-chapter narrative-spread"} data-slide={"soil"} id={"slide-03"} aria-labelledby={"step-03"}>
            <div className={"slide-head"}>
              <h2 id={"step-03"}>
                <span className={"step-num"}>
                  {"03"}
                </span>
                {"Грунт и посадка"}
              </h2>
            </div>
            <div className={"slide-copy"}>
              <section className={"guide-step"} aria-labelledby={"step-03"}>
                <ol>
                  <li data-walk={"fit"}>
                    <strong className={"instruction-lead"}>
                      {"Перемешай грунт в миске."}
                    </strong>
                    {" Крупные и мелкие частицы могли разделиться при перевозке."}
                  </li>
                  <li data-walk={"fit"}>
                    <strong className={"instruction-lead"}>
                      {"Насыпь смесь поверх керамзита и примерь растение."}
                    </strong>
                    {" Подсыпь или убери грунт снизу так, чтобы прежняя линия земли на растении оказалась примерно на 2 см ниже края горшка. Этот зазор нужен для полива."}
                  </li>
                  <li data-walk={"plant"}>
                    <strong className={"instruction-lead"}>
                      {"Расправь корни и поставь растение в центр."}
                    </strong>
                    {" Засыпь корни и промежутки вокруг них до прежней линии земли. Часть стебля, которая раньше была над землёй, оставь открытой."}
                  </li>
                  <li data-walk={"plant"} className={"illustrated-instruction"}>
                    <div className={"planting-demonstration"}>
                      <div className={"planting-instruction"}>
                        <strong className={"instruction-lead"}>
                          {"Слегка прижми смесь ладонью, не утрамбовывая."}
                        </strong>
                        {" Поверни горшок и простучи стенки, чтобы грунт осел между корнями."}
                      </div>
                      <figure className={"story-vignette"}>
                        <img src={"/warm-paper/assets/atelier-guide/art-revised/soil-rolled-shirt.webp"} alt={"Фикус в новом горшке. Рука в зелёной перчатке слегка простукивает его стенку."} width={"1448"} height={"1086"} loading={"lazy"} decoding={"async"} />
                      </figure>
                    </div>
                  </li>
                  <li data-walk={"water"}>
                    <strong className={"instruction-lead"}>
                      {"Если пришлось подрезать корни или ты пересаживаешь замиокулькас, отложи первый полив на пару суток."}
                    </strong>
                    {" В остальных случаях после пересадки полей растение и дай воде стечь."}
                  </li>
                  <li data-walk={"water"}>
                    <strong className={"instruction-lead"}>
                      {"После первого полива грунт может осесть."}
                    </strong>
                    {" Опустоши поддон и проверь, не оголились ли корни. Если оголились, досыпь грунта до прежней отметки."}
                  </li>
                </ol>
                <p data-walk={"water"}>
                  {"Понаблюдай, как быстро просыхает грунт между поливами."}
                </p>
                <details data-walk={"water"} className={"guide-note"}>
                  <summary>
                    {"Сохрани остаток грунта"}
                  </summary>
                  <div>
                    <p>
                      {"Оставь немного смеси для досыпки, если грунт осядет после следующих поливов. Небольшие воздушные промежутки вокруг корней нормальны."}
                    </p>
                  </div>
                </details>
              </section>
            </div>
          </section>
          <section className={"guide-slide guide-chapter"} data-slide={"diary"} id={"slide-04"} aria-labelledby={"step-04"}>
            <div className={"chapter-scene"}>
              <div className={"scene-reading"}>
                <div className={"slide-head"}>
                  <h2 id={"step-04"}>
                    <span className={"step-num"}>
                      {"04"}
                    </span>
                    {"Дневник"}
                  </h2>
                </div>
                <div className={"slide-copy"}>
                  <section className={"guide-step"} data-walk={"diary"} aria-labelledby={"step-04"}>
                    <p className={"guide-diary-note"}>
                      <strong>
                        {"Если пересаживаешь с боксом ЗАЗЕМЛИ,"}
                      </strong>
                      {" открой дневник для своего растения."}
                    </p>
                    <ol>
                      <li>
                        {"Запиши имя растения и дату пересадки."}
                      </li>
                      <li>
                        {"Открой страницу III «Первые 14 дней после пересадки»."}
                      </li>
                    </ol>
                    <p>
                      {"Возвращайся к дневнику в течение года. В нём подсказки по уходу в разные сезоны."}
                    </p>
                  </section>
                </div>
              </div>
              <figure data-walk={"diary"} className={"story-vignette"}>
                <img src={"/warm-paper/assets/atelier-guide/art-revised/diary-writing.webp"} alt={"Фикус и снятые зелёные перчатки рядом с раскрытым дневником. Рука дописывает строку на странице."} width={"1448"} height={"1086"} loading={"lazy"} decoding={"async"} />
              </figure>
            </div>
          </section>
        </div>
      </div>
      <section className={"guide-collection"} aria-labelledby={"guide-collection"}>
        <p id={"walk-done"} role={"status"} tabIndex={-1} hidden>
          {"Пересадка завершена."}
        </p>
        <h2 id={"guide-collection"}>
          {"Земля, в которой корням есть чем дышать"}
        </h2>
        <p>
          {"Семь готовых рецептур, каждая под своё растение."}
        </p>
        <JourneyLink className={"book-cta"} href={"/#soils"}>
          {"Выбрать грунт →"}
        </JourneyLink>
      </section>
    </>
  );
}
