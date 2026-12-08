import { render, screen } from "@testing-library/react";
import { PatchNoteLink, PatchNoteSection } from "./PatchNoteLink";

const expectSafeExternalLink = (name: string, href: string) => {
  const link = screen.getByRole("link", { name });
  expect(link).toHaveAttribute("href", href);
  expect(link).toHaveAttribute("target", "_blank");
  // Stops the opened page reaching back to this one.
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
  return link;
};

describe("PatchNoteLink", () => {
  test("shows the default heading before a safe external link", () => {
    const { container } = render(
      <PatchNoteLink href="https://example.com/a" label="Patch A" />,
    );
    expect(container.querySelector("p")).toHaveTextContent(
      "Patch Note related Patch A",
    );
    expectSafeExternalLink("Patch A", "https://example.com/a");
  });

  test("uses the heading given", () => {
    render(
      <PatchNoteLink
        href="https://example.com/a"
        label="Patch A"
        heading="See also"
      />,
    );
    expect(screen.getByText(/See also/)).toBeInTheDocument();
    expect(screen.queryByText(/Patch Note related/)).not.toBeInTheDocument();
  });
});

describe("PatchNoteSection", () => {
  const entries = [
    { href: "https://example.com/a", label: "Patch A" },
    { href: "https://example.com/b", label: "Patch B" },
  ];

  test("lists every entry as a safe link under the default heading", () => {
    render(<PatchNoteSection entries={entries} />);
    expect(screen.getByText("Patch Note related :")).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expectSafeExternalLink("Patch A", "https://example.com/a");
    expectSafeExternalLink("Patch B", "https://example.com/b");
  });

  test("uses the heading given, and shows only it with no entries", () => {
    render(<PatchNoteSection entries={[]} heading="Notes" />);
    expect(screen.getByText("Notes")).toBeInTheDocument();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });
});
