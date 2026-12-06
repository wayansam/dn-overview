import { useSyncExternalStore } from "react";

// Below antd's "md" breakpoint, where the sidebar collapses: phones.
export const PHONE_QUERY = "(max-width: 767.98px)";

// Whether a media query matches, updated when it changes. Unlike antd's
// Grid.useBreakpoint, it's right on the first render, so a layout chosen with
// it doesn't jump after mount.
export const useMediaQuery = (query: string) =>
  useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches
  );
