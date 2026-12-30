import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as ts from "typescript";
import { describe, expect, it } from "vitest";

import {
  uiChipRow,
  uiDesktopColumns,
  uiButtonRow,
  uiInlineRowEnd,
  uiUnderLabel,
  uiInlineRow,
  uiLabelValueGrid,
  uiInputRowGrid,
  uiOptionGrid,
  uiSectionColumns,
  uiSplitRow,
  uiSplitRowTop,
  uiStackBody,
  uiStackField,
  uiStackList,
  uiStackPage,
  uiStackSection,
  uiStatGrid,
  uiSummaryGrid,
  uiThreePartRow,
  uiTwoColumnGrid,
} from "../../src/ui/styles/editableStyles";

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

function hasClass(line: string, className: string) {
  const escaped = className.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[\\s"'\\x60])${escaped}(?=$|[\\s"'\\x60])`).test(line);
}

type OpenElement = ts.JsxOpeningElement | ts.JsxSelfClosingElement;

function openingOf(node: ts.Node): OpenElement | undefined {
  if (ts.isJsxElement(node)) return node.openingElement;
  return ts.isJsxSelfClosingElement(node) ? node : undefined;
}

function forEachElement(
  visit: (source: ts.SourceFile, file: string, open: OpenElement, node: ts.Node) => void
) {
  for (const file of sourceFiles(join(__dirname, "../../src"))) {
    const source = ts.createSourceFile(
      file,
      readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX
    );
    const walk = (node: ts.Node) => {
      const open = openingOf(node);
      if (open) visit(source, file, open, node);
      ts.forEachChild(node, walk);
    };
    walk(source);
  }
}

/** The class names typed into an element's className, leaving out every shared name in it. */
function literalClasses(source: ts.SourceFile, open: OpenElement) {
  const attribute = open.attributes.properties.find(
    (property) => property.name?.getText(source) === "className"
  );
  const parts: string[] = [];
  const collect = (node: ts.Node) => {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      parts.push(node.text);
    }
    // The words inside a call such as editableInputClass(true, "fill") name a choice, not a class.
    if (!ts.isCallExpression(node)) ts.forEachChild(node, collect);
  };
  if (attribute) ts.forEachChild(attribute, collect);
  return parts.join(" ").split(/\s+/).filter(Boolean);
}

/** True when the element sits directly under a form label, or under a row that holds one. */
function followsLabel(source: ts.SourceFile, node: ts.Node) {
  const parent = node.parent;
  if (!ts.isJsxElement(parent) && !ts.isJsxFragment(parent)) return false;
  const siblings = parent.children.filter((child) => !ts.isJsxText(child) || child.text.trim());
  const previous = siblings[siblings.indexOf(node as ts.JsxChild) - 1];
  if (!previous) return false;
  const name = openingOf(previous)?.tagName.getText(source);
  if (name === "FormLabel") return true;
  if (name !== "div" || !ts.isJsxElement(previous)) return false;
  const inside = previous.children.map((child) => openingOf(child)?.tagName.getText(source));
  return (
    inside.includes("FormLabel") &&
    !inside.some((tag) => /^(input|textarea|select|button)$/.test(tag ?? ""))
  );
}

