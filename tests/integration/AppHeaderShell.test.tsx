// tests/integration/AppHeaderShell.test.tsx
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { AppHeaderShell } from "../../src/components/AppHeaderShell";

describe("AppHeaderShell page name", () => {
  it("shows the app's name when the page has none", () => {
    render(<AppHeaderShell />);

    expect(screen.getByText("Dark Heresy Manager")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
  });

  it("shows the page's name as the top heading in place of the app's name", () => {
    render(<AppHeaderShell title="The Lathe Run" />);

    expect(screen.getByRole("heading", { level: 1, name: "The Lathe Run" })).toBeInTheDocument();
    expect(screen.queryByText("Dark Heresy Manager")).not.toBeInTheDocument();
  });

  it("wraps and centres a long name instead of cutting it off", () => {
    render(<AppHeaderShell title="The Very Long Campaign Name That Needs Two Lines" />);

    const name = screen.getByRole("heading", { level: 1 });
    expect(name).toHaveClass("break-words", "text-center", "min-w-0");
    expect(name).not.toHaveClass("truncate");
    expect(name.className).not.toContain("overflow-hidden");
    expect(name.className).not.toContain("whitespace-nowrap");
  });

  it("keeps the left and right buttons on either side of the name", () => {
    render(
      <AppHeaderShell
        title="The Lathe Run"
        left={<button>Back</button>}
        right={<button>Menu</button>}
      />
    );

    const [left, name, right] = Array.from(
      screen.getByRole("banner").firstElementChild?.children ?? []
    );
    expect(left).toContainElement(screen.getByRole("button", { name: "Back" }));
    expect(name).toContainElement(screen.getByRole("heading", { level: 1 }));
    expect(right).toContainElement(screen.getByRole("button", { name: "Menu" }));
  });
});
