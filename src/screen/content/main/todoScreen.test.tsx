// Saving a calculator to the Todo list and loading it back.
import { configureStore } from "@reduxjs/toolkit";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { TAB_KEY } from "../../../constants/Common.constants";
import { LS_KEYS } from "../../../constants/localStorage.constants";
import allReducers from "../../../slice";
import { addCharacter } from "../../../slice/Character.reducer";
import { addTodo, importTodos } from "../../../slice/Todo.reducer";
import { setSelectedSideBar } from "../../../slice/UIState.reducer";
import {
  chooseOptionAt,
  getSelectByLabel,
  materialAmounts,
  renderScreen,
  selectAllRows,
} from "../../../testUtils";
import TodoContent from "./TodoContent";

vi.mock("@ant-design/plots", () => ({
  Line: () => <div data-testid="chart" />,
}));

beforeEach(() => localStorage.clear());

const click = (element: HTMLElement) =>
  act(() => {
    fireEvent.click(element);
  });

const openTab = (store: ReturnType<typeof renderScreen>["store"], key: string) =>
  act(() => {
    store.dispatch(setSelectedSideBar({ key, name: key }));
  });

// Saves through the "Save to Todo" button of the calculator, at `index` when
// the screen has several.
const saveToTodo = async (title: string, index = 0) => {
  click(screen.getAllByRole("button", { name: /Save to Todo/ })[index]);
  const dialog = await screen.findByRole("dialog", { name: "Save to Todo" });
  const input = within(dialog).getByLabelText("Title");
  fireEvent.change(input, { target: { value: title } });
  await act(async () => {
    fireEvent.click(within(dialog).getByRole("button", { name: /Save|Update/ }));
  });
};

const loadTodo = (title: string) => {
  click(screen.getByRole("button", { name: `Open ${title} in calculator` }));
};

const nonZero = (container: HTMLElement) =>
  materialAmounts(container).filter((amount) => amount !== 0);

// Each calculator: either filled in through its controls, or (for inputs
// jsdom can't drive, like sliders) opened with a seeded todo. `section` is
// the calculator within the tab, for tabs that have several.
interface RoundTrip {
  key: string;
  section?: string;
  fill?: (container: HTMLElement) => void;
  seed?: Record<string, unknown>;
}

const checkToggle = (label: string) =>
  click(screen.getByRole("checkbox", { name: label }));

// Every equipment row, over From..To.
const fillTable =
  (from: number, to: number | "last", extra?: () => void) =>
  (container: HTMLElement) => {
    selectAllRows(container);
    chooseOptionAt(getSelectByLabel(container, "From"), from);
    chooseOptionAt(getSelectByLabel(container, "To"), to);
    extra?.();
  };

const fillRange =
  (from: number, to: number | "last", extra?: () => void) =>
  (container: HTMLElement) => {
    chooseOptionAt(getSelectByLabel(container, "From"), from);
    chooseOptionAt(getSelectByLabel(container, "To"), to);
    extra?.();
  };

