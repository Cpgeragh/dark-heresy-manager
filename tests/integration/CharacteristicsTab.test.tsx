// tests/integration/CharacteristicsTab.test.tsx
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

import { CharacteristicsTab } from "../../src/pages/CharacterSheet/CharacteristicsTab";
import { getCharacteristicModifierTotals } from "../../src/mechanics/corruption/characteristicModifierTotals";
import { CHARACTERISTIC_BONUS_DIVISOR } from "../../src/constants/gameRules";
import { colourGlowCardRed } from "../../src/ui/styles/colourTokens";
import {
  uiSectionHeaderText,
  uiStackCardParts,
  uiStackSection,
} from "../../src/ui/styles/editableStyles";
import { MOUSE_POINTER_QUERY } from "../../src/hooks/useMediaQuery";
import { uiCompactCellPadding } from "../../src/ui/styles/paddingStyles";
import type { CharField } from "../../src/types/Character";
import type { Characteristics, CorruptionBlock } from "../../src/types/Character";

// Totals chosen so every derived value is unique and verifiable.
// ag=55 → AB=5 → Half=5, Full=10, Charge=15, Run=30
// fel=99 → FB=9  int=66 → IB=6
const TOTALS: Record<keyof Characteristics, number> = {
  ws: 11,
  bs: 22,
  s: 33,
  t: 44,
  ag: 55,
  int: 66,
  per: 77,
  wp: 88,
  fel: 99,
};

const BLANK_FIELD: CharField = { base: 0, advances: 0 };

function getCharField(_key: keyof Characteristics): CharField {
  return BLANK_FIELD;
}

// Mirrors the real useCharacterHelpers.getEffectiveCharTotal/getCharBonus formulas,
// so tests exercise the same adjustment math production code uses, driven by `corruption`.
function renderTab(
  getCharTotal = vi.fn((k: keyof Characteristics) => TOTALS[k]),
  corruption: CorruptionBlock = { points: 0, malignancies: [] },
  talents?: React.ComponentProps<typeof CharacteristicsTab>["talents"]
) {
  const modifierTotals = getCharacteristicModifierTotals(corruption, talents);
  const getEffectiveCharTotal = vi.fn((k: keyof Characteristics) =>
    Math.max(1, getCharTotal(k) + (modifierTotals[k] ?? 0))
  );
  const getCharBonus = vi.fn((k: keyof Characteristics) =>
    Math.floor(getEffectiveCharTotal(k) / CHARACTERISTIC_BONUS_DIVISOR)
  );

  return render(
    <CharacteristicsTab
      getCharField={getCharField}
      getEffectiveCharTotal={getEffectiveCharTotal}
      getCharBonus={getCharBonus}
      editable={false}
      corruption={corruption}
      talents={talents}
      updateCharacteristic={() => {}}
    />
  );
}

