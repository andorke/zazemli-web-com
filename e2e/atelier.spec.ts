import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("zazemli-consent", "necessary"));
});

test("Ателье: грунт и рецепт меняются в одной рамке без сдвига", async ({ page }) => {
  await page.goto("/lab#rec-monstera");
  await page.evaluate(() => document.fonts.ready);
  const stage = page.locator("[data-soil-morph=lab]");
  await expect(stage).toHaveAttribute("data-plant", "monstera");
  const dimensions = () => page.evaluate(() =>
    ["#mix-title", ".lab-soil-morph", "#lab-product", "#glossary-title"].map((selector) => {
      const { x, y, width, height } = document.querySelector(selector)!.getBoundingClientRect();
      return [x, y + scrollY, width, height].map(Math.round);
    }),
  );
  const before = await dimensions();
  const choose = page.locator("#lab-plant-picker").getByRole("button", { name: "Замиокулькас", exact: true });
  await choose.click();
  const active = stage.locator("canvas[data-animating]");
  await expect(active).toBeVisible();
  const crop = await active.evaluate((canvas) => {
    const image = canvas.parentElement!.querySelector("svg")!.getBoundingClientRect();
    const frame = canvas.getBoundingClientRect();
    return [frame.left - image.left, frame.top - image.top, frame.width - image.width, frame.height - image.height].map(Math.round);
  });
  expect(crop).toEqual([0, 0, 0, 0]);
  await expect(page.locator("#mix-title")).toHaveText("Смесь для монстеры");
  await expect(stage).toHaveAttribute("data-plant", "zamioculcas");
  await expect(page.locator("#mix-title")).toHaveText("Смесь для замиокулькаса");
  expect(await dimensions()).toEqual(before);
  await expect(choose).toHaveAttribute("aria-pressed", "true");
});

test("Ателье: смена состава подхватывает морф грунта", async ({ page }) => {
  await page.goto("/lab?plant=monstera");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => document.fonts.ready);
  const result = await page.evaluate(async () => {
    const stage = document.querySelector<HTMLElement>(".lab-soil-morph")!;
    const list = document.querySelector("#lab-list")!;
    const select = document.querySelector<HTMLButtonElement>('#lab-plant-picker [data-plant="aglaonema"]')!;
    const previousTop = list.querySelector('[data-id="zeolite"]')!.getBoundingClientRect().top;
    select.click();

    let outgoing = false;
    let moving = false;
    let incoming = false;
    const end = performance.now() + 2200;
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame);
      const moss = list.querySelector('[data-id="moss"]');
      const acid = list.querySelector('[data-id="acid"]');
      const zeolite = list.querySelector('[data-id="zeolite"]');
      if (stage.querySelector("canvas[data-animating]") && moss) {
        outgoing ||= moss.getAnimations().some(({ effect }) =>
          effect instanceof KeyframeEffect && effect.getKeyframes().some((frame) => Number(frame.opacity) < 0.9),
        );
      }
      if (stage.dataset.plant === "aglaonema" && acid && zeolite) {
        const transform = getComputedStyle(zeolite).transform;
        const top = zeolite.getBoundingClientRect().top;
        moving ||= transform !== "none" && Math.abs(top - previousTop) > 1;
        incoming ||= Number(getComputedStyle(acid).opacity) < 0.95;
        if (outgoing && moving && incoming) break;
      }
    }
    return { outgoing, moving, incoming };
  });
  expect(result).toEqual({ outgoing: true, moving: true, incoming: true });
});

test("Ателье: уменьшенное движение сразу обновляет состав", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/lab?plant=monstera");
  const stage = page.locator(".lab-soil-morph");
  await page.locator('#lab-plant-picker [data-plant="aglaonema"]').click();
  await expect(stage).toHaveAttribute("data-plant", "aglaonema");
  await expect(stage.locator("canvas[data-animating]")).toHaveCount(0);
  await expect(page.locator('#lab-list button[data-id="acid"]')).toBeVisible();
  expect(await page.locator("#lab-list").evaluate(list => list.getAnimations({ subtree: true }).length)).toBe(0);
});

test("Ателье: верхний биогумус и нижний торф выделяются отдельно", async ({ page }) => {
  for (const slug of ["ficus", "aglaonema", "spathiphyllum", "zamioculcas", "epipremnum"]) {
    await page.mouse.move(0, 0);
    await page.goto("/lab?plant=" + slug + "#rec-" + slug);
    const stage = page.locator("[data-soil-morph=lab]");
    await expect(stage).toHaveAttribute("data-plant", slug);
    const peat = stage.locator("#lab-zones [data-region=peat]");
    const humus = stage.locator("#lab-zones [data-region=humus]");
    await expect(peat).toHaveAttribute("data-active", "true");
    await expect(humus).toHaveAttribute("data-active", "false");
    await expect(stage.locator("#lab-zones [data-active=true]")).toHaveCount(1);

    await page.locator("#lab-list button[data-id=humus]").click();
    await expect(humus).toHaveAttribute("data-active", "true");
    await expect(peat).toHaveAttribute("data-active", "false");
    const regions = await stage.locator("#lab-zones :is([data-region=humus], [data-region=peat])").evaluateAll((nodes) =>
      Object.fromEntries(nodes.map((region) => [region.getAttribute("data-region"), Number(region.getAttribute("y"))])),
    );
    expect(regions.humus).toBeLessThan(regions.peat);
  }
});

