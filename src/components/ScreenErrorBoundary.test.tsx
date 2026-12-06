import { render, screen } from "@testing-library/react";
import ScreenErrorBoundary from "./ScreenErrorBoundary";

const Throws = ({ message }: { message: string }) => {
  throw new Error(message);
};

// React logs caught render errors; keep the test output readable.
beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("renders the screen when nothing goes wrong", () => {
  render(
    <ScreenErrorBoundary>
      <p>Screen content</p>
    </ScreenErrorBoundary>
  );
  expect(screen.getByText("Screen content")).toBeInTheDocument();
});

test.each([
  "Failed to fetch dynamically imported module: /assets/KilosEqContent-1.js",
  "Importing a module script failed.",
  "error loading dynamically imported module",
])("a screen whose code is gone after a deploy offers a reload: %s", (message) => {
  render(
    <ScreenErrorBoundary>
      <Throws message={message} />
    </ScreenErrorBoundary>
  );
  expect(
    screen.getByText("A new version of DN Overview is available")
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument();
});

test("any other error stays inside the screen", () => {
  render(
    <ScreenErrorBoundary>
      <Throws message="Cannot read properties of undefined" />
    </ScreenErrorBoundary>
  );
  expect(screen.getByText("This screen ran into a problem")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument();
});
