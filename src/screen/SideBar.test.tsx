import { configureStore } from "@reduxjs/toolkit";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { TAB_KEY } from "../constants/Common.constants";
import allReducers from "../slice";
import SideBar, { filterTabGroups } from "./SideBar";

const names = (query: string) =>
  filterTabGroups(query).flatMap((group) => group.children.map((i) => i.name));

describe("filterTabGroups", () => {
  test("an empty search shows every screen", () => {
    expect(names("   ").length).toBeGreaterThan(30);
  });

  test("matches screen names, ignoring case", () => {
    expect(names("JADE")).toContain(TAB_KEY.jadeLunar);
    expect(names("jade")).not.toContain(TAB_KEY.eqKilos);
  });

  test("a group name match shows the whole group", () => {
    expect(names("talisman")).toEqual(
      expect.arrayContaining([TAB_KEY.talismanEternal])
    );
  });

  test("no match leaves no groups", () => {
    expect(filterTabGroups("zzzz")).toEqual([]);
  });
});

test("typing filters the list and Enter opens the first match", () => {
  const store = configureStore({ reducer: allReducers });
  render(
    <Provider store={store}>
      <SideBar />
    </Provider>
  );
  const search = screen.getByLabelText("Search screens");

  act(() => {
    fireEvent.change(search, { target: { value: "kilos" } });
  });
  expect(screen.getByRole("button", { name: TAB_KEY.eqKilos })).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: TAB_KEY.eqAncient })
  ).not.toBeInTheDocument();

  act(() => {
    fireEvent.keyDown(search, { key: "Enter", keyCode: 13 });
  });
  expect(store.getState().UIState.selectedSideBar.key).toBe(TAB_KEY.eqKilos);
  // The search clears once a screen is picked.
  expect(search).toHaveValue("");

  act(() => {
    fireEvent.change(search, { target: { value: "zzzz" } });
  });
  expect(screen.getByText("No screen matches")).toBeInTheDocument();
});
