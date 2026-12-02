// User data, persisted to localStorage (src/utils/todoStorage.util.tsx).

// A calculator's inputs as plain JSON. Each calculator writes its own shape
// and checks it when loading, since every calculator has different inputs.
export type TodoCalculatorState = Record<string, unknown>;

export interface TodoEntry {
  id: string;
  title: string;
  // The calculator that made it: its sidebar tab, plus which of the tab's
  // calculators for tabs that have several (e.g. Black Dragon's Baofa).
  tabKey: string;
  section?: string;
  characterId?: string;
  note?: string;
  // Material name -> amount at save time (zeros left out), for the summary
  // without opening the calculator.
  materials: Record<string, number>;
  // Calculator warnings shown at save time, e.g. "might fail" above a
  // level, since the materials then assume every attempt succeeds.
  warnings?: string[];
  // What the calculator was set to, e.g. "Heraldry: Attack", "Lv.0 → Lv.4",
  // so the todo says what it is for without opening it.
  details?: string[];
  state: TodoCalculatorState;
  done?: boolean;
  // Server time.
  createdAt: string;
  updatedAt: string;
}

export interface TodoStore {
  version: number;
  entries: TodoEntry[];
}
