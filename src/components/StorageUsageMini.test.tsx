import { configureStore } from "@reduxjs/toolkit";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { TAB_KEY } from "../constants/Common.constants";
import { LS_KEYS } from "../constants/localStorage.constants";
import allReducers from "../slice";
import { importTodos } from "../slice/Todo.reducer";
import { setIsKeepScreen } from "../slice/UIState.reducer";
import * as usageUtil from "../utils/storageUsage.util";
import StorageUsageMini from "./StorageUsageMini";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

const usageAt = (percent: number): usageUtil.StorageUsage => ({
  used: 2048,
  percent,
  level: "ok",
  parts: [],
});

const renderMini = () => {
  const store = configureStore({ reducer: allReducers });
  render(
    <Provider store={store}>
      <StorageUsageMini />
    </Provider>,
  );
  return store;
};

test("shows the percent and opens Setting", () => {
  vi.spyOn(usageUtil, "getStorageUsage").mockReturnValue(usageAt(12));
  const store = renderMini();
  act(() => {
    store.dispatch(setIsKeepScreen(true));
  });
  fireEvent.click(screen.getByRole("button", { name: /Storage.*12%/ }));
  expect(store.getState().UIState.selectedSideBar.key).toBe(TAB_KEY.setting);
  expect(localStorage.getItem(LS_KEYS.last_screen)).toContain(TAB_KEY.setting);
});

test("measures again when saved data changes", () => {
  const spy = vi
    .spyOn(usageUtil, "getStorageUsage")
    .mockReturnValue(usageAt(12));
  const store = renderMini();
  spy.mockReturnValue(usageAt(34));
  act(() => {
    store.dispatch(importTodos({ entries: [], mode: "replace" }));
  });
  expect(screen.getByRole("button")).toHaveTextContent("34%");
});

test("is hidden when storage is blocked", () => {
  vi.spyOn(usageUtil, "getStorageUsage").mockReturnValue(null);
  renderMini();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
