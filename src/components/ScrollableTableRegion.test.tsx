import { render } from "@testing-library/react";
import { Table } from "antd";
import ScrollableTableRegion from "./ScrollableTableRegion";

const columns = [{ title: "Name", dataIndex: "name" }];
const data = [{ key: 1, name: "row" }];

const renderRegion = (scrollable: boolean, label = "Stats") =>
  render(
    <ScrollableTableRegion label={label} scrollable={scrollable}>
      <Table
        columns={columns}
        dataSource={data}
        pagination={false}
        scroll={scrollable ? { x: "max-content" } : undefined}
      />
    </ScrollableTableRegion>
  );

const scrollArea = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(".ant-table-content")!;

test("makes the table's scroll area a focusable, labelled region", () => {
  const { container } = renderRegion(true);
  const area = scrollArea(container);
  expect(area.tabIndex).toBe(0);
  expect(area.getAttribute("role")).toBe("region");
  expect(area.getAttribute("aria-label")).toBe("Stats");
});

test("adds no tab stop while the table doesn't scroll", () => {
  const { container } = renderRegion(false);
  const area = scrollArea(container);
  expect(area.hasAttribute("tabindex")).toBe(false);
  expect(area.hasAttribute("role")).toBe(false);
  expect(area.hasAttribute("aria-label")).toBe(false);
});

test("follows changes to scrollable and label", () => {
  const { container, rerender } = render(
    <ScrollableTableRegion label="Stats" scrollable={false}>
      <Table columns={columns} dataSource={data} pagination={false} />
    </ScrollableTableRegion>
  );
  rerender(
    <ScrollableTableRegion label="All floors" scrollable>
      <Table
        columns={columns}
        dataSource={data}
        pagination={false}
        scroll={{ x: "max-content" }}
      />
    </ScrollableTableRegion>
  );
  const area = scrollArea(container);
  expect(area.tabIndex).toBe(0);
  expect(area.getAttribute("aria-label")).toBe("All floors");

  rerender(
    <ScrollableTableRegion label="All floors" scrollable={false}>
      <Table columns={columns} dataSource={data} pagination={false} />
    </ScrollableTableRegion>
  );
  expect(scrollArea(container).hasAttribute("tabindex")).toBe(false);
});

test("keeps the wrapper's own style and scrolls sideways itself", () => {
  const { container } = render(
    <ScrollableTableRegion
      label="Stats"
      scrollable={false}
      style={{ marginBottom: 10 }}
    >
      <span>child</span>
    </ScrollableTableRegion>
  );
  const wrapper = container.firstElementChild as HTMLElement;
  expect(wrapper.style.overflowX).toBe("auto");
  expect(wrapper.style.marginBottom).toBe("10px");
});
