import { useCallback } from "react";
import { LS_KEYS } from "../constants/localStorage.constants";
import { useAppDispatch, useAppSelector } from "../hooks";
import { SideBarTab } from "../interface/Common.interface";
import { TodoEntry } from "../interface/Todo.interface";
import { setSelectedSideBar } from "../slice/UIState.reducer";

// Opens the calculator a todo was saved from, with the todo's inputs.
const useTodoNavigation = () => {
  const dispatch = useAppDispatch();
  const isKeepScreen = useAppSelector((state) => state.UIState.isKeepScreen);

  // Stable, so memoized todo cards don't re-render for it.
  return useCallback(
    (entry: TodoEntry) => {
      const tab: SideBarTab = { key: entry.tabKey, name: entry.tabKey };
      dispatch(
        setSelectedSideBar({
          ...tab,
          payload: { todoLoad: { todoId: entry.id } },
        }),
      );
      if (isKeepScreen) {
        // Payload is left out on purpose: a reload should open the calculator
        // fresh, not a todo that may have been deleted since.
        localStorage.setItem(LS_KEYS.last_screen, JSON.stringify(tab));
      }
    },
    [dispatch, isKeepScreen],
  );
};

export default useTodoNavigation;