const roundTrips: RoundTrip[] = [
  {
    key: TAB_KEY.eqAncient,
    fill: fillTable(3, 12, () =>
      chooseOptionAt(getSelectByLabel(document.body, "Version"), 1),
    ),
  },
  {
    key: TAB_KEY.eqKilos,
    fill: fillTable(2, "last", () => checkToggle("Include Craft mats")),
  },
  {
    key: TAB_KEY.eqNamedEOD,
    fill: (container) => {
      selectAllRows(container);
      checkToggle("Include Craft Mats");
    },
  },
  { key: TAB_KEY.eqBoneDragon, fill: fillTable(1, "last") },
  { key: TAB_KEY.eqGoldDragon, fill: fillTable(1, "last") },
  { key: TAB_KEY.eqIonaAcc, fill: fillTable(1, "last") },
  { key: TAB_KEY.eqRubinartAcc, fill: fillTable(1, "last") },
  { key: TAB_KEY.eqSpunGold, fill: fillTable(1, "last") },
  { key: TAB_KEY.paradoxEquipment, fill: fillTable(1, "last") },
  {
    key: TAB_KEY.jadeGoldDragon,
    fill: fillTable(1, "last", () => checkToggle("Include Craft mats")),
  },
  { key: TAB_KEY.miscConversion, fill: fillTable(1, "last") },
  {
    key: TAB_KEY.jadeErosion,
    seed: { range: [3, 17], craft: true, tier: false },
  },
  {
    key: TAB_KEY.jadeErosion,
    seed: { range: [12, 20], craft: false, tier: true, grade: 2 },
  },
  {
    key: TAB_KEY.eqSpunGold,
    seed: {
      selectedRowKeys: ["1", "6"],
      rows: [
        { key: "1", from: 1, to: 5, craft: 0 },
        { key: "6", from: 0, to: 4, craft: 0 },
      ],
      from: 0,
      to: 5,
      craftTier: 0,
      spunTier: 2,
    },
  },
  {
    key: TAB_KEY.paradoxSkillJade,
    fill: fillRange(2, 8, () => checkToggle("Include buying the jade")),
  },
  ...[TAB_KEY.broochVelskud, TAB_KEY.broochNerwin, TAB_KEY.broochTerramai].map(
    (key) => ({ key, fill: fillRange(0, "last") }),
  ),
  {
    key: TAB_KEY.heraldryGolden,
    seed: { range: [1, 3], heraldryKey: "x", countFailures: true },
  },
  {
    key: TAB_KEY.heraldryAncientGoddes,
    seed: { range: [2, 9], convertToFrag: true, invenAB: 3, invenABF: 7 },
  },
  { key: TAB_KEY.talismanParadox, seed: { range: [1, 6], blessed: true } },
  ...["Baofa", "Umbala", "Meluka", "Titanion"].map((section) => ({
    key: TAB_KEY.talismanBlackDragon,
    section,
    seed: { range: [1, 4] },
  })),
  { key: TAB_KEY.talismanEternal, section: "World", seed: { range: [2, 8] } },
  { key: TAB_KEY.talismanEternal, section: "Pain", seed: { range: [1, 4] } },
  {
    key: TAB_KEY.jadeDeepVariant,
    section: "Unique",
    seed: { range: [2, 9], craft: true, evoLegend: true, evoAncient: false },
  },
  {
    key: TAB_KEY.jadeDeepVariant,
    section: "Legend / Ancient",
    seed: { from: 5, to: 30 },
  },
  {
    key: TAB_KEY.jadeCollapse,
    seed: {
      items: [
        {
          type: "Attack",
          listEnhance: [
            { amt: 2, range: [0, 10], craft: true },
            { amt: 1, range: [3, 15] },
          ],
        },
        { type: "Defense", listEnhance: [{ amt: 4, range: [1, 5] }] },
      ],
    },
  },
  {
    key: TAB_KEY.jadeLunar,
    section: "Craft",
    // Quantity starts at Min, which is 0 jades per slot.
    fill: fillTable(0, "last", () => {
      click(screen.getByText("Max"));
      checkToggle("Change Tiger Orb to Mats");
    }),
  },
  {
    key: TAB_KEY.jadeLunar,
    section: "Enhance",
    seed: {
      items: [
        {
          type: "Defense",
          listEnhance: [{ amt: 3, range: [0, 20], evolve: true }],
        },
      ],
    },
  },
  {
    key: TAB_KEY.miscBestie,
    seed: {
      items: [
        { type: "Mount", listEnhance: [{ range: [0, 20], version: "v2" }] },
        { type: "Spirit", listEnhance: [{ range: [5, 30], version: "v1" }] },
      ],
      star: "Shining Bestie Star",
    },
  },
  {
    key: TAB_KEY.miscBestie,
    seed: {
      items: [
        {
          type: "Mount",
          listEnhance: [
            { range: [0, 30], version: "v4" },
            { range: [2, 10], version: "p2v1" },
          ],
        },
      ],
      star: "Faded Bestie Star",
      starP2: "Unbeatable Bestie Star",
    },
  },
  ...[
    "Dreamy Dragon Jade",
    "Blood Moon Dragon Jade",
    "Verdure Dragon Jade",
    "Ancient Dragon Jade",
    "Dimensional Dragon Jade",
    "Otherworldly Dragon Jade",
    "[Transcendence] Dreamy Dragon Jade",
  ].map((section) => ({
    key: TAB_KEY.jadeSkill,
    section,
    seed: { range: [2, 12] },
  })),
];

