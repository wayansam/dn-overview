import { CharacterReducer } from "./Character.reducer";
import { TaskReducer } from "./Task.reducer";
import { TodoReducer } from "./Todo.reducer";
import { UIStateReducer } from "./UIState.reducer";

const allReducers = {
  UIState: UIStateReducer,
  Character: CharacterReducer,
  Task: TaskReducer,
  Todo: TodoReducer,
};

export default allReducers;
