import { combineReducers, configureStore } from "@reduxjs/toolkit";
import allReducers from "./slice";
import createSagaMiddleware from "redux-saga";
import rootSaga from "./sagas";
import { saveCharacterStore } from "./utils/characterStorage.util";
import { saveTaskStore } from "./utils/taskStorage.util";
import { saveTodoStore } from "./utils/todoStorage.util";
import { isFromStorage } from "./utils/storageEvents.util";

const rootReducer = combineReducers(allReducers);
const sagaMiddleware = createSagaMiddleware();

const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(sagaMiddleware),
});
sagaMiddleware.run(rootSaga);

// Persist character, task and todo data whenever their slice changes (immutable
// updates mean a reference check is enough). Data just read from storage is
// already there.
let lastCharacterState = store.getState().Character;
let lastTaskState = store.getState().Task;
let lastTodoState = store.getState().Todo;
store.subscribe(() => {
  const { Character, Task, Todo } = store.getState();
  if (Character !== lastCharacterState) {
    lastCharacterState = Character;
    if (!isFromStorage(Character)) saveCharacterStore(Character);
  }
  if (Task !== lastTaskState) {
    lastTaskState = Task;
    if (!isFromStorage(Task)) saveTaskStore(Task);
  }
  if (Todo !== lastTodoState) {
    lastTodoState = Todo;
    if (!isFromStorage(Todo)) saveTodoStore(Todo);
  }
});

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = typeof store.dispatch;

export default store;