describe("CharacteristicsTab", () => {
  it("records Characteristic Advance cost against the current named rank", async () => {
    const user = userEvent.setup();
    const updateCharacteristic = vi.fn();
    const fields: Characteristics = {
      ws: { base: 30, advances: 0 },
      bs: BLANK_FIELD,
      s: BLANK_FIELD,
      t: BLANK_FIELD,
      ag: BLANK_FIELD,
      int: BLANK_FIELD,
      per: BLANK_FIELD,
      wp: BLANK_FIELD,
      fel: BLANK_FIELD,
    };
    render(
      <CharacteristicsTab
        getCharField={(key) => fields[key]}
        getEffectiveCharTotal={(key) => fields[key].base}
        getCharBonus={(key) => Math.floor(fields[key].base / CHARACTERISTIC_BONUS_DIVISOR)}
        editable
        corruption={{ points: 0, malignancies: [] }}
        career="Guardsman"
        rank="Conscript"
        updateCharacteristic={updateCharacteristic}
      />
    );

    const advance = screen
      .getAllByRole("button", { name: "Weapon Skill (WS) advance 1 of 4, 100 XP" })
      .find((button) => !button.hasAttribute("disabled"));
    expect(advance).toBeDefined();
    await user.click(advance!);
    await user.click(screen.getByRole("button", { name: "Upgrade" }));

    expect(updateCharacteristic).toHaveBeenCalledWith(
      "ws",
      {
        base: 30,
        advances: 1,
        advancePurchases: {
          simple: {
            cost: 100,
            careerId: "guardsman",
            purchasedAtRankId: "conscript",
          },
        },
      },
      undefined
    );
  });

  it("removes the purchase record entirely when the final Advance is downgraded", async () => {
    const user = userEvent.setup();
    const updateCharacteristic = vi.fn();
    const fields: Characteristics = {
      ws: {
        base: 30,
        advances: 1,
        advancePurchases: {
          simple: {
            cost: 100,
            careerId: "guardsman",
            purchasedAtRankId: "conscript",
          },
        },
      },
      bs: BLANK_FIELD,
      s: BLANK_FIELD,
      t: BLANK_FIELD,
      ag: BLANK_FIELD,
      int: BLANK_FIELD,
      per: BLANK_FIELD,
      wp: BLANK_FIELD,
      fel: BLANK_FIELD,
    };
    render(
      <CharacteristicsTab
        getCharField={(key) => fields[key]}
        getEffectiveCharTotal={(key) => fields[key].base}
        getCharBonus={(key) => Math.floor(fields[key].base / CHARACTERISTIC_BONUS_DIVISOR)}
        editable
        corruption={{ points: 0, malignancies: [] }}
        career="Guardsman"
        rank="Conscript"
        updateCharacteristic={updateCharacteristic}
      />
    );

    const advance = screen
      .getAllByRole("button", { name: "Weapon Skill (WS) advance 1 of 4, 100 XP" })
      .find((button) => !button.hasAttribute("disabled"));
    expect(advance).toBeDefined();
    await user.click(advance!);
    await user.click(screen.getByRole("button", { name: "Downgrade" }));

    expect(updateCharacteristic).toHaveBeenCalledTimes(1);
    expect(updateCharacteristic.mock.calls[0][0]).toBe("ws");
    expect(updateCharacteristic.mock.calls[0][1]).toEqual({ base: 30, advances: 0 });
    expect(updateCharacteristic.mock.calls[0][2]).toBeUndefined();
  });

  it("renders all nine characteristic labels", () => {
    renderTab();

    const labels = ["WS", "BS", "S", "T", "Ag", "Int", "Per", "WP", "Fel"];
    for (const label of labels) {
      expect(screen.getAllByText(label).length).toBeGreaterThanOrEqual(1);
    }
  });

  it("uses the passed-in getEffectiveCharTotal/getCharBonus for each characteristic: not a local reimplementation", () => {
    const effectiveSpy = vi.fn((k: keyof Characteristics) => TOTALS[k]);
    const bonusSpy = vi.fn((k: keyof Characteristics) =>
      Math.floor(TOTALS[k] / CHARACTERISTIC_BONUS_DIVISOR)
    );
    render(
      <CharacteristicsTab
        getCharField={getCharField}
        getEffectiveCharTotal={effectiveSpy}
        getCharBonus={bonusSpy}
        editable={false}
        corruption={{ points: 0, malignancies: [] }}
        updateCharacteristic={() => {}}
      />
    );

    const allKeys: (keyof Characteristics)[] = [
      "ws",
      "bs",
      "s",
      "t",
      "ag",
      "int",
      "per",
      "wp",
      "fel",
    ];
    for (const key of allKeys) {
      expect(effectiveSpy).toHaveBeenCalledWith(key);
    }
    const bonusKeys: (keyof Characteristics)[] = ["s", "t", "ag", "int", "per", "wp", "fel"];
    for (const key of bonusKeys) {
      expect(bonusSpy).toHaveBeenCalledWith(key);
    }
  });

  it("derives movement values from the agility bonus (ag=55 → AB=5)", () => {
    renderTab();

    // Half = AB = 5 (also used as AB badge), Full = 10, Charge = 15, Run = 30
    expect(screen.getAllByText("5").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("15")).toBeInTheDocument();
    expect(screen.getByText("30")).toBeInTheDocument();
  });

  it("shows all characteristic bonus labels", () => {
    renderTab();

    for (const label of ["SB", "TB", "AB", "IB", "PB", "WPB", "FB"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it("derives bonus values correctly from stat totals", () => {
    renderTab();

    // FB = floor(99 / 10) = 9
    expect(screen.getByText("9")).toBeInTheDocument();
    // IB = floor(66 / 10) = 6
    expect(screen.getByText("6")).toBeInTheDocument();
  });

  it("shows a positive adjustment badge next to the effective total (Brute: +10 Strength)", () => {
    renderTab(undefined, {
      points: 0,
      malignancies: [],
      minorMutations: [{ id: "m1", referenceId: "brute", name: "Brute" }],
    });

    const card = screen.getByText("Strength (S)").closest("div")!;
    expect(within(card).getByText("10")).toBeInTheDocument();
    expect(within(card).getByText("(+10)")).toBeInTheDocument();
  });

  it("shows a negative adjustment badge next to the effective total (Palsy: -1d10 Agility, rolled a 6)", () => {
    renderTab(undefined, {
      points: 0,
      malignancies: [{ id: "m1", referenceId: "palsy", name: "Palsy", rolledModifiers: { ag: 6 } }],
    });

    const card = screen.getByText("Agility (Ag)").closest("div")!;
    expect(within(card).getByText("1")).toBeInTheDocument();
    expect(within(card).getByText("(-6)")).toBeInTheDocument();
  });

  it("shows no adjustment badge when a characteristic has no active modifier", () => {
    renderTab();

    const card = screen.getAllByText("Weapon Skill (WS)")[0].closest("div")!;
    expect(card.querySelector(".text-emerald-400, .text-red-400")).not.toBeInTheDocument();
  });

  it("shows independent adjustments for multiple characteristics at once (Brute: +10 S, +10 T, -10 Ag)", () => {
    renderTab(undefined, {
      points: 0,
      malignancies: [],
      minorMutations: [{ id: "m1", referenceId: "brute", name: "Brute" }],
    });

    const strengthCard = screen.getByText("Strength (S)").closest("div")!;
    expect(within(strengthCard).getByText("10")).toBeInTheDocument();
    expect(within(strengthCard).getByText("(+10)")).toBeInTheDocument();

    const toughnessCard = screen.getByText("Toughness (T)").closest("div")!;
    expect(within(toughnessCard).getByText("10")).toBeInTheDocument();
    expect(within(toughnessCard).getByText("(+10)")).toBeInTheDocument();

    const agilityCard = screen.getByText("Agility (Ag)").closest("div")!;
    expect(within(agilityCard).getByText("1")).toBeInTheDocument();
    expect(within(agilityCard).getByText("(-10)")).toBeInTheDocument();

    const willpowerCard = screen.getByText("Willpower (WP)").closest("div")!;
    expect(willpowerCard.querySelector(".text-emerald-400, .text-red-400")).not.toBeInTheDocument();
  });

  it("draws a movement mode cell with the same compact padding as the movement cells above it", () => {
    renderTab(
      undefined,
      { points: 0, malignancies: [] },
      {
        homeworld: "",
        talents: [],
        traits: [{ uid: "f1", talentId: "flyer", name: "Flyer", specialisation: "8" }],
      }
    );

    const mode = screen.getByText("Fly").parentElement as HTMLElement;
    expect(mode).toHaveClass(...uiCompactCellPadding.split(" "));
    expect(mode.className).not.toMatch(/(?:^|\s)py-1\.5(?:\s|$)/);
  });

  it("shows a Talent adjustment and its source", async () => {
    const user = userEvent.setup();
    renderTab(
      undefined,
      { points: 0, malignancies: [] },
      {
        homeworld: "",
        talents: [{ uid: "m1", talentId: "machinator-array", name: "Machinator Array" }],
        traits: [],
      }
    );
    const strengthCard = screen.getByText("Strength (S)").closest("div")!;
    expect(within(strengthCard).getByText("(+10)")).toBeInTheDocument();
    await user.click(
      within(strengthCard).getByRole("button", {
        name: /Show information about Strength.*Adjustments/,
      })
    );
    const dialog = screen.getByRole("dialog", { name: /Strength.*Adjustments/ });
    expect(
      within(dialog).getByText(
        (_, element) =>
          element?.tagName === "LI" && element.textContent === "Machinator Array (Talent): +10"
      )
    ).toBeInTheDocument();
  });
});

describe("CharacteristicsTab adjustment source breakdown", () => {
  it("shows each contributing source with its type when a characteristic has an adjustment", async () => {
    const user = userEvent.setup();
    renderTab(undefined, {
      points: 0,
      malignancies: [{ id: "m1", referenceId: "palsy", name: "Palsy", rolledModifiers: { ag: 6 } }],
      minorMutations: [
        { id: "mm1", referenceId: "misshapen", name: "Misshapen", rolledModifiers: { ag: 3 } },
      ],
    });

    await user.click(
      screen.getByRole("button", { name: /Show information about Agility.*Adjustments/ })
    );
    const dialog = screen.getByRole("dialog", { name: /Agility.*Adjustments/ });

    expect(
      within(dialog).getByText((_, element) => element?.textContent === "Palsy (Malignancy): -6")
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        (_, element) => element?.textContent === "Misshapen (Minor Mutation): -3"
      )
    ).toBeInTheDocument();
  });

  it("shows no info-modal trigger when a characteristic has no adjustment", () => {
    renderTab();

    const wsCard = screen.getAllByText("Weapon Skill (WS)")[0].closest("div")!;
    expect(
      within(wsCard).queryByRole("button", { name: /Show information about/ })
    ).not.toBeInTheDocument();
  });
});

describe("CharacteristicsTab mobile peek carousel", () => {
  const desktopMatchMedia = window.matchMedia;

  beforeEach(() => {
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => true,
      }) as MediaQueryList;
  });

  afterEach(() => {
    window.matchMedia = desktopMatchMedia;
  });

  it("wraps to Fellowship on one side and Ballistic Skill on the other for the default Weapon Skill view", () => {
    renderTab();

    const felPeek = screen
      .getAllByText("Fellowship (Fel)")
      .find((el) => el.closest('[aria-hidden="true"]'));
    expect(felPeek).toBeInTheDocument();

    const bsPeek = screen
      .getAllByText("Ballistic Skill (BS)")
      .find((el) => el.closest('[aria-hidden="true"]'));
    expect(bsPeek).toBeInTheDocument();
  });

  it("gives the active characteristic the red card glow", () => {
    renderTab();

    expect(document.getElementsByClassName(colourGlowCardRed)).toHaveLength(1);
  });

  it("shows no slide arrows to a finger", () => {
    renderTab();

    expect(
      screen.queryByRole("button", { name: /(Previous|Next) characteristic/ })
    ).not.toBeInTheDocument();
  });

  describe("with a mouse", () => {
    beforeEach(() => {
      const finger = window.matchMedia;
      window.matchMedia = (query: string) =>
        ({ ...finger(query), matches: query === MOUSE_POINTER_QUERY }) as MediaQueryList;
      // Finishes the slide on the next tick instead of waiting out the animation.
      vi.stubGlobal("requestAnimationFrame", (step: FrameRequestCallback) =>
        window.setTimeout(() => step(performance.now() + 1000), 0)
      );
      vi.stubGlobal("cancelAnimationFrame", (id: number) => window.clearTimeout(id));
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    /** The name on the card that is in the middle of the slider. */
    const activeName = () =>
      document.getElementsByClassName(colourGlowCardRed)[0].querySelector("span span")!.textContent;

    it.each([
      ["Next characteristic", "Ballistic Skill (BS)"],
      ["Previous characteristic", "Fellowship (Fel)"],
    ])("slides one card along with the %s arrow", async (arrow, shown) => {
      const user = userEvent.setup();
      renderTab();
      expect(activeName()).toBe("Weapon Skill (WS)");

      await user.click(screen.getByRole("button", { name: arrow }));

      await waitFor(() => expect(activeName()).toBe(shown));
    });
  });

  describe("under a finger", () => {
    beforeEach(() => {
      vi.stubGlobal(
        "ResizeObserver",
        class {
          private report: (entries: unknown[]) => void;
          constructor(report: (entries: unknown[]) => void) {
            this.report = report;
          }
          observe() {
            this.report([{ contentRect: { width: 400 } }]);
          }
          unobserve() {}
          disconnect() {}
        }
      );
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    /** Drags a finger to the left from `target` and gives the row of cards before and after. */
    function drag(target: (area: HTMLElement) => Element) {
      renderTab();
      const area = document.querySelector<HTMLElement>(".overflow-x-hidden.py-2")!;
      area.getBoundingClientRect = () => ({ top: 100, bottom: 300 }) as DOMRect;
      const track = area.firstElementChild as HTMLElement;
      const before = track.style.transform;
      const finger = target(area);
      fireEvent.touchStart(finger, { touches: [{ clientX: 200, clientY: 200 }] });
      fireEvent.touchMove(finger, { touches: [{ clientX: 100, clientY: 200 }] });
      return { before, after: track.style.transform };
    }

    it("moves the cards with a finger on them", () => {
      const { before, after } = drag((area) => area.firstElementChild!);
      expect(after).not.toBe(before);
    });

    it("leaves the cards still under anything laid over them", () => {
      const cover = document.body.appendChild(document.createElement("div"));
      const { before, after } = drag(() => cover);
      cover.remove();
      expect(after).toBe(before);
    });
  });
});

describe("CharacteristicsTab characteristic card", () => {
  it("centres the name in the section heading style, with the total under it", () => {
    renderTab();

    const name = screen.getByText("Weapon Skill (WS)");
    const header = name.parentElement!.parentElement as HTMLElement;

    expect(name).toHaveClass(...uiSectionHeaderText.split(" "));
    expect(header).toHaveClass("flex", "flex-col", "items-center");
    // getCharField gives a blank field, and a total never shows below 1.
    expect(header.lastElementChild).toHaveTextContent(/^1$/);
    expect(header.parentElement).toHaveClass(...uiStackCardParts.split(" "));
  });
});

describe("CharacteristicsTab headings", () => {
  it.each(["Stats", "Characteristic Bonuses", "Movement"])(
    "keeps the shared section gap under the %s heading",
    (heading) => {
      renderTab();

      const title = screen.getByRole("heading", { name: heading });

      expect(title.closest(`.${uiStackSection}`)).not.toBeNull();
    }
  );

  const LABEL_BLUE = '[class~="text-sky-300/85"]';
  const HEADINGS = [
    "WS",
    "BS",
    "S",
    "T",
    "Ag",
    "Int",
    "Per",
    "WP",
    "Fel",
    "SB",
    "TB",
    "AB",
    "IB",
    "PB",
    "WPB",
    "FB",
    "Half",
    "Full",
    "Charge",
    "Run",
  ];

  it("shows every stat, bonus and movement heading in the label blue", () => {
    renderTab();

    const blue = Array.from(document.querySelectorAll(LABEL_BLUE)).map((node) => node.textContent);
    for (const heading of HEADINGS) expect(blue).toContain(heading);
  });

  it("makes each heading larger than the value under it", () => {
    renderTab();

    const label = Array.from(document.querySelectorAll(LABEL_BLUE)).find(
      (node) => node.textContent === "WS"
    ) as HTMLElement;
    const value = label.nextElementSibling as HTMLElement;

    expect(label).toHaveClass("text-base", "lg:text-lg");
    expect(value).toHaveClass("text-sm", "lg:text-base");
    expect(value).toHaveTextContent("11");
  });

  it("parts the cells of each group with a thin line, with no box round each", () => {
    renderTab();

    const label = Array.from(document.querySelectorAll(LABEL_BLUE)).find(
      (node) => node.textContent === "WS"
    ) as HTMLElement;
    const cell = label.parentElement as HTMLElement;

    expect(cell).toHaveClass("border-l", "first:border-l-0");
    expect(cell).not.toHaveClass("border", "rounded-lg");
  });
});
