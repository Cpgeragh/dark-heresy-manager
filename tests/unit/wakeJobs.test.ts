import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { characterMenuJobs } from "../../src/context/wakeJobs";

const root = join(__dirname, "../..");

/** Every job the server exports, read from its index file. */
function serverJobs(): string[] {
  const index = readFileSync(join(root, "functions/src/index.ts"), "utf8");
  return [...index.matchAll(/export const (\w+) = onCall/g)].map((match) => match[1]);
}

/** Every quoted job name in the app's wake lists. */
function wakeJobNames(): string[] {
  const source = readFileSync(join(root, "src/context/wakeJobs.ts"), "utf8");
  return [...source.matchAll(/"([A-Za-z]+)"/g)].map((match) => match[1]);
}

describe("wake-up job lists", () => {
  it("name only jobs the server really has, so a typo cannot slip through", () => {
    const real = new Set(serverJobs());

    expect(real.size).toBeGreaterThan(30);
    expect(wakeJobNames().filter((name) => !real.has(name))).toEqual([]);
  });

  it("are written only in wakeJobs.ts, not on the screens", () => {
    const real = new Set(serverJobs());
    const offenders: string[] = [];
    for (const file of [
      "src/pages/Dashboard.tsx",
      "src/pages/Settings.tsx",
      "src/pages/Onboarding.tsx",
      "src/pages/CharacterSheet/CharacterKebabContent.tsx",
      "src/pages/CampaignOverview/CharacterRow.tsx",
    ]) {
      const text = readFileSync(join(root, file), "utf8");
      for (const match of text.matchAll(/(?:useWakeServer\(|jobs=\{)\[?\s*"(\w+)"/g)) {
        if (real.has(match[1])) offenders.push(`${file}: ${match[1]}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe("characterMenuJobs", () => {
  it("offers make for a manager with no code, and revoke when there is one", () => {
    expect(
      characterMenuJobs({
        canManageRecoveryCode: true,
        hasRecoveryCode: false,
        canPlayerRelease: false,
      })
    ).toEqual(["registerRecoveryCode"]);
    expect(
      characterMenuJobs({
        canManageRecoveryCode: true,
        hasRecoveryCode: true,
        canPlayerRelease: false,
      })
    ).toEqual(["revokeRecoveryCode"]);
  });

  it("offers release to a player and nothing to someone who can do neither", () => {
    expect(
      characterMenuJobs({
        canManageRecoveryCode: false,
        hasRecoveryCode: true,
        canPlayerRelease: true,
      })
    ).toEqual(["releaseCharacter"]);
    expect(
      characterMenuJobs({
        canManageRecoveryCode: false,
        hasRecoveryCode: true,
        canPlayerRelease: false,
      })
    ).toEqual([]);
  });
});
