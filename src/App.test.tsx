import { render, screen } from "@testing-library/react";
import App from "./App";
import { TAB_GROUP_LIST, TAB_KEY } from "./constants/Common.constants";
import { syncClient } from "./utils/syncClient.util";

test("renders the default screen title", () => {
  render(<App />);
  const defaultTab = TAB_GROUP_LIST[0].children[0];
  expect(
    screen.getByRole("heading", { level: 3, name: defaultTab.name })
  ).toBeInTheDocument();
});

test("opens Setting when coming back from signing in", () => {
  vi.spyOn(syncClient, "isConfigured").mockReturnValue(true);
  vi.spyOn(syncClient, "isSignInReturn").mockReturnValue(true);
  render(<App />);
  expect(
    screen.getByRole("heading", { level: 3, name: TAB_KEY.setting })
  ).toBeInTheDocument();
  vi.restoreAllMocks();
});
