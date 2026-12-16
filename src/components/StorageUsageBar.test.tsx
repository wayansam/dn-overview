import { render, screen } from "@testing-library/react";
import * as usageUtil from "../utils/storageUsage.util";
import StorageUsageBar from "./StorageUsageBar";

afterEach(() => vi.restoreAllMocks());

const renderAt = (
  percent: number,
  level: usageUtil.StorageLevel,
) => {
  vi.spyOn(usageUtil, "getStorageUsage").mockReturnValue({
    used: 2048,
    percent,
    level,
    parts: [{ label: "Todos", size: 2048 }],
  });
  render(<StorageUsageBar />);
};

test("shows the size, percent and parts without a warning", () => {
  renderAt(0.04, "ok");
  expect(screen.getByText("2.0 KB of about 5 MB used")).toBeInTheDocument();
  expect(screen.getByText("<1%")).toBeInTheDocument();
  expect(screen.getByText("Todos: 2.0 KB")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("warns when getting full", () => {
  renderAt(85, "warning");
  expect(screen.getByRole("alert")).toHaveTextContent("getting full");
});

test("says changes may not be saved when almost full", () => {
  renderAt(97, "critical");
  expect(screen.getByRole("alert")).toHaveTextContent("may not be saved");
});

test("explains when storage is blocked", () => {
  vi.spyOn(usageUtil, "getStorageUsage").mockReturnValue(null);
  render(<StorageUsageBar />);
  expect(screen.getByRole("alert")).toHaveTextContent("Storage is blocked");
});
