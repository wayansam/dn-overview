import { CSSProperties, ReactNode, useEffect, useRef } from "react";

interface ScrollableTableRegionProps {
  // Names the region for screen readers, e.g. "Stats table".
  label: string;
  // True while the table scrolls sideways (antd `scroll.x` is set).
  scrollable: boolean;
  style?: CSSProperties;
  children: ReactNode;
}

// With `scroll.x`, antd scrolls its own `.ant-table-content`, which has no
// focusable element, so keyboard users can't reach the hidden columns
// (axe `scrollable-region-focusable`, WCAG 2.1.1). This makes that element a
// labelled, focusable region while the table scrolls.
const ScrollableTableRegion = ({
  label,
  scrollable,
  style,
  children,
}: ScrollableTableRegionProps) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const areas =
      ref.current?.querySelectorAll<HTMLElement>(".ant-table-content") ?? [];
    areas.forEach((el) => {
      if (scrollable) {
        el.tabIndex = 0;
        el.setAttribute("role", "region");
        el.setAttribute("aria-label", label);
      } else {
        el.removeAttribute("tabindex");
        el.removeAttribute("role");
        el.removeAttribute("aria-label");
      }
    });
  }, [scrollable, label]);

  return (
    <div ref={ref} style={{ overflowX: "auto", ...style }}>
      {children}
    </div>
  );
};

export default ScrollableTableRegion;
