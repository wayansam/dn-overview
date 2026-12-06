// Smoke test: every sidebar tab opens a real screen and renders without
// crashing. Catches screens broken by data or dependency changes, and tabs
// added to the sidebar without a screen behind them.
import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { TAB_GROUP_LIST } from "../../constants/Common.constants";
import { LS_KEYS } from "../../constants/localStorage.constants";
import { RELEASE_NOTES } from "../../constants/ReleaseNotes.constants";
import { latestNoteDate } from "../../components/ReleaseNotes";
import allReducers from "../../slice";
import { setSelectedSideBar } from "../../slice/UIState.reducer";
import MainContent from "./MainContent";
import { preloadAllScreens } from "./screens";

// jsdom has no canvas to draw on, so charts are stubbed out.
vi.mock("@ant-design/charts", () => ({
  Line: () => <div data-testid="chart" />,
}));

// Screens load on demand; loading them all first lets each render synchronously.
beforeAll(() => preloadAllScreens());

// Tabs listed in the sidebar on purpose before their screen exists; they
// show the "Crafting..." placeholder. Remove a tab here once it's built.
const WORK_IN_PROGRESS: string[] = [];

const tabs = TAB_GROUP_LIST.flatMap((group) =>
  group.children.map((tab) => ({ ...tab, group: group.name }))
);

const renderTab = (tab: (typeof tabs)[number]) => {
  const store = configureStore({ reducer: allReducers });
  store.dispatch(setSelectedSideBar(tab));
  return render(
    <Provider store={store}>
      <MainContent />
    </Provider>
  );
};

beforeEach(() => localStorage.clear());

test.each(tabs.filter((tab) => !WORK_IN_PROGRESS.includes(tab.key)))(
  "$group › $name renders",
  (tab) => {
    const { container } = renderTab(tab);
    expect(screen.queryByText("Crafting...")).not.toBeInTheDocument();
    expect(container).not.toBeEmptyDOMElement();
  }
);

test.each(tabs.filter((tab) => WORK_IN_PROGRESS.includes(tab.key)))(
  "$group › $name is still a placeholder",
  (tab) => {
    renderTab(tab);
    expect(screen.getByText("Crafting...")).toBeInTheDocument();
  }
);

// The "What's new" popup: shown once per release to returning visitors.
describe("what's new popup", () => {
  const general = tabs[0];
  const latest = latestNoteDate(RELEASE_NOTES);

  test("a first visit only records the current release", () => {
    renderTab(general);
    expect(screen.queryByText("What's new")).not.toBeInTheDocument();
    expect(localStorage.getItem(LS_KEYS.last_seen_release)).toBe(String(latest));
  });

  test("a returning visitor sees what changed since their last visit", async () => {
    localStorage.setItem(LS_KEYS.last_seen_release, "20000101");
    renderTab(general);
    expect(await screen.findByText("What's new")).toBeInTheDocument();
    expect(localStorage.getItem(LS_KEYS.last_seen_release)).toBe(String(latest));
  });

  test("nothing shows when there's nothing new", () => {
    localStorage.setItem(LS_KEYS.last_seen_release, String(latest));
    renderTab(general);
    expect(screen.queryByText("What's new")).not.toBeInTheDocument();
  });

  test("an unreadable saved value counts as a first visit", () => {
    localStorage.setItem(LS_KEYS.last_seen_release, "not a date");
    renderTab(general);
    expect(screen.queryByText("What's new")).not.toBeInTheDocument();
  });
});
