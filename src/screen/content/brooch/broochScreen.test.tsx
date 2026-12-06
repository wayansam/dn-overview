import { screen } from "@testing-library/react";
import { TAB_KEY } from "../../../constants/Common.constants";
import { chooseOptionAt, getSelectByLabel, renderScreen } from "../../../testUtils";

beforeEach(() => localStorage.clear());

// Skill ATK only exists at the higher brooch levels.
test("the Skill ATK box only shows when the range reaches a Skill ATK bonus", () => {
  const { container } = renderScreen(TAB_KEY.broochNerwin);
  expect(screen.queryByText("Dragon Jade Skill ATK")).not.toBeInTheDocument();
  expect(screen.queryByText("From -")).not.toBeInTheDocument();

  chooseOptionAt(getSelectByLabel(container, "To"), "last");
  expect(screen.getByText("Dragon Jade Skill ATK")).toBeInTheDocument();
  expect(screen.getByText("From None")).toBeInTheDocument();
  expect(screen.getByText(/^To Otherworldly Dragon Jade Skill ATK/)).toBeInTheDocument();
});
