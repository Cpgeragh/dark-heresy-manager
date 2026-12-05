import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppHeaderShell } from "../../src/components/AppHeaderShell";
import { SectionDrawer, type SectionNavigation } from "../../src/components/SectionDrawer";
import { getSheetNavigation } from "../../src/pages/CharacterSheet/sectionNavigation";
import { colourShadowStrong } from "../../src/ui/styles/colourTokens";
import { uiLayerForeground } from "../../src/ui/styles/layerStyles";

const sharedRowClasses = [
  "flex",
  "items-center",
  "gap-2",
  "w-full",
  "px-4",
  "py-3",
  "text-left",
  "text-sm",
  "transition",
  "hover:bg-slate-800",
  "active:scale-press",
  "focus-visible:ring-2",
  "focus-visible:ring-red-500",
];

const groupedNavigation: SectionNavigation = {
  categories: [
    {
      label: "Abilities",
      pages: [
        {
          label: "Elite Advances",
          pages: [
            { id: "packages", label: "Packages" },
            { id: "elite-skills", label: "Elite Skills" },
          ],
        },
        { id: "psychic", label: "Psychic" },
      ],
    },
    { label: "Equipment", pages: [{ id: "weapons", label: "Weapons" }] },
  ],
};

function panelOf(button: HTMLElement): Element | null {
  return button.closest(".absolute");
}

