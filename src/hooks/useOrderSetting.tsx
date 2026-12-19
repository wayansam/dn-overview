import { useEffect, useState } from "react";
import {
  OrderSetting,
  loadOrderSetting,
  saveOrderSetting,
} from "../utils/orderSetting.util";
import { STORAGE_REPLACED } from "../utils/storageEvents.util";

// An order setting, kept up to date when storage is replaced (cloud sync,
// another tab), and a function that changes and saves it. `keys` must not
// change between renders (a module constant).
const useOrderSetting = (storageKey: string, keys: string[]) => {
  const [setting, setSetting] = useState(() =>
    loadOrderSetting(storageKey, keys),
  );
  useEffect(() => {
    const onReplaced = (event: Event) => {
      if ((event as CustomEvent<string[]>).detail.includes(storageKey)) {
        setSetting(loadOrderSetting(storageKey, keys));
      }
    };
    window.addEventListener(STORAGE_REPLACED, onReplaced);
    return () => window.removeEventListener(STORAGE_REPLACED, onReplaced);
  }, [storageKey, keys]);
  const changeSetting = (value: OrderSetting) => {
    setSetting(value);
    saveOrderSetting(storageKey, value);
  };
  return [setting, changeSetting] as const;
};

export default useOrderSetting;
