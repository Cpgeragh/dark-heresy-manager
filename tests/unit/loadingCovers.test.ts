import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const src = join(__dirname, "../../src");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.name.endsWith(".tsx") ? [path] : [];
  });
}

/** Every place that draws the loading cover, and what it lies over, in the order written. */
const covers: Record<string, string[]> = {
  "components/AppPanelLoading.tsx": ["screen"],
  "components/RouteHolder.tsx": ["page"],
  "components/chat/ChatConversation.tsx": ["flat"],
  "pages/CampaignOverview/CustomItemAdminRow.tsx": ["card"],
  "pages/CampaignOverview/SectionPending.tsx": ["page"],
  "pages/CharacterSheet.tsx": ["page", "page", "page"],
  "pages/CharacterSheet/AdminTab.tsx": ["card"],
  "pages/CharacterSheet/PlayerPicker.tsx": ["screen"],
  "pages/Dashboard.tsx": ["card"],
  "ui/modals/ManageModal.tsx": ["card"],
};

describe("loading covers", () => {
  it("says what every loading cover lies over, so a new one has to choose", () => {
    const found: Record<string, string[]> = {};
    for (const file of sourceFiles(src)) {
      const uses = readFileSync(file, "utf8").match(/<PendingOverlay\b[\s\S]*?\/>/g);
      if (!uses) continue;
      found[relative(src, file).split(sep).join("/")] = uses.map(
        (use) => /cover="(\w+)"/.exec(use)?.[1] ?? "card"
      );
    }

    expect(found).toEqual(covers);
  });
});
