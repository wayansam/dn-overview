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

// useEffect that skips the values a todo was loaded with. Equipment screens
// copy their screen-wide From/To into every row whenever it changes, which on
// mount would overwrite the rows a todo restored. Compares the values rather
// than counting runs, so StrictMode's repeated mount effect is skipped too.
export const useEffectUnlessLoaded = (
  effect: () => void,
  deps: DependencyList,
  isLoaded: boolean,
) => {
  const loadedDeps = useRef<DependencyList | null>(isLoaded ? deps : null);
  useEffect(() => {
    const skip = loadedDeps.current;
    if (skip && skip.every((value, idx) => Object.is(value, deps[idx]))) {
      return;
    }
    loadedDeps.current = null;
    effect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
};
