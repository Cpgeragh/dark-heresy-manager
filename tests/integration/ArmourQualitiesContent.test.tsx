// tests/integration/ArmourQualitiesContent.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

import { ArmourQualitiesContent } from "../../src/pages/CharacterSheet/ArmourTab/ArmourQualitiesContent";

describe("ArmourQualitiesContent", () => {
  it("explains each quality it is given", () => {
    render(<ArmourQualitiesContent qualities={["Flak", "Mesh"]} />);

    expect(screen.getByText("Flak")).toBeInTheDocument();
    expect(screen.getByText("Mesh")).toBeInTheDocument();
    expect(screen.getByText(/Counts as AP 5 against any hit/)).toBeInTheDocument();
  });

  it("skips a quality that has no recorded description", () => {
    render(<ArmourQualitiesContent qualities={["Flak", "Not A Real Quality"]} />);

    expect(screen.getByText("Flak")).toBeInTheDocument();
    expect(screen.queryByText("Not A Real Quality")).not.toBeInTheDocument();
  });
});
