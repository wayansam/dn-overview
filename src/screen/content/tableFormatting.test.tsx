import { TAB_KEY } from "../../constants/Common.constants";
import {
  chooseOption,
  getSelectByLabel,
  openAllPanels,
  renderScreen,
} from "../../testUtils";

// jsdom has no screen width and setupTests' matchMedia matches nothing, which
// hides antd's phone (xs) and wide (sm) columns. Matching every query shows
// both, and also turns on the phones-and-tablets layout (NARROW_QUERY).
const original = window.matchMedia;
beforeEach(() => {
  window.matchMedia = ((query: string) => ({
    ...original(query),
    matches: true,
  })) as typeof window.matchMedia;
});
afterEach(() => {
  window.matchMedia = original;
});

// A run of 4+ digits that isn't part of a decimal or already-grouped number,
// e.g. "5000" or "2642136", but not "5,000" or "0.1234".
const UNGROUPED = /(?<![\d.,])\d{4,}(?![\d.,])/;

const ungroupedCells = (container: HTMLElement) =>
  // Innermost elements only: a cell's textContent joins its lines ("0" and
  // "300" would read as "0300").
  Array.from(container.querySelectorAll("td, td *"))
    .filter((el) => el.children.length === 0)
    .map((el) => el.textContent ?? "")
    .filter((text) => UNGROUPED.test(text));

describe("large numbers in tables use thousands separators", () => {
  test.each([
    TAB_KEY.eqNamedEOD,
    TAB_KEY.jadeErosion,
    TAB_KEY.jadeLunar,
    TAB_KEY.heraldryAncientGoddes,
  ])("%s", (key) => {
    const { container } = renderScreen(key);
    openAllPanels(container);
    expect(container.querySelectorAll("td").length).toBeGreaterThan(0);
    expect(ungroupedCells(container)).toEqual([]);
  });

  test("Erosion Jade Tier 2", () => {
    const { container } = renderScreen(TAB_KEY.jadeErosion);
    chooseOption(getSelectByLabel(container, "Jade Tier"), "Tier 2");
    openAllPanels(container);
    expect(container.textContent).toContain("Tier 2 Table");
    expect(ungroupedCells(container)).toEqual([]);
  });
});

describe("tables that scroll sideways on phones and tablets", () => {
  test.each([
    TAB_KEY.mainCompare,
    TAB_KEY.stageFissionMaze,
    TAB_KEY.stageNSTG,
  ])("%s: the scroll area is a focusable, labelled region", (key) => {
    const { container } = renderScreen(key);
    const region = container.querySelector<HTMLElement>(
      ".ant-table-content[role='region']"
    );
    expect(region).not.toBeNull();
    expect(region!.tabIndex).toBe(0);
    expect(region!.getAttribute("aria-label")).toBeTruthy();
  });
});