describe("SectionDrawer", () => {
  it("carries the shared strong shadow", () => {
    render(
      <SectionDrawer
        navigation={getSheetNavigation(false)}
        activePage="stats"
        onPageChange={vi.fn()}
      />
    );

    expect(screen.getByLabelText("Section navigation")).toHaveClass(colourShadowStrong);
  });

  it("includes Elite Advances under Abilities", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <SectionDrawer
        navigation={getSheetNavigation(false)}
        activePage="stats"
        onPageChange={onPageChange}
      />
    );

    await user.click(screen.getByRole("button", { name: "Open section navigation" }));
    await user.click(screen.getByRole("button", { name: "Abilities" }));

    const abilityLabels = [
      "Elite Advances",
      "Psychic",
      "Skills",
      "Talents",
      "Traits",
      "Weapon Training",
    ];
    expect(
      screen
        .getAllByRole("button")
        .map((button) => button.textContent)
        .filter((label): label is string => abilityLabels.includes(label ?? ""))
    ).toEqual(abilityLabels);

    const eliteRow = screen.getByRole("button", { name: "Elite Advances" });
    expect(eliteRow.lastElementChild).toHaveAttribute("data-picker-arrow", "right");
    await user.click(eliteRow);
    expect(
      screen
        .getAllByRole("button")
        .map((button) => button.textContent)
        .filter((label) => ["Packages", "Skills", "Talents"].includes(label ?? ""))
    ).toEqual(expect.arrayContaining(["Packages", "Skills", "Talents"]));
    await user.click(screen.getByRole("button", { name: "Packages" }));

    expect(onPageChange).toHaveBeenCalledWith("elite-packages");
  });

  it("uses one row style for categories, back navigation and pages", async () => {
    const user = userEvent.setup();

    render(
      <SectionDrawer
        navigation={getSheetNavigation(false)}
        activePage="psychic"
        onPageChange={vi.fn()}
      />
    );

    await user.click(screen.getByRole("button", { name: "Open section navigation" }));
    const categoryRow = screen.getByRole("button", { name: "Abilities" });

    await user.click(categoryRow);

    const backRow = screen.getByRole("button", { name: "Back to categories from Abilities" });
    const activePageRow = screen.getByRole("button", { name: "Psychic" });
    const inactivePageRow = screen.getByRole("button", { name: "Skills" });

    for (const row of [categoryRow, backRow, activePageRow, inactivePageRow]) {
      expect(row).toHaveClass(...sharedRowClasses);
    }

    expect(categoryRow.lastElementChild).toHaveAttribute("data-picker-arrow", "right");
    expect(backRow.lastElementChild).toHaveAttribute("data-picker-arrow", "left");
    expect(activePageRow).toHaveAttribute("aria-current", "page");
    expect(activePageRow).toHaveClass("text-red-500");
    expect(activePageRow).not.toHaveClass("font-semibold", "border-l-2");
    expect(inactivePageRow).toHaveClass("text-slate-200");
    expect(inactivePageRow).not.toHaveAttribute("aria-current");
  });

  it("opens directly on an externally requested category and retains local navigation", async () => {
    const user = userEvent.setup();
    const onExternalClose = vi.fn();

    render(
      <SectionDrawer
        navigation={getSheetNavigation(false)}
        activePage="stats"
        onPageChange={vi.fn()}
        externalOpen
        externalCategoryLabel="Equipment"
        onExternalClose={onExternalClose}
      />
    );

    expect(screen.getByRole("dialog", { name: "Section navigation" })).toHaveAttribute(
      "aria-hidden",
      "false"
    );
    expect(screen.getByRole("button", { name: "Weapons" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Back to categories from Equipment" }));
    expect(screen.getByRole("button", { name: "Abilities" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close navigation" }));
    expect(onExternalClose).toHaveBeenCalledOnce();
  });

  it("lists a plain set of pages with no category level and marks the active page", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <SectionDrawer
        navigation={{
          pages: [
            { id: "party", label: "Party" },
            { id: "custom-items", label: "Custom Item Library" },
            { id: "sessions", label: "Session History" },
          ],
        }}
        activePage="party"
        onPageChange={onPageChange}
      />
    );

    await user.click(screen.getByRole("button", { name: "Open section navigation" }));

    expect(screen.queryByRole("button", { name: /Back to categories/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Party" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Session History" })).not.toHaveAttribute(
      "aria-current"
    );

    await user.click(screen.getByRole("button", { name: "Custom Item Library" }));

    expect(onPageChange).toHaveBeenCalledWith("custom-items");
    expect(document.querySelector('[aria-label="Section navigation"]')).toHaveAttribute(
      "aria-hidden",
      "true"
    );
  });

  it("shows the Admin category only to the DM", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <SectionDrawer
        navigation={getSheetNavigation(true)}
        activePage="stats"
        onPageChange={vi.fn()}
      />
    );

    await user.click(screen.getByRole("button", { name: "Open section navigation" }));
    expect(screen.getByRole("button", { name: "Admin" })).toBeInTheDocument();
    unmount();

    render(
      <SectionDrawer
        navigation={getSheetNavigation(false)}
        activePage="stats"
        onPageChange={vi.fn()}
      />
    );

    await user.click(screen.getByRole("button", { name: "Open section navigation" }));
    expect(screen.queryByRole("button", { name: "Admin" })).not.toBeInTheDocument();
  });

  it("opens a group row onto its own pages and goes back one level at a time", async () => {
    const user = userEvent.setup();

    render(
      <SectionDrawer navigation={groupedNavigation} activePage="psychic" onPageChange={vi.fn()} />
    );

    await user.click(screen.getByRole("button", { name: "Open section navigation" }));
    await user.click(screen.getByRole("button", { name: "Abilities" }));

    const groupRow = screen.getByRole("button", { name: "Elite Advances" });
    expect(groupRow).toHaveClass(...sharedRowClasses);
    expect(groupRow.lastElementChild).toHaveAttribute("data-picker-arrow", "right");
    expect(groupRow).not.toHaveAttribute("aria-current");
    expect(panelOf(groupRow)).toHaveClass("translate-x-0");

    await user.click(groupRow);

    const backRow = screen.getByRole("button", { name: "Back to Abilities from Elite Advances" });
    expect(backRow).toHaveClass(...sharedRowClasses);
    expect(backRow.lastElementChild).toHaveAttribute("data-picker-arrow", "left");
    expect(panelOf(backRow)).toHaveClass("translate-x-0");
    expect(panelOf(groupRow)).toHaveClass("-translate-x-full");

    await user.click(backRow);

    expect(panelOf(groupRow)).toHaveClass("translate-x-0");
    expect(panelOf(backRow)).toHaveClass("translate-x-full");

    await user.click(screen.getByRole("button", { name: "Back to categories from Abilities" }));

    expect(panelOf(screen.getByRole("button", { name: "Equipment" }))).toHaveClass("translate-x-0");
  });

  it("reports a page chosen inside a group, marks the current one and closes", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <SectionDrawer
        navigation={groupedNavigation}
        activePage="elite-skills"
        onPageChange={onPageChange}
      />
    );

    await user.click(screen.getByRole("button", { name: "Open section navigation" }));
    await user.click(screen.getByRole("button", { name: "Abilities" }));
    await user.click(screen.getByRole("button", { name: "Elite Advances" }));

    const currentRow = screen.getByRole("button", { name: "Elite Skills" });
    expect(currentRow).toHaveAttribute("aria-current", "page");
    expect(currentRow).toHaveClass("text-red-500");
    expect(screen.getByRole("button", { name: "Packages" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("button", { name: "Elite Advances" })).not.toHaveAttribute(
      "aria-current"
    );

    await user.click(screen.getByRole("button", { name: "Packages" }));

    expect(onPageChange).toHaveBeenCalledWith("packages");
    expect(document.querySelector('[aria-label="Section navigation"]')).toHaveAttribute(
      "aria-hidden",
      "true"
    );
  });

  it("closes from a group panel and reopens on the category list", async () => {
    const user = userEvent.setup();

    render(
      <SectionDrawer navigation={groupedNavigation} activePage="psychic" onPageChange={vi.fn()} />
    );

    await user.click(screen.getByRole("button", { name: "Open section navigation" }));
    await user.click(screen.getByRole("button", { name: "Abilities" }));
    await user.click(screen.getByRole("button", { name: "Elite Advances" }));
    await user.click(screen.getByRole("button", { name: "Close navigation" }));
    await user.click(screen.getByRole("button", { name: "Open section navigation" }));

    expect(screen.queryByRole("button", { name: "Packages" })).not.toBeInTheDocument();
    expect(panelOf(screen.getByRole("button", { name: "Abilities" }))).toHaveClass("translate-x-0");
  });

  it("closes from a group panel with the Escape key", async () => {
    const user = userEvent.setup();

    render(
      <SectionDrawer navigation={groupedNavigation} activePage="psychic" onPageChange={vi.fn()} />
    );

    await user.click(screen.getByRole("button", { name: "Open section navigation" }));
    await user.click(screen.getByRole("button", { name: "Abilities" }));
    await user.click(screen.getByRole("button", { name: "Elite Advances" }));
    await user.keyboard("{Escape}");

    expect(document.querySelector('[aria-label="Section navigation"]')).toHaveAttribute(
      "aria-hidden",
      "true"
    );
  });

  it("lets a plain list of pages hold a group", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <SectionDrawer
        navigation={{
          pages: [
            { id: "party", label: "Party" },
            { label: "More", pages: [{ id: "extra", label: "Extra" }] },
          ],
        }}
        activePage="party"
        onPageChange={onPageChange}
      />
    );

    await user.click(screen.getByRole("button", { name: "Open section navigation" }));
    await user.click(screen.getByRole("button", { name: "More" }));
    expect(screen.getByRole("button", { name: "Back to pages from More" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Extra" }));

    expect(onPageChange).toHaveBeenCalledWith("extra");
  });
});

function renderInPage() {
  return render(
    <div>
      <AppHeaderShell left={<button type="button">Home</button>} />
      <main>
        <SectionDrawer navigation={groupedNavigation} activePage="psychic" onPageChange={vi.fn()} />
        <button type="button">Page button</button>
      </main>
    </div>
  );
}

const menuButton = () => screen.getByRole("button", { name: "Open section navigation" });
const drawer = () => document.querySelector('[aria-label="Section navigation"]') as HTMLElement;
const dimming = () => document.querySelector("[data-drawer-backdrop]") as HTMLElement;
const isBlocked = (element: Element) => element.closest("[inert]") !== null;

describe("SectionDrawer over the page", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.style.overflow = "";
  });

  it("lays its dimming over the top bar, and a tap there closes the drawer", async () => {
    const user = userEvent.setup();
    renderInPage();
    const topBar = document.querySelector("[data-app-header]") as HTMLElement;

    await user.click(menuButton());

    expect(topBar).toHaveClass(uiLayerForeground);
    expect(dimming()).toHaveClass(uiLayerForeground, "opacity-100", "pointer-events-auto");
    // Both are on the front layer, so the one that comes later in the page is drawn on top.
    expect(topBar.compareDocumentPosition(dimming())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(dimming().compareDocumentPosition(drawer())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(isBlocked(dimming())).toBe(false);

    await user.click(dimming());

    expect(drawer()).toHaveAttribute("aria-hidden", "true");
  });

  it("holds the page still while it is open", async () => {
    const user = userEvent.setup();
    renderInPage();
    expect(document.body.style.overflow).toBe("");

    await user.click(menuButton());

    expect(document.body.style.overflow).toBe("hidden");
    expect(dimming()).toHaveClass("touch-none");
    expect(screen.getByRole("button", { name: "Abilities" }).closest(".absolute")).toHaveClass(
      "overscroll-contain"
    );

    await user.keyboard("{Escape}");

    expect(document.body.style.overflow).toBe("");
  });

  it("keeps the keyboard inside the drawer and gives it back to the menu button", async () => {
    const user = userEvent.setup();
    renderInPage();
    const home = screen.getByRole("button", { name: "Home" });
    const pageButton = screen.getByRole("button", { name: "Page button" });
    const opener = menuButton();

    await user.click(opener);

    expect(drawer()).toHaveFocus();
    expect(isBlocked(home)).toBe(true);
    expect(isBlocked(pageButton)).toBe(true);
    expect(isBlocked(opener)).toBe(true);
    expect(isBlocked(drawer())).toBe(false);

    await user.click(screen.getByRole("button", { name: "Close navigation" }));

    expect(opener).toHaveFocus();
    expect(isBlocked(home)).toBe(false);
    expect(isBlocked(pageButton)).toBe(false);
    expect(isBlocked(opener)).toBe(false);
  });

  it("lets the keyboard reach only the list in view, and follows it into a sub menu", async () => {
    const user = userEvent.setup();
    renderInPage();
    await user.click(menuButton());
    const abilities = screen.getByRole("button", { name: "Abilities" });
    const rootPanel = panelOf(abilities) as HTMLElement;
    expect(rootPanel).not.toHaveAttribute("inert");

    await user.click(abilities);

    const back = screen.getByRole("button", { name: "Back to categories from Abilities" });
    expect(rootPanel).toHaveAttribute("inert");
    expect(panelOf(back)).not.toHaveAttribute("inert");
    expect(panelOf(back)).toHaveFocus();

    await user.click(back);

    expect(rootPanel).not.toHaveAttribute("inert");
    expect(rootPanel).toHaveFocus();
    expect(panelOf(back)).toHaveAttribute("inert");
  });

  it("draws a new sub menu off to the right first, then slides it in", async () => {
    const user = userEvent.setup();
    const startedAt: string[] = [];
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement
    ) {
      if (this.hasAttribute("data-drawer-panel")) startedAt.push(this.className);
      return {} as DOMRect;
    });
    renderInPage();
    await user.click(menuButton());

    await user.click(screen.getByRole("button", { name: "Abilities" }));
    await user.click(screen.getByRole("button", { name: "Elite Advances" }));

    expect(startedAt).toHaveLength(2);
    for (const classes of startedAt) {
      expect(classes.split(" ")).toContain("translate-x-full");
    }
    expect(panelOf(screen.getByRole("button", { name: "Packages" }))).toHaveClass("translate-x-0");
  });

  it("leaves a sub menu where it is while closing, and starts at the main list next time", async () => {
    const user = userEvent.setup();
    renderInPage();
    await user.click(menuButton());
    await user.click(screen.getByRole("button", { name: "Abilities" }));
    const subPanel = panelOf(screen.getByRole("button", { name: "Psychic" })) as HTMLElement;

    await user.click(screen.getByRole("button", { name: "Close navigation" }));

    expect(subPanel).toBeInTheDocument();
    expect(subPanel).toHaveClass("translate-x-0");

    await user.click(menuButton());

    expect(subPanel).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Psychic" })).not.toBeInTheDocument();
    expect(panelOf(screen.getByRole("button", { name: "Abilities" }))).toHaveClass("translate-x-0");
  });
});
