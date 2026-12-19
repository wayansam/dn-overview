// Signals between writers of localStorage and the parts of the app that keep
// a copy of it in memory.

// Fired with the keys replaced by something other than the app's own screens
// (cloud sync, another tab), for screens that keep their own copy.
export const STORAGE_REPLACED = "dn-storage-replaced";
// Fired by writers of localStorage that don't go through the Redux store, so
// cloud sync notices the change.
export const LOCAL_CHANGE = "dn-local-change";

export const notifyLocalChange = () =>
  window.dispatchEvent(new Event(LOCAL_CHANGE));

export const notifyReplaced = (keys: string[]) =>
  window.dispatchEvent(
    new CustomEvent<string[]>(STORAGE_REPLACED, { detail: keys }),
  );

// Slice states just read from storage: saving them back would only rewrite
// the same data, possibly normalized, which would then look like a change.
const fromStorage = new WeakSet<object>();
export const isFromStorage = (state: object) => fromStorage.has(state);
export const markFromStorage = <T extends object>(state: T) => {
  fromStorage.add(state);
  return state;
};