// Opens `key` as Load would, with a todo holding `state`.
const renderLoaded = (
  key: string,
  state: Record<string, unknown>,
  section?: string,
) => {
  const view = renderScreen(TAB_KEY.mainTodo);
  act(() => {
    view.store.dispatch(
      addTodo({
        title: "Seeded",
        tabKey: key,
        section,
        materials: { Gold: 1 },
        state,
      }),
    );
  });
  loadTodo("Seeded");
  return view;
};

// Saves through the Save to Todo button that was loaded with the todo
// (it offers to update it), for screens with several calculators.
const updateLoadedTodo = async () => {
  for (const button of screen.getAllByRole("button", { name: /Save to Todo/ })) {
    click(button);
    const dialog = await screen.findByRole("dialog", { name: "Save to Todo" });
    const update = within(dialog).queryByRole("button", { name: "Update" });
    if (update) {
      await act(async () => {
        fireEvent.click(update);
      });
      return;
    }
    click(within(dialog).getByRole("button", { name: "Cancel" }));
  }
  throw new Error("No Save to Todo button was loaded with the todo");
};

const label = ({ key, section }: RoundTrip) =>
  section ? `${key} - ${section}` : key;

describe.each(roundTrips.map((item) => ({ ...item, name: label(item) })))(
  "$name",
  ({ key, section, fill, seed }) => {
    test("loads back the inputs it was saved with", async () => {
      let view: ReturnType<typeof renderScreen>;
      if (seed) {
        view = renderLoaded(key, seed, section);
        await updateLoadedTodo();
      } else {
        view = renderScreen(key);
        fill?.(view.container);
        // The first calculator on the screen, e.g. Lunar's Craft.
        await saveToTodo("Seeded");
      }
      const { container, store } = view;
      const [saved] = store.getState().Todo.entries;
      expect(saved).toMatchObject({ tabKey: key, section });
      expect(Object.keys(saved.materials).length).toBeGreaterThan(0);
      if (seed?.range) expect(saved.state.range).toEqual(seed.range);
      const shown = nonZero(container);

      // Loading and saving again changes nothing.
      openTab(store, TAB_KEY.mainTodo);
      loadTodo("Seeded");
      expect(store.getState().UIState.selectedSideBar.key).toBe(key);
      if (!section) expect(nonZero(container)).toEqual(shown);
      await updateLoadedTodo();
      const { entries } = store.getState().Todo;
      expect(entries).toHaveLength(1);
      expect(entries[0].materials).toEqual(saved.materials);
      expect(entries[0].state).toEqual(saved.state);
    });

    test("falls back to the defaults on bad saved inputs", () => {
      renderLoaded(
        key,
        {
          selectedRowKeys: "everything",
          rows: [{ key: "1", from: "a", to: Infinity }, null, 5],
          from: 9999,
          to: -5,
          range: ["x", 1],
          craft: "yes",
          items: { not: "a list" },
        },
        section,
      );
      expect(
        screen.getAllByRole("button", { name: /Save to Todo/ }).length,
      ).toBeGreaterThan(0);
    });
  },
);

test("per-row ranges are kept when loading, not reset to From/To", async () => {
  const rows = [
    { key: "1", from: 2, to: 9 },
    { key: "6", from: 0, to: 20 },
  ];
  const { store } = renderLoaded(TAB_KEY.eqAncient, {
    selectedRowKeys: ["1", "6"],
    rows,
    from: 0,
    to: 20,
  });
  await saveToTodo("Seeded");
  const [entry] = store.getState().Todo.entries;
  expect(entry.state.rows).toEqual(expect.arrayContaining(rows));
  expect(entry.state.selectedRowKeys).toEqual(["1", "6"]);
});

