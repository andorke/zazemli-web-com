/* eslint-disable @next/next/no-css-tags -- Каждый HTML-вход загружает каскад своей страницы. */
export function PaperStyle({
  page,
  atelierGuide = false,
}: {
  page: "home" | "lab" | "guide" | "diary" | "privacy" | "terms" | "missing";
  atelierGuide?: boolean;
}) {
  return (
    <>
      <link
        rel="stylesheet"
        href={`/warm-paper/styles/${page}.css${page === "home" ? "?v=5" : ""}`}
        precedence="paper"
      />
      <link
        rel="stylesheet"
        href="/warm-paper/styles/launch.css?v=4"
        precedence="paper-launch"
      />
      {atelierGuide && (
        <link rel="stylesheet" href="/warm-paper/styles/atelier-guide.css" precedence="atelier-guide" />
      )}
      {page === "diary" && (
        <link rel="stylesheet" href="/warm-paper/styles/atelier-subscription.css" precedence="atelier-subscription" />
      )}
      <link rel="stylesheet" href="/warm-paper/styles/atelier.css" precedence="atelier" />
      {page === "home" && (
        <link rel="stylesheet" href="/warm-paper/styles/box.css?v=2" precedence="atelier-box" />
      )}
    </>
  );
}