describe("shared layout recipes", () => {
  it("keeps owned entries on the shared owned entry row", () => {
    const skillRow = readFileSync(
      join(__dirname, "../../src/pages/CharacterSheet/SkillsTab/SkillRow.tsx"),
      "utf8"
    );
    const talentEntries = readFileSync(
      join(__dirname, "../../src/mechanics/talents/TalentEntryCards.tsx"),
      "utf8"
    );
    const corruptionEntries = readFileSync(
      join(__dirname, "../../src/mechanics/corruption/CorruptionEntryRow.tsx"),
      "utf8"
    );
    const insanityEntries = readFileSync(
      join(__dirname, "../../src/mechanics/insanity/InsanityEntryLists.tsx"),
      "utf8"
    );

    expect(skillRow).toContain("<OwnedEntryRow");
    expect(talentEntries).toContain("<OwnedEntryRow");
    expect(corruptionEntries).toContain("<OwnedEntryRow");
    expect(insanityEntries).toContain("<OwnedEntryRow");

    for (const file of [
      "src/pages/CharacterSheet/GearTab/ItemRow.tsx",
      "src/pages/CharacterSheet/GearTab/ConsumableRow.tsx",
      "src/pages/CharacterSheet/DrugsTab/DrugRow.tsx",
      "src/pages/CharacterSheet/CyberneticsTab/ImplantRow.tsx",
      "src/pages/CharacterSheet/CyberneticsTab/ArcheotechImplantRow.tsx",
      "src/pages/CharacterSheet/ArmourTab/PieceRow.tsx",
      "src/pages/CharacterSheet/ArmourTab/ForceFieldRow.tsx",
      "src/pages/CharacterSheet/ArmourTab/ArcheotechArmourRow.tsx",
      "src/pages/CharacterSheet/ArmourTab/ArcheotechForceFieldRow.tsx",
      "src/pages/CharacterSheet/ArcheotechTab/ItemCard.tsx",
    ]) {
      expect(readFileSync(join(__dirname, "../..", file), "utf8")).toContain("<OwnedEntryRow");
    }
    expect(skillRow).not.toContain('"px-3 lg:px-4 py-2.5 lg:py-3"');
    expect(talentEntries).not.toContain('uiSection + " flex items-start justify-between');
  });

  it("keeps every expandable card on the shared accordion card", () => {
    const overlayAllowed = [
      "src/ui/AccordionCard.tsx",
      "src/ui/EntryCell.tsx",
      "src/pages/CharacterSheet/NotesTab.tsx",
      "src/pages/CampaignOverview/SessionCard.tsx",
      "src/components/chat/ChatInboxRow.tsx",
    ];
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      const path = file.replace(/\\/g, "/");
      const text = readFileSync(file, "utf8");
      const importsOverlay = /import \{[^}]*\bCardOverlayButton\b[^}]*\} from/.test(text);
      const importsExpandButton = /import \{[^}]*\bExpandButton\b[^}]*\} from/.test(text);
      if (importsOverlay && !overlayAllowed.some((allowed) => path.endsWith(allowed))) {
        offenders.push(path);
      }
      if (importsExpandButton && !path.endsWith("src/ui/AccordionCard.tsx")) {
        offenders.push(path);
      }
    }

    expect(offenders).toEqual([]);
  });

  it("draws every show and hide control through the shared pieces", () => {
    const allowed = [
      "src/ui/AccordionCard.tsx",
      "src/ui/buttons/CardOverlayButton.tsx",
      "src/ui/buttons/ExpandButton.tsx",
      "src/ui/buttons/DisclosureButton.tsx",
    ];
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      const path = file.replace(/\\/g, "/");
      if (allowed.some((entry) => path.endsWith(entry))) continue;
      const lines = readFileSync(file, "utf8").split(/\r?\n/);
      lines.forEach((line, index) => {
        if (!/aria-expanded|<details|<summary/.test(line)) return;
        const nearby = lines.slice(Math.max(0, index - 3), index + 4).join("\n");
        if (!nearby.includes("aria-haspopup")) offenders.push(`${path}:${index + 1}`);
      });
    }

    expect(offenders).toEqual([]);
  });

  it("takes tappable card and note row padding from their shared components", () => {
    const card = readFileSync(join(__dirname, "../../src/ui/AccordionCard.tsx"), "utf8");
    const notes = readFileSync(
      join(__dirname, "../../src/pages/CharacterSheet/NotesTab.tsx"),
      "utf8"
    );

    expect(card).toContain("uiCardHeaderPadding");
    expect(card).not.toMatch(/p-3 lg:p-4|p-4 lg:p-5|py-2\.5/);
    expect(notes).toContain("<DividedListRow");
    expect(notes).not.toContain("padded={false}");
  });

  it("keeps the stowed grenade card name on the shared item name typography", () => {
    const text = readFileSync(
      join(__dirname, "../../src/pages/CharacterSheet/weapons/GrenadeCard.tsx"),
      "utf8"
    );
    expect(text).toContain("uiItemNameTypography");
    expect(text).not.toContain("font-semibold");
  });

  it("draws no hand-built picker row anywhere, only the shared card", () => {
    const offenders = sourceFiles(join(__dirname, "../../src")).filter((file) =>
      /<PickerRow\b/.test(readFileSync(file, "utf8"))
    );
    expect(offenders).toEqual([]);
  });

  it("puts every file that draws a picker card in the shared picker list frame", () => {
    // A file that is only one card of a list leaves the frame to the lists that draw it.
    const singleCard = join("pages", "CharacterSheet", "SkillsTab", "SkillCategoryCard.tsx");
    const offenders = sourceFiles(join(__dirname, "../../src")).filter((file) => {
      if (file.endsWith(singleCard)) return false;
      const text = readFileSync(file, "utf8");
      return /<PickerCard\b/.test(text) && !/<PickerList\b/.test(text);
    });
    expect(offenders).toEqual([]);

    for (const caller of [
      "pages/CharacterSheet/SkillsTab/AddSkillModal.tsx",
      "mechanics/eliteAdvances/EliteSkillsTab.tsx",
    ]) {
      const text = readFileSync(join(__dirname, "../../src", caller), "utf8");
      expect(text, caller).toContain("<SkillCategoryCard");
      expect(text, caller).toContain("<PickerList");
    }
  });

  it("builds the account, campaign and character pop-ups from the shared form shell and field", () => {
    for (const file of [
      "src/pages/Settings.tsx",
      "src/pages/Dashboard.tsx",
      "src/pages/CampaignOverview/PartySection.tsx",
      "src/pages/CharacterSheet/AppearanceValueForm.tsx",
    ]) {
      const text = readFileSync(join(__dirname, "../..", file), "utf8");
      expect(text, file).toContain("<CustomFormShell");
      expect(text, file).toContain("<FormField");
    }
  });

  it("uses one appearance picker for Gender and one custom form for all Appearance fields", () => {
    const text = readFileSync(
      join(__dirname, "../../src/pages/CharacterSheet/GenderPicker.tsx"),
      "utf8"
    );
    expect(text).toContain("<AppearanceTraitPicker");
    for (const file of ["AppearanceTraitPicker.tsx", "QuirkPicker.tsx"]) {
      const source = readFileSync(join(__dirname, "../../src/pages/CharacterSheet", file), "utf8");
      expect(source, file).toContain("<AppearanceValueForm");
    }
  });

  it("centralises form footers and picker form fields in the shared form shell", () => {
    const offenders = sourceFiles(join(__dirname, "../../src")).filter((file) => {
      if (file.endsWith(join("ui", "forms", "CustomFormShell.tsx"))) return false;
      const source = readFileSync(file, "utf8");
      return (
        /<CustomFormFooter\b/.test(source) ||
        [...source.matchAll(/<PickerBody\b[\s\S]*?<\/PickerBody>/g)].some(([body]) =>
          /<(?:input|textarea|FormField)\b/.test(body)
        )
      );
    });
    expect(offenders).toEqual([]);
  });

  it("builds a form footer button only in the shared form footer", () => {
    const offenders = sourceFiles(join(__dirname, "../../src")).filter(
      (file) =>
        !file.endsWith(join("ui", "forms", "CustomFormFooter.tsx")) &&
        /\bform=["{]/.test(readFileSync(file, "utf8"))
    );
    expect(offenders).toEqual([]);
  });

  it("types no maximum width by hand outside the shared widths", () => {
    const typed = /(?<![\w-])max-w-(?!full\b)/;
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      if (file.endsWith(join("ui", "styles", "widthStyles.ts"))) continue;
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, index) => {
          if (typed.test(line)) offenders.push(`${file}:${index + 1}`);
        });
    }

    expect(offenders).toEqual([]);
  });

  it("makes a button full width only through its own setting", () => {
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      const source = ts.createSourceFile(
        file,
        readFileSync(file, "utf8"),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );
      const visit = (node: ts.Node) => {
        if (
          (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
          node.tagName.getText(source) === "Button"
        ) {
          const classes = node.attributes.properties.find(
            (property) => property.name?.getText(source) === "className"
          );
          const text = classes?.getText(source) ?? "";
          // A button that is full width on a phone only has no setting of its own.
          if (hasClass(text, "w-full") && !text.includes("sm:w-auto")) offenders.push(file);
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
    }

    expect(offenders).toEqual([]);
  });

  it("types no button row by hand, plain or wrapping", () => {
    const typed = /className=.{1,3}flex (shrink-0 |flex-wrap )?gap-2\b/;
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, index) => {
          if (typed.test(line)) offenders.push(`${file}:${index + 1}`);
        });
    }

    expect(offenders).toEqual([]);
  });

  it("builds every former hand-typed row from the shared button row", () => {
    for (const file of [
      "components/RecoveryBackupBanner.tsx",
      "mechanics/insanity/InsanityDisorderPicker.tsx",
      "pages/CampaignOverview/AttendeePicker.tsx",
      "pages/CharacterSheet/AdminTab.tsx",
      "pages/CharacterSheet/ArcheotechTab/CustomArcheotechForm.tsx",
      "pages/CharacterSheet/ArmourTab/ArmourPicker.tsx",
      "pages/CharacterSheet/ArmourTab/ForceFieldPicker.tsx",
      "pages/CharacterSheet/CareerStartingChoiceModal.tsx",
      "pages/CharacterSheet/CharacterKebabContent.tsx",
      "pages/CharacterSheet/CyberneticsTab/ImplantPicker.tsx",
      "pages/CharacterSheet/NotesTab.tsx",
      "pages/CharacterSheet/PsychicTab/PowerPicker.tsx",
      "pages/CharacterSheet/weapons/AmmoPicker.tsx",
      "pages/CharacterSheet/weapons/GrenadeCard.tsx",
      "pages/CharacterSheet/weapons/IntegratedWeaponPicker.tsx",
      "pages/CharacterSheet/weapons/MeleeCard.tsx",
      "pages/CharacterSheet/weapons/MeleePicker.tsx",
      "pages/CharacterSheet/weapons/RangedCard.tsx",
      "pages/CharacterSheet/weapons/RangedPicker.tsx",
      "pages/CharacterSheet/weapons/ShieldCard.tsx",
      "pages/CharacterSheet/weapons/weaponShared.tsx",
      "pages/Settings.tsx",
    ]) {
      expect(readFileSync(join(__dirname, "../../src", file), "utf8"), file).toContain(
        "uiButtonRow"
      );
    }
  });

  it("types no text box size or width by hand", () => {
    const sized =
      /^(?:(?:sm|md|lg|xl):)?(?:w-|h-|min-w-|max-w-|p[xy]?-|flex-1$|text-(?:xs|sm|base|lg|xl|2xl|\[))/;
    const offenders: string[] = [];

    forEachElement((source, file, open) => {
      if (!/^(input|textarea|select)$/.test(open.tagName.getText(source))) return;
      if (/type="(checkbox|radio|file|range|hidden)"/.test(open.getText(source))) return;
      const words = literalClasses(source, open);
      if (words.some((word) => sized.test(word))) offenders.push(file);
    });

    expect(offenders).toEqual([]);
  });

  it("types no gap under a form label by hand", () => {
    const gap = /^mt-(0\.5|1)$/;
    const offenders: string[] = [];

    forEachElement((source, file, open, node) => {
      if (!literalClasses(source, open).some((word) => gap.test(word))) return;
      const tag = open.tagName.getText(source);
      const tickBox = /type="(checkbox|radio|file)"/.test(open.getText(source));
      const control = /^(input|textarea|select)$/.test(tag) && !tickBox;
      if (control || followsLabel(source, node)) offenders.push(file);
    });

    expect(offenders).toEqual([]);
  });

  it("draws the message box row from the shared button row", () => {
    const text = readFileSync(join(__dirname, "../../src/components/MessageInput.tsx"), "utf8");
    expect(text).toContain("uiButtonRow");
    expect(text).not.toMatch(/lg:gap-3|\bmt-2\b/);
  });

  it("separates list entries with lines only through the shared divided list", () => {
    const offenders = sourceFiles(join(__dirname, "../../src")).filter(
      (file) =>
        !file.endsWith(join("ui", "styles", "editableStyles.ts")) &&
        /(?<![\w-])divide-y(?![\w-])/.test(readFileSync(file, "utf8"))
    );
    expect(offenders).toEqual([]);
  });

  it("draws every divider line from the shared divider tokens", () => {
    const allowed = [
      join("ui", "styles", "editableStyles.ts"),
      join("ui", "styles", "colourTokens.ts"),
    ];
    const offenders = sourceFiles(join(__dirname, "../../src")).filter(
      (file) =>
        !allowed.some((name) => file.endsWith(name)) &&
        /\bcolourDivider\b/.test(readFileSync(file, "utf8"))
    );
    expect(offenders).toEqual([]);
  });

  it("takes the padding of every window edge bar from one token", () => {
    for (const file of [
      "src/ui/CenteredTitleHeader.tsx",
      "src/ui/pickers/PickerModal.tsx",
      "src/components/SectionDrawer.tsx",
      "src/pages/Onboarding.tsx",
    ]) {
      const text = readFileSync(join(__dirname, "../..", file), "utf8");
      expect(text, file).toContain("uiPanelEdgePadding");
    }

    const offenders = sourceFiles(join(__dirname, "../../src")).filter(
      (file) =>
        !file.endsWith(join("ui", "styles", "editableStyles.ts")) &&
        readFileSync(file, "utf8").includes("px-4 py-3 lg:px-5 lg:py-4")
    );
    expect(offenders).toEqual([]);

    const picker = readFileSync(join(__dirname, "../../src/ui/pickers/PickerModal.tsx"), "utf8");
    expect(picker).not.toContain("py-2 lg:py-3");
  });

  it("keeps the glow pulse animation class in the shared glow pulse styles", () => {
    const offenders = sourceFiles(join(__dirname, "../../src")).filter(
      (file) =>
        !file.endsWith(join("ui", "styles", "glowPulseStyles.ts")) &&
        readFileSync(file, "utf8").includes("animate-psy-pulse")
    );
    expect(offenders).toEqual([]);
  });

  it("keeps every hand-typed glow shadow in the colour tokens", () => {
    const offenders = sourceFiles(join(__dirname, "../../src")).filter(
      (file) =>
        !file.endsWith(join("ui", "styles", "colourTokens.ts")) &&
        /shadow-\[0_0_/.test(readFileSync(file, "utf8"))
    );
    expect(offenders).toEqual([]);
  });

  it("defines the standard row and field layouts", () => {
    expect(uiChipRow).toBe("flex flex-wrap gap-1.5");
    expect(uiInlineRow).toBe("flex items-center gap-2");
    expect(uiSplitRow).toBe("flex items-center justify-between gap-2");
    expect(uiSplitRowTop).toBe("flex items-start justify-between gap-2");
    expect(uiTwoColumnGrid).toBe("grid grid-cols-2 gap-2");
    expect(uiButtonRow).toBe("flex flex-wrap gap-2");
    expect(uiInlineRowEnd).toBe("flex items-center gap-2 justify-end");
    expect(uiUnderLabel).toBe("mt-0.5");
    expect(uiSummaryGrid).toBe("grid gap-3");
    expect(uiOptionGrid).toBe("grid gap-1.5");
    expect(uiInputRowGrid).toBe("grid grid-cols-3 gap-2");
    expect(uiStatGrid).toBe("grid gap-1");
    expect(uiSectionColumns).toBe("gap-6 items-start");
    expect(uiThreePartRow).toBe("grid grid-cols-[1fr_minmax(0,auto)_1fr] items-center");
    expect(uiLabelValueGrid).toBe(
      "grid min-w-0 grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1"
    );
    expect(uiDesktopColumns).toBe("gap-6 items-start hidden lg:grid");
  });

  it("writes no column template by hand outside the shared styles", () => {
    const allowed = [
      join("ui", "styles", "editableStyles.ts"),
      join("pages", "CampaignOverview", "PartySection.tsx"),
    ];
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      if (allowed.some((name) => file.endsWith(name))) continue;
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, index) => {
          if (/^\s*(\/\/|\/\*|\*)/.test(line)) return;
          if (/grid-cols-\[/.test(line)) offenders.push(`${file}:${index + 1}`);
        });
    }

    expect(offenders).toEqual([]);
  });

  it("sets an inline column template only in the shared segmented tab styles", () => {
    const offenders = sourceFiles(join(__dirname, "../../src")).filter(
      (file) =>
        !file.endsWith(join("ui", "styles", "segmentedTabStyles.ts")) &&
        readFileSync(file, "utf8").includes("gridTemplateColumns")
    );
    expect(offenders).toEqual([]);
  });

  it("builds every three-part row from the shared three-part row", () => {
    for (const file of [
      "src/components/AppHeaderShell.tsx",
      "src/components/Toast/ToastItem.tsx",
      "src/ui/CenteredTitleHeader.tsx",
      "src/ui/TitleToolbar.tsx",
    ]) {
      const text = readFileSync(join(__dirname, "../..", file), "utf8");
      expect(text, file).toContain("uiThreePartRow");
    }
  });

  it("writes the desktop-only side by side wrapper only through the shared token", () => {
    const offenders = sourceFiles(join(__dirname, "../../src")).filter((file) => {
      if (file.endsWith(join("ui", "styles", "editableStyles.ts"))) return false;
      if (file.endsWith(join("WeaponsTab", "index.tsx"))) return false;
      return /uiSectionColumns\}?[^\n]*hidden lg:grid/.test(readFileSync(file, "utf8"));
    });
    expect(offenders).toEqual([]);
  });

  it("leaves no hand-written copy in the source", () => {
    const recipes = [
      ["flex", "flex-wrap", "gap-1.5"],
      ["flex", "items-center", "gap-2"],
      ["flex", "items-center", "justify-between"],
      ["flex", "items-start", "justify-between"],
      ["flex", "items-start", "justify-end"],
      ["flex", "items-center", "justify-end"],
      ["grid", "grid-cols-2", "gap-2"],
      ["grid", "grid-cols-3", "gap-2"],
      ["grid", "grid-cols-2", "gap-3"],
      ["grid", "grid-cols-3", "gap-3"],
      ["grid", "gap-1.5"],
      ["grid", "gap-1"],
      ["gap-6", "items-start"],
    ];
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      if (file.endsWith(join("ui", "styles", "editableStyles.ts"))) continue;
      const lines = readFileSync(file, "utf8").split(/\r?\n/);
      lines.forEach((line, index) => {
        if (
          line.includes("className") &&
          recipes.some((recipe) => recipe.every((className) => hasClass(line, className)))
        ) {
          offenders.push(`${file}:${index + 1}`);
        }
      });
    }

    expect(offenders).toEqual([]);
  });

  it("defines the standard stack gaps", () => {
    expect(uiStackPage).toBe("space-y-6");
    expect(uiStackBody).toBe("space-y-4");
    expect(uiStackSection).toBe("space-y-3");
    expect(uiStackList).toBe("space-y-2");
    expect(uiStackField).toBe("space-y-1");
  });

  it("keeps small chips inside nested item content", () => {
    const directSmallChipOffenders: string[] = [];
    const nestedChipOffenders: string[] = [];
    const chipComponents = new Set(["Chip", "ItemMetaChips", "StatChip", "DamageTypeChip"]);
    const nestedChipComponents = new Set(["NestedChip", "NestedItemMetaChips", "NestedStatChip"]);
    const nestedChipFiles = [
      "src/pages/CharacterSheet/ArmourTab/ArmourUpgradePicker.tsx",
      "src/pages/CharacterSheet/weapons/AmmoEntryRow.tsx",
      "src/pages/CharacterSheet/weapons/MeleeCard.tsx",
      "src/pages/CharacterSheet/weapons/RangedCard.tsx",
      "src/pages/CharacterSheet/weapons/weaponShared.tsx",
      "src/ui/buttons/StateToggleButton.tsx",
    ];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      if (!file.endsWith(".tsx")) continue;
      const normalisedFile = file.replaceAll("\\", "/");
      const source = ts.createSourceFile(
        file,
        readFileSync(file, "utf8"),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
      );

      function inspect(node: ts.Node) {
        if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
          const tagName = node.tagName.getText(source);
          const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
          if (chipComponents.has(tagName) && !normalisedFile.endsWith("src/ui/chips/Chip.tsx")) {
            const hasSmallSize = node.attributes.properties.some(
              (attribute) =>
                ts.isJsxAttribute(attribute) &&
                ts.isIdentifier(attribute.name) &&
                attribute.name.text === "size" &&
                attribute.initializer !== undefined &&
                ts.isStringLiteral(attribute.initializer) &&
                attribute.initializer.text === "sm"
            );
            if (hasSmallSize) directSmallChipOffenders.push(`${file}:${line} ${tagName}`);
          }
          if (
            nestedChipComponents.has(tagName) &&
            !nestedChipFiles.some((allowedFile) => normalisedFile.endsWith(allowedFile))
          ) {
            nestedChipOffenders.push(`${file}:${line} ${tagName}`);
          }
        }
        ts.forEachChild(node, inspect);
      }

      inspect(source);
    }

    expect(directSmallChipOffenders).toEqual([]);
    expect(nestedChipOffenders).toEqual([]);
  });

  it("leaves no hand-typed stack gap in the source", () => {
    const stackGap = /(?<![\w-])(?:(?:sm|md|lg|xl):)?space-y-(?!0\b)[\d.]+/;
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      if (file.endsWith(join("ui", "styles", "editableStyles.ts"))) continue;
      const lines = readFileSync(file, "utf8").split(/\r?\n/);
      lines.forEach((line, index) => {
        if (/^\s*(\/\/|\/\*|\*)/.test(line)) return;
        if (stackGap.test(line)) offenders.push(`${file}:${index + 1}`);
      });
    }

    expect(offenders).toEqual([]);
  });

  it("keeps application layer classes in layerStyles.ts", () => {
    const layer = /(?<![\w-])(?:(?:sm|md|lg|xl):)?z-(?:\d+|\[[^\]]+\]|auto)(?![\w-])/;
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      if (file.endsWith(join("ui", "styles", "layerStyles.ts"))) continue;
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, index) => {
          if (layer.test(line)) offenders.push(`${file}:${index + 1}`);
        });
    }

    expect(offenders).toEqual([]);
  });

  it("keeps focus ring, press scale and disabled opacity in the style files", () => {
    const state =
      /(?<![\w-])(?:focus-visible:ring-(?!inset)|focus:ring-|active:scale-|disabled:opacity-)/;
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      if (file.includes(join("ui", "styles"))) continue;
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, index) => {
          if (state.test(line)) offenders.push(`${file}:${index + 1}`);
        });
    }

    expect(offenders).toEqual([]);
  });

  it("keeps the table look in tableStyles.ts", () => {
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      if (file.endsWith(join("ui", "styles", "tableStyles.ts"))) continue;
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, index) => {
          if (line.includes("border-collapse")) offenders.push(`${file}:${index + 1}`);
          if (line.includes("<table") && !line.includes("uiTable")) {
            offenders.push(`${file}:${index + 1}`);
          }
        });
    }

    expect(offenders).toEqual([]);
  });

  it("checks where every swipe starts through the shared surface check", () => {
    const offenders = sourceFiles(join(__dirname, "../../src")).filter((file) => {
      const text = readFileSync(file, "utf8");
      return (
        /addEventListener\("touchstart"/.test(text) && !text.includes("isTouchOnSwipeSurface(")
      );
    });

    expect(offenders).toEqual([]);
  });

  it("keeps the swipe panel minimum height in the shared swipe class", () => {
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      if (file.endsWith(join("ui", "styles", "segmentedTabStyles.ts"))) continue;
      const text = readFileSync(file, "utf8");
      if (!/uiSwipeableTabPanel|uiSwipeablePanelMinHeight|SwipeTabPanel/.test(text)) continue;
      text.split(/\r?\n/).forEach((line, index) => {
        if (line.includes("min-h-[")) offenders.push(`${file}:${index + 1}`);
      });
    }

    expect(offenders).toEqual([]);
  });

  it("keeps the drawer backdrop in DrawerBackdrop.tsx", () => {
    const offenders: string[] = [];

    for (const file of sourceFiles(join(__dirname, "../../src"))) {
      if (file.endsWith(join("ui", "DrawerBackdrop.tsx"))) continue;
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .forEach((line, index) => {
          if (line.includes("fixed inset-0") && line.includes("backdrop-blur")) {
            offenders.push(`${file}:${index + 1}`);
          }
        });
    }

    expect(offenders).toEqual([]);
  });
});

