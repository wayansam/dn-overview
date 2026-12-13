import { DependencyList, useEffect, useRef, useState } from "react";
import { useAppSelector } from "../hooks";
import { TodoEntry } from "../interface/Todo.interface";

const useLoadingTodoId = () =>
  useAppSelector(
    (state) => state.UIState.selectedSideBar.payload?.todoLoad?.todoId,
  );

// The todo opened from the Todo tab with Load, when it belongs to this
// calculator. Read once when the calculator mounts, so its inputs can start
// from the todo's saved state; later edits to the todo don't move them.
export const useTodoLoad = (
  tabKey: string,
  section?: string,
): TodoEntry | undefined => {
  const todoId = useLoadingTodoId();
  const entries = useAppSelector((state) => state.Todo.entries);
  const [loaded] = useState(() =>
    todoId
      ? entries.find(
          (item) =>
            item.id === todoId &&
            item.tabKey === tabKey &&
            item.section === section,
        )
      : undefined,
  );
  return loaded;
};

// Which of the tab's calculators the loading todo is for, so a screen with
// several can open that one's panel.
export const useTodoLoadSection = (tabKey: string) => {
  const todoId = useLoadingTodoId();
  const entries = useAppSelector((state) => state.Todo.entries);
  const [section] = useState(() => {
    const found = todoId
      ? entries.find((item) => item.id === todoId && item.tabKey === tabKey)
      : undefined;
    return found ? (found.section ?? "") : undefined;
  });
  return section;
};

// useEffect for copying screen-wide settings (From, To, Craft...) into every
// row. The effect gets one flag per dep saying whether it changed, so a screen
// copies only the setting the user just changed and keeps the rows' other
// values, such as a From set by hand. It skips the values a todo was loaded
// with, which would otherwise overwrite the restored rows on mount, and runs
// only when a value changed, so StrictMode's repeated mount effect is skipped.
export const useEffectUnlessLoaded = (
  effect: (changed: boolean[]) => void,
  deps: DependencyList,
  isLoaded: boolean,
) => {
  const prevDeps = useRef<DependencyList | null>(isLoaded ? deps : null);
  useEffect(() => {
    const prev = prevDeps.current;
    prevDeps.current = deps;
    const changed = deps.map(
      (value, idx) => !prev || !Object.is(prev[idx], value),
    );
    if (changed.some(Boolean)) {
      effect(changed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
};