describe("Todo screen", () => {
  const seed = (store: ReturnType<typeof renderScreen>["store"]) => {
    act(() => {
      store.dispatch(
        addCharacter({ name: "Alice", level: 100, classId: "gladiator" }, false),
      );
    });
    const characterId = store.getState().Character.characters[0].id;
    act(() => {
      store.dispatch(
        addTodo({
          title: "Ancient armor",
          tabKey: TAB_KEY.eqAncient,
          characterId,
          materials: { "Helm Fragment": 10, Gold: 100 },
          state: {},
        }),
      );
      store.dispatch(
        addTodo({
          title: "Skill jade",
          tabKey: TAB_KEY.jadeErosion,
          note: "for pvp",
          materials: { "Erosion Fragment": 5, Gold: 50 },
          state: {},
        }),
      );
    });
  };

  // Small screens (jsdom has no width) show the summary behind a switch.
  const showSummary = () =>
    click(screen.getByText(/^Items needed \(/));

  const summaryAmount = (name: string) => {
    showSummary();
    const panel = screen.getByLabelText("Items needed");
    const amount = within(panel).getByText(name).nextElementSibling?.textContent;
    // Back to the list for the rest of the test.
    click(screen.getByText(/^Todos \(/));
    return amount;
  };

  // Export / Import live in one dropdown menu.
  const transferAction = async (label: string) => {
    click(screen.getByRole("button", { name: /Export \/ Import/ }));
    click(await screen.findByRole("menuitem", { name: new RegExp(label) }));
  };

  test("starts empty", () => {
    renderScreen(TAB_KEY.mainTodo);
    expect(screen.getByText(/No todo yet/)).toBeInTheDocument();
  });

  test("small screens switch between the list and the summary", () => {
    const { store } = renderScreen(TAB_KEY.mainTodo);
    seed(store);
    expect(screen.getByText("Todos (2)")).toBeInTheDocument();
    expect(screen.queryByLabelText("Items needed")).not.toBeInTheDocument();

    showSummary();
    expect(screen.getByLabelText("Items needed")).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Todo /)).not.toBeInTheDocument();

    click(screen.getByText("Todos (2)"));
    expect(screen.getAllByLabelText(/^Todo /)).toHaveLength(2);
  });

  test("wide screens show the list and the summary side by side", () => {
    const { matchMedia } = window;
    // Every breakpoint matches, like a large desktop window.
    window.matchMedia = (query: string) =>
      ({ ...matchMedia(query), matches: true }) as MediaQueryList;
    try {
      const { store } = renderScreen(TAB_KEY.mainTodo);
      seed(store);
      expect(screen.queryByText("Todos (2)")).not.toBeInTheDocument();
      expect(screen.getByLabelText("Items needed")).toBeInTheDocument();
      expect(screen.getAllByLabelText(/^Todo /)).toHaveLength(2);
    } finally {
      window.matchMedia = matchMedia;
    }
  });

  test("fills the page area so only the list scrolls", () => {
    // An 800px page area, scrolled in by the layout, with the screen
    // starting 100px down it.
    const scroller = document.createElement("div");
    scroller.style.overflowY = "auto";
    Object.defineProperty(scroller, "clientHeight", { value: 800 });
    document.body.appendChild(scroller);
    const rect = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        return { top: this === scroller ? 0 : 100 } as DOMRect;
      });
    try {
      const store = configureStore({ reducer: allReducers });
      seed(store);
      render(
        <Provider store={store}>
          <TodoContent />
        </Provider>,
        { container: scroller },
      );
      const root = scroller.firstElementChild as HTMLElement;
      // 800 - 100 above it - 44 for the content card's bottom space.
      expect(root.style.height).toBe("656px");
      const list = screen.getAllByLabelText(/^Todo /)[0].closest(
        "[style*='overflow-y']",
      ) as HTMLElement;
      expect(list.style.overflowY).toBe("auto");
    } finally {
      rect.mockRestore();
      scroller.remove();
    }
  });

  test("deletes a todo from its menu after confirming", async () => {
    const { store } = renderScreen(TAB_KEY.mainTodo);
    seed(store);
    click(
      screen.getByRole("button", { name: "More actions for Skill jade" }),
    );
    click(await screen.findByRole("menuitem", { name: /Delete/ }));
    const dialog = await screen.findByRole("dialog");
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    });
    expect(store.getState().Todo.entries.map((it) => it.title)).toEqual([
      "Ancient armor",
    ]);
  });

  test("sums the materials of the todos shown", () => {
    const { store } = renderScreen(TAB_KEY.mainTodo);
    seed(store);
    expect(summaryAmount("Gold")).toBe("150");
    expect(summaryAmount("Helm Fragment")).toBe("10");
  });

  test("searches by title, note, character and material", () => {
    const { store } = renderScreen(TAB_KEY.mainTodo);
    seed(store);
    const search = screen.getByLabelText("Search todo");
    const shown = () =>
      screen.queryAllByLabelText(/^Todo /).map((card) => card.getAttribute("aria-label"));

    fireEvent.change(search, { target: { value: "pvp" } });
    expect(shown()).toEqual(["Todo Skill jade"]);
    fireEvent.change(search, { target: { value: "alice" } });
    expect(shown()).toEqual(["Todo Ancient armor"]);
    fireEvent.change(search, { target: { value: "erosion frag" } });
    expect(shown()).toEqual(["Todo Skill jade"]);
    expect(summaryAmount("Gold")).toBe("50");
    fireEvent.change(search, { target: { value: "nothing like this" } });
    expect(screen.getByText("No todo matches the search")).toBeInTheDocument();
  });

  test("done todos leave the active list and the summary", () => {
    const { store } = renderScreen(TAB_KEY.mainTodo);
    seed(store);
    const card = screen.getByLabelText("Todo Skill jade");
    click(within(card).getByRole("checkbox", { name: "Done Skill jade" }));
    expect(screen.queryByLabelText("Todo Skill jade")).not.toBeInTheDocument();
    expect(summaryAmount("Gold")).toBe("100");
    expect(store.getState().Todo.entries.find((it) => it.title === "Skill jade")?.done).toBe(true);
  });

  test("saves to localStorage through the store", async () => {
    const { container, store } = renderScreen(TAB_KEY.eqAncient);
    selectAllRows(container);
    await saveToTodo("Persisted");
    // renderScreen uses its own store, so save as the app's store would.
    const { saveTodoStore, loadTodoStore } = await import(
      "../../../utils/todoStorage.util"
    );
    saveTodoStore(store.getState().Todo);
    expect(localStorage.getItem(LS_KEYS.todos)).toContain("Persisted");
    expect(loadTodoStore().entries[0].title).toBe("Persisted");
  });

  test("exports and imports the list as text", async () => {
    const { store } = renderScreen(TAB_KEY.mainTodo);
    seed(store);
    await transferAction("Export as text");
    const text = (screen.getByLabelText("Todo text") as HTMLTextAreaElement)
      .value;

    // Import into a list that only has a different todo.
    act(() => {
      store.dispatch(importTodos({ entries: [], mode: "replace" }));
      store.dispatch(
        addTodo({
          title: "Kept",
          tabKey: TAB_KEY.eqKilos,
          materials: { Gold: 1 },
          state: {},
        }),
      );
    });
    await transferAction("Import text");
    fireEvent.change(screen.getByLabelText("Todo text to import"), {
      target: { value: text },
    });
    click(screen.getByRole("button", { name: "Import" }));
    click(await screen.findByRole("button", { name: "Add" }));

    expect(store.getState().Todo.entries.map((item) => item.title)).toEqual([
      "Skill jade",
      "Ancient armor",
      "Kept",
    ]);
  });

  test("rejects pasted text that is not an export", async () => {
    renderScreen(TAB_KEY.mainTodo);
    await transferAction("Import text");
    fireEvent.change(screen.getByLabelText("Todo text to import"), {
      target: { value: "{}" },
    });
    click(screen.getByRole("button", { name: "Import" }));
    expect(screen.getByText("This is not a Todo export.")).toBeInTheDocument();
  });

  test("keeps the calculator's warnings and flags them in the summary", async () => {
    const { container, store } = renderScreen(TAB_KEY.eqAncient);
    selectAllRows(container);
    chooseOptionAt(getSelectByLabel(container, "To"), 12);
    await saveToTodo("Risky");
    const warning = "From +11 onward, your accessory might break";
    expect(store.getState().Todo.entries[0].warnings).toEqual([warning]);

    openTab(store, TAB_KEY.mainTodo);
    const card = screen.getByLabelText("Todo Risky");
    expect(within(card).getByText(warning, { exact: false })).toBeInTheDocument();
    showSummary();
    expect(
      within(screen.getByLabelText("Items needed")).getByText(
        /1 todo\(s\) have warnings/,
      ),
    ).toBeInTheDocument();
  });

  test("marks the items that may need more, naming each todo once", async () => {
    const { store } = renderScreen(TAB_KEY.mainTodo);
    seed(store);
    const risky = {
      title: "Gold Dragon",
      tabKey: TAB_KEY.eqGoldDragon,
      materials: { Gold: 5 },
      warnings: ["might fail"],
      state: {},
    };
    act(() => {
      store.dispatch(addTodo(risky));
      store.dispatch(addTodo(risky));
    });
    showSummary();
    const panel = screen.getByLabelText("Items needed");
    // Only Gold comes from the todos with warnings.
    const [marked, ...rest] = within(panel).getAllByLabelText(/may need more/);
    expect(rest).toHaveLength(0);
    expect(marked).toHaveTextContent("160");

    click(marked);
    expect(
      await screen.findByText("May need more for: Gold Dragon ×2"),
    ).toBeInTheDocument();
  });

  test("keeps the rate summary's might-fail tags as warnings", async () => {
    const { container, store } = renderScreen(TAB_KEY.eqIonaAcc);
    selectAllRows(container);
    chooseOptionAt(getSelectByLabel(container, "To"), "last");
    await saveToTodo("Iona");
    expect(store.getState().Todo.entries[0].warnings).toEqual([
      "Necklace, Earring, Ring 1, Ring 2 might fail",
    ]);
  });

  test("keeps Deeply Rooted Legend / Ancient's might-fail summary", async () => {
    const { store } = renderLoaded(
      TAB_KEY.jadeDeepVariant,
      { from: 0, to: 50 },
      "Legend / Ancient",
    );
    await updateLoadedTodo();
    expect(store.getState().Todo.entries[0].warnings).toEqual([
      "Enhancing to +10, +20, +30, +40, +50 might fail",
    ]);
  });

  test("saves what the calculator was set to and shows it on the card", async () => {
    const { container, store } = renderScreen(TAB_KEY.eqIonaAcc);
    selectAllRows(container);
    chooseOptionAt(getSelectByLabel(container, "To"), "last");
    await saveToTodo("Iona");
    const [details] = store.getState().Todo.entries[0].details ?? [];
    expect(details).toMatch(/^Necklace, Earring, Ring 1, Ring 2: .+ → .+$/);

    openTab(store, TAB_KEY.mainTodo);
    const card = screen.getByLabelText("Todo Iona");
    expect(within(card).getByText(details)).toBeInTheDocument();
    // It is searchable too.
    fireEvent.change(screen.getByLabelText("Search todo"), {
      target: { value: "ring 2" },
    });
    expect(screen.getByLabelText("Todo Iona")).toBeInTheDocument();
  });

  test("names the item a dropdown picks, e.g. the heraldry", async () => {
    const { container, store } = renderScreen(TAB_KEY.heraldryGolden);
    chooseOptionAt(getSelectByLabel(container, "Heraldry"), 1);
    await saveToTodo("Golden");
    const { details = [] } = store.getState().Todo.entries[0];
    expect(details.some((line) => /^Heraldry: \S/.test(line))).toBe(true);
    expect(details.some((line) => /^Plate: \S/.test(line))).toBe(true);
    expect(details.some((line) => line.includes(" → "))).toBe(true);
  });

  test("saves no warnings when the calculator shows none", async () => {
    const { container, store } = renderScreen(TAB_KEY.eqAncient);
    selectAllRows(container);
    chooseOptionAt(getSelectByLabel(container, "To"), 5);
    await saveToTodo("Safe");
    expect(store.getState().Todo.entries[0].warnings).toBeUndefined();
  });

  test("loading again offers to update the same todo", async () => {
    const { container, store } = renderScreen(TAB_KEY.eqAncient);
    selectAllRows(container);
    await saveToTodo("First");
    openTab(store, TAB_KEY.mainTodo);
    loadTodo("First");
    chooseOptionAt(getSelectByLabel(container, "To"), 5);
    await saveToTodo("First, updated");

    const { entries } = store.getState().Todo;
    expect(entries).toHaveLength(1);
    expect(entries[0].title).toBe("First, updated");
    expect(entries[0].state.to).toBe(5);
  });
});
