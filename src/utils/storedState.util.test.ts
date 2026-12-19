import { act, renderHook } from "@testing-library/react";
import { LS_KEYS } from "../constants/localStorage.constants";
import useOrderSetting from "../hooks/useOrderSetting";
import store from "../store";
import { emptyTodoStore } from "./todoStorage.util";
import { LOCAL_CHANGE } from "./storageEvents.util";
import { applyStoredKeys, readSettings } from "./storedState.util";

beforeEach(() => {
  localStorage.clear();
});

test("reads replaced data into the store without saving it back", () => {
  // Not in the shape the app saves, so saving would rewrite it.
  const stored = JSON.stringify({ ...emptyTodoStore(), extra: 1 });
  localStorage.setItem(LS_KEYS.todos, stored);
  localStorage.setItem(LS_KEYS.dark_mode, "true");
  applyStoredKeys(store.dispatch, [LS_KEYS.todos, LS_KEYS.dark_mode]);
  expect(store.getState().Todo.entries).toEqual([]);
  expect(store.getState().UIState.isDarkMode).toBe(true);
  expect(localStorage.getItem(LS_KEYS.todos)).toBe(stored);
});

test("settings that can't be read are turned off", () => {
  localStorage.setItem(LS_KEYS.img_data, "{broken");
  localStorage.setItem(LS_KEYS.dark_mode, "1");
  expect(readSettings()).toEqual({
    isDarkMode: false,
    isImgEnabled: false,
    imgData: null,
    isKeepScreen: false,
  });
  localStorage.setItem(LS_KEYS.img_data, "[1]");
  expect(readSettings().imgData).toBeNull();
});

test("an order setting follows replaced storage and reports its own changes", () => {
  const keys = ["a", "b"];
  const { result } = renderHook(() =>
    useOrderSetting(LS_KEYS.general_widgets, keys),
  );
  expect(result.current[0].visible).toEqual(["a", "b"]);

  localStorage.setItem(
    LS_KEYS.general_widgets,
    JSON.stringify({ order: ["b", "a"], visible: ["b"] }),
  );
  // Another key replaced: kept as it is.
  act(() => applyStoredKeys(store.dispatch, [LS_KEYS.character_columns]));
  expect(result.current[0].visible).toEqual(["a", "b"]);
  act(() => applyStoredKeys(store.dispatch, [LS_KEYS.general_widgets]));
  expect(result.current[0]).toEqual({ order: ["b", "a"], visible: ["b"] });

  const onChange = vi.fn();
  window.addEventListener(LOCAL_CHANGE, onChange);
  act(() => result.current[1]({ order: ["a", "b"], visible: [] }));
  window.removeEventListener(LOCAL_CHANGE, onChange);
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(JSON.parse(localStorage.getItem(LS_KEYS.general_widgets)!)).toEqual({
    order: ["a", "b"],
    visible: [],
  });
});
