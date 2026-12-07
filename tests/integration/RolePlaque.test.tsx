import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { RolePlaque } from "../../src/pages/CampaignOverview/RolePlaque";
import { uiRoleLabel, uiRoleName, uiRolePlaque } from "../../src/ui/styles/editableStyles";

describe("RolePlaque", () => {
  it("shows the role as a red heading with the name under it", () => {
    render(<RolePlaque role="Game Master" name="Vex" />);

    const heading = screen.getByRole("heading", { level: 3, name: "Game Master" });
    const name = screen.getByText("Vex");
    expect(name).toHaveClass(...uiRoleName.split(" "));
    expect(heading.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("centres the label and the name, and lets a long name wrap", () => {
    const { container } = render(<RolePlaque role="Game Master" name="Vex" />);

    expect(container.firstElementChild).toHaveClass(...uiRolePlaque.split(" "));
    expect(screen.getByRole("heading", { name: "Game Master" })).toHaveClass(
      ...uiRoleLabel.split(" ")
    );
    expect(screen.getByText("Vex")).toHaveClass("break-words");
  });

  it("has no box round it", () => {
    const { container } = render(<RolePlaque role="Inquisitor" name="Thrun" />);

    expect(container.querySelector(".rounded-lg")).toBeNull();
    expect(container.firstElementChild?.className.split(" ")).not.toContain("border");
  });
});
