import { PayloadAction, createSlice } from "@reduxjs/toolkit";
import { TODO_LIMIT } from "../constants/Todo.constants";
import { TodoEntry, TodoStore } from "../interface/Todo.interface";
import { generateId } from "../utils/characterStorage.util";
import { loadTodoStore } from "../utils/todoStorage.util";
import { getServerTimestamp } from "../utils/weeklyReset.util";

export type NewTodo = Omit<TodoEntry, "id" | "createdAt" | "updatedAt">;
// What a todo's owner can change after saving; the calculator it came from
// stays the same.
export type TodoChanges = Partial<
  Pick<
    TodoEntry,
    | "title"
    | "characterId"
    | "note"
    | "materials"
    | "warnings"
    | "details"
    | "state"
    | "done"
  >
>;

const TodoSlice = createSlice({
  name: "Todo",
  initialState: loadTodoStore,
  reducers: {
    addTodo: {
      reducer: (state, action: PayloadAction<TodoEntry>) => {
        if (state.entries.length >= TODO_LIMIT) return;
        state.entries.unshift(action.payload);
      },
      prepare: (entry: NewTodo) => {
        const now = getServerTimestamp();
        return {
          payload: { ...entry, id: generateId(), createdAt: now, updatedAt: now },
        };
      },
    },
    // Optional fields set to undefined are cleared (e.g. no character).
    updateTodo: {
      reducer: (
        state,
        action: PayloadAction<{ id: string; changes: TodoChanges; date: string }>,
      ) => {
        const { id, changes, date } = action.payload;
        const index = state.entries.findIndex((item) => item.id === id);
        if (index === -1) return;
        state.entries[index] = {
          ...state.entries[index],
          ...changes,
          updatedAt: date,
        };
      },
      prepare: (id: string, changes: TodoChanges) => ({
        payload: { id, changes, date: getServerTimestamp() },
      }),
    },
    deleteTodo: (state, action: PayloadAction<string>) => {
      state.entries = state.entries.filter(
        (item) => item.id !== action.payload,
      );
    },
    // "merge" keeps this list and adds the imported todos, replacing the
    // ones with the same id; "replace" drops this list first.
    importTodos: (
      state,
      action: PayloadAction<{ entries: TodoEntry[]; mode: "merge" | "replace" }>,
    ) => {
      const { entries, mode } = action.payload;
      if (mode === "replace") {
        state.entries = entries.slice(0, TODO_LIMIT);
        return;
      }
      const importedIds = new Set(entries.map((item) => item.id));
      state.entries = [
        ...entries,
        ...state.entries.filter((item) => !importedIds.has(item.id)),
      ].slice(0, TODO_LIMIT);
    },
    // Data replaced in storage (cloud sync, another tab), already loaded.
    replaceTodoStore: (_state, action: PayloadAction<TodoStore>) =>
      action.payload,
  },
});

export const TodoReducer = TodoSlice.reducer;
export const { addTodo, updateTodo, deleteTodo, importTodos, replaceTodoStore } =
  TodoSlice.actions;
