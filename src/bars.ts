import type { useNavigation } from "./navigation";

type Page = ReturnType<typeof useNavigation>["page"];
type Edges = readonly [top: string, bottom: string];

const dark: Edges = ["#0d090b", "#08060a"];
const felt: Edges = ["#140f0d", "#130f0c"];
const edges: Partial<Record<Page, Edges>> = {
  intro: ["#fb5ea2", "#fb468a"],
  home: dark,
  settings: dark,
  rick: dark,
  // Flight.tsx takes over once the sky opens.
  flight: dark,
  slot: ["#271b13", "#412a1c"],
  prize: ["#271b13", "#412a1c"],
  slope: ["#2376bf", "#102445"],
  gym: ["#080c0f", "#060a0d"],
};

export function edgesOf(page: Page): Edges {
  return edges[page] ?? felt;
}

/**
 * Safari paints its status bar and toolbar with the colour of the page edge.
 * Older versions read theme-color, newer ones the body and fixed edge strips.
 */
export function paintBars([top, bottom]: Edges) {
  const { style } = document.documentElement;
  style.setProperty("--bar-top", top);
  style.setProperty("--bar-bottom", bottom);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", top);
}
