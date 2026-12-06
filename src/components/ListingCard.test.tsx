import { render, screen } from "@testing-library/react";
import ListingCard from "./ListingCard";

test("says so when there's nothing to show, instead of an empty box", () => {
  render(
    <ListingCard
      title="Status Increase"
      data={[
        { title: "ATK", value: 0 },
        { title: "HP", value: undefined },
      ]}
    />
  );
  expect(screen.getByText("Nothing to show yet")).toBeInTheDocument();
});

test("lists the values it has", () => {
  render(
    <ListingCard
      title="Status Increase"
      data={[
        { title: "ATK", value: 1200, format: true },
        { title: "HP", value: 0 },
      ]}
    />
  );
  expect(screen.getByText("ATK +1,200")).toBeInTheDocument();
  expect(screen.queryByText("Nothing to show yet")).not.toBeInTheDocument();
});
