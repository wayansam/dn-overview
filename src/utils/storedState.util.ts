// Brings the running app in line with localStorage after something other than
// the app's own screens replaced it: a cloud download, or another tab.
import { LS_KEYS } from "../constants/localStorage.constants";
import { replaceCharacterStore } from "../slice/Character.reducer";
import { applyWeeklyReset, replaceTaskStore } from "../slice/Task.reducer";
import { replaceTodoStore } from "../slice/Todo.reducer";
import { ImageData, applySettings } from "../slice/UIState.reducer";
import type { AppDispatch } from "../store";
import { loadCharacterStore } from "./characterStorage.util";
import { markFromStorage, notifyReplaced } from "./storageEvents.util";
import { loadTaskStore } from "./taskStorage.util";
import { loadTodoStore } from "./todoStorage.util";

const readImageData = (raw: string | null): ImageData | null => {
  try {
    const parsed = raw ? JSON.parse(raw) : null;
    return typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

// Display settings as saved, with anything unreadable turned off.
export const readSettings = () => ({
  isDarkMode: localStorage.getItem(LS_KEYS.dark_mode) === "true",
  isImgEnabled: localStorage.getItem(LS_KEYS.img_enabled) === "true",
  imgData: readImageData(localStorage.getItem(LS_KEYS.img_data)),
  isKeepScreen: localStorage.getItem(LS_KEYS.keep_screen) === "true",
});

const SETTING_KEYS: string[] = [
  LS_KEYS.dark_mode,
  LS_KEYS.img_enabled,
  LS_KEYS.img_data,
  LS_KEYS.keep_screen,
];

// Reads these keys again through their loaders, as a page reload would.
export const applyStoredKeys = (dispatch: AppDispatch, keys: string[]) => {
  if (!keys.length) return;
  if (keys.includes(LS_KEYS.characters)) {
    dispatch(replaceCharacterStore(markFromStorage(loadCharacterStore())));
  }
  if (keys.includes(LS_KEYS.tasks)) {
    dispatch(replaceTaskStore(markFromStorage(loadTaskStore())));
    dispatch(applyWeeklyReset());
  }
  if (keys.includes(LS_KEYS.todos)) {
    dispatch(replaceTodoStore(markFromStorage(loadTodoStore())));
  }
  if (keys.some((key) => SETTING_KEYS.includes(key))) {
    dispatch(applySettings(readSettings()));
  }
  notifyReplaced(keys);
};
