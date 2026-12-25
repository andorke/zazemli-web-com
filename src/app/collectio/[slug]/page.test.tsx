import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { plants } from "@/content/paper/catalog";
import ProductPage, { generateMetadata, generateStaticParams } from "./page";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}));

it("экспортирует семь прежних адресов", () => {
  expect(generateStaticParams()).toEqual(plants.map(({slug}) => ({slug})));
});

it.each(plants)("$slug имеет свои фото, цены и canonical", async plant => {
  const props = { params: Promise.resolve({ slug: plant.slug }) };
  const { container } = render(await ProductPage(props));
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(`Бокс для ${plant.gen}`);
  expect(container.querySelector(".direct-box-shot")).toHaveAttribute("src", `/warm-paper/assets/box-print/box-${plant.slug}-960.webp`);
  expect(container.querySelectorAll(".box-price-pair")).toHaveLength(plant.volume.length);
  const data = await generateMetadata(props);
  expect(data.alternates?.canonical).toBe(`/collectio/${plant.slug}`);
});

it("неизвестный slug не подменяется монстерой", async () => {
  await expect(ProductPage({ params: Promise.resolve({ slug: "unknown" }) })).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
});

it.each([
  ["ficus", "2,2", "6574930895"],
  ["ficus", "3,5", "6576052793"],
  ["monstera", "2,2", "6576210168"],
  ["monstera", "3,5", "6576177527"],
  ["zamioculcas", "1,2", "6576350630"],
  ["zamioculcas", "2,2", "6576323190"],
  ["zamioculcas", "3,5", "6576294124"],
])("%s на %s л ведёт на артикул %s", async (slug, volume, sku) => {
  history.replaceState(null, "", "/collectio/" + slug + "?utm_source=qr");
  const { container } = render(await ProductPage({ params: Promise.resolve({ slug }) }));
  const button = screen.getByRole("button", { name: new RegExp("^Горшок " + volume + " л") });
  fireEvent.click(button);
  expect(button).toHaveAttribute("aria-pressed", "true");
  const link = container.querySelector<HTMLAnchorElement>(".buy-action")!;
  expect(link).toHaveTextContent(volume + " л");
  const url = new URL(link.href);
  expect(url.pathname).toMatch(new RegExp(sku + "/$"));
  expect(url.searchParams.get("utm_source")).toBe("site");
  expect(location.search).toContain("utm_source=qr");
  history.replaceState(null, "", "/");
});