test("Ателье: выбор растения и формата держит размер товарного кадра", async ({ page }) => {
  await page.goto("/?plant=monstera#formats");
  const photo = page.locator("#product-photo");
  const dimensions = () => photo.evaluate((element) => {
    const { width, height, x, y } = element.getBoundingClientRect();
    return { width, height, x, y: y + window.scrollY };
  });
  const before = await dimensions();
  await page.locator('.direct-chips button[data-slug="epipremnum"]').click();
  await expect(page.locator("#formats")).toHaveAttribute("data-plant", "epipremnum");
  expect(await dimensions()).toEqual(before);
  await page.locator(".direct-chips").getByRole("button", { name: "Фикус", exact: true }).click();
  await expect(page.locator("#formats")).toHaveAttribute("data-plant", "ficus");
  expect(await dimensions()).toEqual(before);
  await page.getByRole("button", { name: "Только грунт" }).click();
  await expect(page).toHaveURL(/#soils$/);
  expect(await dimensions()).toEqual(before);
});

test("Ателье: гайд читает по шагам и возвращает фокус", async ({ page }, testInfo) => {
  const isMobile = testInfo.project.name === "mobile";
  await page.goto(isMobile ? "/guide" : "/guide#peresadka/things");
  const opener = page.getByRole("button", { name: "Пошаговый гайд" });
  if (isMobile) await opener.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Шаг 1 из 10");
  await dialog.getByRole("button", { name: /Дальше/ }).click();
  await expect(dialog).toContainText("Шаг 2 из 10");
  await page.keyboard.press("Escape");
  await expect(isMobile ? opener : page.locator("#guide-title")).toBeFocused();
});

test("Ателье: большой разворот дневника открывается из комплектации", async ({ page }, testInfo) => {
  await page.goto("/?plant=monstera#formats");
  const opener = page.getByRole("button", { name: "Рассмотреть разворот" });
  await opener.click();
  const reader = page.getByRole("dialog");
  await expect(reader).toBeVisible();
  const isMobile = testInfo.project.name === "mobile";
  await reader.getByRole("button", { name: isMobile ? "Печатная страница" : "Крупный текст" }).click();
  await expect(reader.getByRole("button", { name: isMobile ? "Крупный текст" : "Печатная страница" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
});

test("Ателье: заявка на товар помнит растение и формат", async ({ page }) => {
  const submitted: unknown[] = [];
  await page.route("**/api/waitlist/product", async (route) => {
    submitted.push(route.request().postDataJSON());
    await route.fulfill({ json: { saved: true, mode: "live", duplicate: false } });
  });
  await page.goto("/?plant=ficus#soils");
  await page.getByRole("textbox", { name: "Твоя почта" }).fill("check@example.test");
  const opener = page.getByRole("button", { name: "Сообщить о появлении" });
  await opener.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Грунт для фикуса");
  await expect(dialog).toContainText("check@example.test");
  for (const checkbox of await dialog.getByRole("checkbox").all()) await checkbox.check();
  await dialog.getByRole("button", { name: "Подтвердить", exact: true }).click();
  await expect.poll(() => submitted).toEqual([
    expect.objectContaining({ plant_slug: "ficus", format: "soil", consent_pdn: true, consent_mail: true }),
  ]);
  await expect(dialog).toBeHidden();
  await expect(page.locator('[data-launch-result="product"]')).toContainText("check@example.test");
});

test("Бокс: схема, распаковка и лаборатория сохраняют выбранный объём", async ({ page }) => {
  await page.goto("/collectio/ficus?utm_source=qr");
  const buy = page.locator(".buy-action");
  await expect(buy).toHaveAttribute("href", /6576052793\//);
  await page.getByRole("button", { name: "Как выбрать", exact: true }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: /2,2 л/ }).click();
  await sheet.getByRole("button", { name: /Выбрать 2,2 л/ }).click();
  await expect(buy).toHaveAttribute("href", /6574930895\//);
  const unpack = page.getByRole("button", { name: "Что внутри" });
  await unpack.click();
  await expect(sheet.locator("[data-part]")).toHaveCount(7);
  await sheet.getByRole("button", { name: "Дневник", exact: true }).click();
  await expect(sheet).toContainText("Дневник");
  await page.keyboard.press("Escape");
  await expect(unpack).toBeFocused();
  await page.getByRole("button", { name: "Рассмотреть фото" }).click();
  await expect(sheet.getByRole("img")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator(".atelier-recipe-link").click();
  await expect(page.locator("#lab-product")).toContainText("боксу");
  await page.locator("#lab-product").click();
  await expect(buy).toHaveAttribute("href", /6574930895\//);
  expect(new URL(page.url()).searchParams.get("utm_source")).toBe("qr");
});

test("Бокс: при смене растения отсутствующий размер не подменяется", async ({ page }) => {
  await page.goto("/?plant=zamioculcas#boxes");
  await page.getByRole("button", { name: /^Горшок 1,2 л/ }).click();
  await page.locator(".direct-chips [data-slug=ficus]").click();
  await expect(page.locator("#formats")).toHaveAttribute("data-plant", "ficus");
  await expect(page.locator(".buy-action")).toHaveCount(0);
  await expect(page.locator(".pot-warning")).toContainText("1,2 л");
  await page.getByRole("button", { name: /^Горшок 3,5 л/ }).click();
  await expect(page.locator(".buy-action")).toHaveAttribute("href", /6576052793\//);
});