describe("shared entry lines", () => {
  const root = join(__dirname, "../..");
  const read = (file: string) => readFileSync(join(root, file), "utf8");
  const relative = (file: string) => file.slice(root.length + 1).replaceAll("\\", "/");
  const sourceOf = (rule: (text: string) => boolean, skip: string[] = []) =>
    sourceFiles(join(root, "src"))
      .filter((file) => !skip.includes(relative(file)) && rule(readFileSync(file, "utf8")))
      .map(relative);

  const ownedEntryFiles = [
    "src/pages/CharacterSheet/SkillsTab/SkillRow.tsx",
    "src/mechanics/talents/TalentEntryCards.tsx",
    "src/mechanics/corruption/CorruptionEntryRow.tsx",
    "src/mechanics/insanity/InsanityEntryLists.tsx",
    "src/pages/CharacterSheet/GearTab/ItemRow.tsx",
    "src/pages/CharacterSheet/GearTab/ConsumableRow.tsx",
    "src/pages/CharacterSheet/DrugsTab/DrugRow.tsx",
    "src/pages/CharacterSheet/CyberneticsTab/ImplantRow.tsx",
    "src/pages/CharacterSheet/CyberneticsTab/ArcheotechImplantRow.tsx",
    "src/pages/CharacterSheet/ArmourTab/PieceRow.tsx",
    "src/pages/CharacterSheet/ArmourTab/ForceFieldRow.tsx",
    "src/pages/CharacterSheet/ArmourTab/ArcheotechArmourRow.tsx",
    "src/pages/CharacterSheet/ArmourTab/ArcheotechForceFieldRow.tsx",
    "src/pages/CharacterSheet/ArcheotechTab/ItemCard.tsx",
  ];
  const cardFiles = [
    "src/pages/CharacterSheet/weapons/RangedCard.tsx",
    "src/pages/CharacterSheet/weapons/MeleeCard.tsx",
    "src/pages/CharacterSheet/weapons/GrenadeCard.tsx",
    "src/pages/CharacterSheet/weapons/ShieldCard.tsx",
    "src/pages/CharacterSheet/weapons/ArcheotechWeaponCard.tsx",
    "src/pages/CharacterSheet/weapons/ArcheotechShieldRow.tsx",
    "src/pages/CharacterSheet/weapons/CyberneticWeaponCard.tsx",
    "src/pages/CharacterSheet/PsychicTab/PowerCard.tsx",
    "src/pages/CharacterSheet/CompanionsTab.tsx",
  ];

  it("draws the ordered entry labels only through EntryLines", () => {
    const pattern =
      /<EntryDetailLine\s+label="(Craftsmanship|Duration|Qualities|Rules|Mishaps|Gained from|Talent effects|Notes)"/;
    expect(
      sourceOf(
        (text) => pattern.test(text),
        [
          "src/ui/EntryLines.tsx",
          "src/pages/CharacterSheet/weapons/AmmoEntryRow.tsx",
          "src/ui/UpgradeEntryCard.tsx",
        ]
      )
    ).toEqual([]);
  });

  it("writes no entry label by hand", () => {
    const pattern =
      /<span className=\{uiTextLabel\}>(Craftsmanship|Duration|Qualities|Rules|Mishaps|Gained [Ff]rom|Talent effects|Notes|Linked|Spare Cells|Clips|Rounds|Quantity|Qty)</;
    expect(sourceOf((text) => pattern.test(text), ["src/ui/EntryQuantityRow.tsx"])).toEqual([]);
  });

  it("writes no heading in an information window by hand", () => {
    const pattern = /<p className=\{(`\$\{)?(uiRuleName|uiTextLabel)/;
    expect(sourceOf((text) => pattern.test(text), ["src/ui/InfoSection.tsx"])).toEqual([]);
  });

  it("keeps accordions out of the owned entry row files", () => {
    const offenders = ownedEntryFiles.filter(
      (file) => !file.endsWith("TalentEntryCards.tsx") && read(file).includes("AccordionCard")
    );
    expect(offenders).toEqual([]);
  });

  it("gives every owned entry row a Notes line", () => {
    const missing = ownedEntryFiles.filter((file) => !read(file).includes("entryNotesLine("));
    expect(missing).toEqual([]);
  });

  it("draws the labelled lines of every card through EntryLines", () => {
    const missing = cardFiles.filter((file) => !read(file).includes("<EntryLines"));
    expect(missing).toEqual([]);
  });

  it("keeps one character's personal note out of every reusable definition", () => {
    const mismatched = sourceOf(
      (text) =>
        (text.match(/function toCustom\w*Data\(/g) ?? []).length !==
        (text.match(/personalNotes: _personalNotes/g) ?? []).length
    );
    expect(mismatched).toEqual([]);
    const total = sourceFiles(join(root, "src")).reduce(
      (sum, file) =>
        sum + (readFileSync(file, "utf8").match(/function toCustom\w*Data\(/g) ?? []).length,
      0
    );
    expect(total).toBe(11);
  });

  it("keeps the note when a custom definition is rebuilt", () => {
    const missing = [
      "src/pages/CharacterSheet/GearTab/index.tsx",
      "src/pages/CharacterSheet/DrugsTab/index.tsx",
      "src/pages/CharacterSheet/CyberneticsTab/index.tsx",
      "src/pages/CharacterSheet/ArmourTab/index.tsx",
      "src/pages/CharacterSheet/ArcheotechTab/index.tsx",
      "src/pages/CharacterSheet/PsychicTab/index.tsx",
    ].filter((file) => !read(file).includes("keepPersonalNotes("));
    expect(missing).toEqual([]);
  });
});
