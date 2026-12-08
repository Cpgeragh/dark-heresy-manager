import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import * as ts from "typescript";
import { describe, expect, it } from "vitest";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

/** American spellings that have a UK spelling. Words that are only spelt one way in code are not here. */
const americanWords = [
  "colors?",
  "colored",
  "coloring",
  "colorful",
  "armou?r(?:ed|s)?".replace("armou?r", "armor"),
  "honors?",
  "honored",
  "favors?",
  "favorites?",
  "favored",
  "behaviors?",
  "neighbors?",
  "labor",
  "flavors?",
  "centers?",
  "centered",
  "centering",
  "meters?",
  "theaters?",
  "fibers?",
  "calibers?",
  "defenses?",
  "offenses?",
  "licenses?",
  "licensed",
  "gray",
  "catalogs?",
  "canceled",
  "canceling",
  "labeled",
  "labeling",
  "modeled",
  "modeling",
  "traveled",
  "traveling",
  "fueled",
  "leveled",
  "signaled",
  "jewelry",
  "aluminum",
  "sulfur",
  "skeptic",
  "skeptical",
  "maneuvers?",
  "enrolled?",
  "fulfill",
  "skillful",
  "installments?",
];

const izeNotWords = "siz|priz|seiz|capsiz|resiz|oversiz|downsiz|upsiz|assiz|baiz|maiz|bizar";
/** The listed words, in any case, but not as part of a hyphenated class name such as items-center. */
const listedPattern = new RegExp(
  `(?<![A-Za-z])(?<!-)(?:${americanWords.join("|")})(?![A-Za-z])`,
  "gi"
);

/**
 * Any word that ends like an American spelling (-ize, -ization, -yze). The word has no capital letter
 * inside it, so a name such as uiCounterSize is not read as one.
 */
const endingPattern = new RegExp(
  `(?<![A-Za-z])(?!(?:${izeNotWords}))[A-Za-z][a-z]{2,}(?:iz(?:e|es|ed|ing|ation|ations|er|ers)|yz(?:e|es|ed|ing|er|ers))(?![A-Za-z])`,
  "g"
);

const notAmerican = new RegExp(`^(?:${izeNotWords})`, "i");

function americanIn(text: string): string[] {
  return [...text.matchAll(listedPattern), ...text.matchAll(endingPattern)]
    .filter((match) => !notAmerican.test(match[0]))
    .sort((left, right) => (left.index ?? 0) - (right.index ?? 0))
    .map((match) => match[0]);
}

/**
 * The words that may still appear, by file, with the reason. Each is a name or an internal value,
 * not text that reads as an American spelling.
 */
const allowedAmerican: Record<string, { words: string[]; reason: string }> = {
  "src/pages/CharacterSheet/PsychicTab/CustomPowerForm.tsx": {
    words: ["meters"],
    reason: "the internal id of the range mode, whose label reads Metres",
  },
  "src/pages/CharacterSheet/weapons/CustomGrenadeForm.tsx": {
    words: ["capitalize"],
    reason: "the CSS class that capitalises the text",
  },
  "src/authStartupDiagnostics.ts": {
    words: ["authorized"],
    reason:
      "the Firebase error code auth/app-not-authorized, which must be spelt as Firebase spells it",
  },
  "src/ui/styles/glowPulseStyles.ts": {
    words: ["colors"],
    reason:
      "the Tailwind theme path colors.amber inside a class, which is spelt as Tailwind spells it",
  },
  "src/data/reference/gearReference.ts": {
    words: ["catechizer", "outsized"],
    reason: "the item name Ocular Catechizer, and the word outsized, which is spelt the same",
  },
};

interface Found {
  file: string;
  word: string;
  where: string;
}

function textHits(text: string, file: string, where: string, found: Found[]) {
  for (const word of americanIn(text)) {
    found.push({ file, word: word.toLowerCase(), where });
  }
}

function findings(): Found[] {
  const repo = join(__dirname, "../..");
  const found: Found[] = [];

  for (const file of sourceFiles(join(repo, "src"))) {
    const name = relative(repo, file).replace(/\\/g, "/");
    const text = readFileSync(file, "utf8");
    const source = ts.createSourceFile(
      file,
      text,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS
    );

    const visit = (node: ts.Node) => {
      let literal: string | null = null;
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) literal = node.text;
      else if (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node))
        literal = node.text;
      else if (ts.isJsxText(node)) literal = node.text;

      const parent = node.parent;
      const isImport = parent && (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent));
      if (literal !== null && !isImport) textHits(literal, name, "text", found);
      ts.forEachChild(node, visit);
    };
    visit(source);

    for (const line of text.split(/\r?\n/)) {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) {
        textHits(line, name, "comment", found);
      } else {
        const at = line.indexOf(" // ");
        if (at >= 0) textHits(line.slice(at), name, "comment", found);
      }
    }
  }

  const documents = [
    ...readdirSync(join(repo, "docs"))
      .filter((entry) => entry.endsWith(".md"))
      .map((entry) => join("docs", entry)),
    "README.md",
    "CONTRIBUTING.md",
  ];
  for (const document of documents) {
    const text = readFileSync(join(repo, document), "utf8");
    for (const line of text.split(/\r?\n/)) {
      if (/classDef/.test(line)) continue;
      textHits(line.replace(/`[^`]*`/g, ""), document.replace(/\\/g, "/"), "document", found);
    }
  }

  return found;
}

describe("UK spelling", () => {
  it("leaves no American spelling in the app text, the comments or the documents, except the listed words", () => {
    const unexpected = findings()
      .filter(({ file, word }) => !allowedAmerican[file]?.words.includes(word))
      .map(({ file, word, where }) => `${file}: ${word} (${where})`);

    expect(unexpected).toEqual([]);
  }, 60_000);

  it("lists only words that are still there", () => {
    const found = findings();
    const stale: string[] = [];

    for (const [file, { words }] of Object.entries(allowedAmerican)) {
      for (const word of words) {
        if (!found.some((hit) => hit.file === file && hit.word === word)) {
          stale.push(`${file}: ${word}`);
        }
      }
    }

    expect(stale).toEqual([]);
  }, 60_000);

  it("flags an American spelling of each kind", () => {
    const flagged = (text: string) => americanIn(text);

    expect(
      flagged("The armor color is gray and the organization recognizes a defense center.")
    ).toEqual(["armor", "color", "gray", "organization", "recognizes", "defense", "center"]);
    expect(flagged("synchronization authorizes behavior analyzed catalog licence")).toEqual([
      "synchronization",
      "authorizes",
      "behavior",
      "analyzed",
      "catalog",
    ]);
    expect(
      flagged(
        "The colour of the armour is grey; items-center size resize prize sizes licence metres"
      )
    ).toEqual([]);
  });
});
