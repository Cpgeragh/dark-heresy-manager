// tests/unit/useCharacterMutations.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCharacterMutations } from "../../src/hooks/useCharacterMutations";
import {
  adjustCharacterXp as adjustCharacterXpService,
  forceReleaseCharacter as forceReleaseCharacterService,
  patchCharacterField as patchCharacterFieldService,
  patchCharacterFields as patchCharacterFieldsService,
  patchCharacterCollectionField as patchCharacterCollectionFieldService,
} from "../../src/services/characterService";
import type { Character } from "../../src/types/Character";

vi.mock("../../src/services/characterService", () => ({
  adjustCharacterXp: vi.fn(),
  forceAssignCharacter: vi.fn(),
  forceReleaseCharacter: vi.fn(),
  patchCharacterField: vi.fn(),
  patchCharacterFields: vi.fn(),
  patchCharacterCollectionField: vi.fn(),
  releaseCharacter: vi.fn(),
  updateCharacter: vi.fn(),
}));

const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();
const mockToast = { error: mockToastError, success: mockToastSuccess };
vi.mock("../../src/components/Toast", () => ({
  useToast: () => mockToast,
}));

const mockPatchCharacterField = vi.mocked(patchCharacterFieldService);
const mockForceReleaseCharacter = vi.mocked(forceReleaseCharacterService);
const mockAdjustCharacterXp = vi.mocked(adjustCharacterXpService);
const mockPatchCharacterFields = vi.mocked(patchCharacterFieldsService);
const mockPatchCharacterCollectionField = vi.mocked(patchCharacterCollectionFieldService);

const baseCharacter = {
  id: "char-1",
  characteristics: {
    ws: { base: 30, advances: 0 },
    bs: { base: 30, advances: 0 },
    s: { base: 30, advances: 0 },
    t: { base: 30, advances: 0 },
    ag: { base: 30, advances: 0 },
    int: { base: 30, advances: 0 },
    per: { base: 30, advances: 0 },
    wp: { base: 30, advances: 0 },
    fel: { base: 30, advances: 0 },
  },
} as Character;

describe("useCharacterMutations: patchField", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls patchCharacterField with the campaign, character, field, and value", async () => {
    mockPatchCharacterField.mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: true,
      })
    );

    await act(() => result.current.patchField("notes", "Hello" as never));

    expect(mockPatchCharacterField).toHaveBeenCalledWith("camp-1", "char-1", "notes", "Hello");
  });

  it("does nothing when not allowed to edit", async () => {
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: false,
      })
    );

    await act(() => result.current.patchField("notes", "Hello" as never));

    expect(mockPatchCharacterField).not.toHaveBeenCalled();
  });

  it("shows an error toast and does not throw when the Function call fails", async () => {
    mockPatchCharacterField.mockRejectedValue(new Error("permission-denied"));
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: true,
      })
    );

    await act(() => result.current.patchField("notes", "Hello" as never));

    expect(mockToastError).toHaveBeenCalledWith(expect.stringContaining("permission-denied"));
  });

  it("keeps isUpdating true until every overlapping mutation has completed", async () => {
    let finishFirst!: () => void;
    let finishSecond!: () => void;
    mockPatchCharacterField
      .mockImplementationOnce(() => new Promise<void>((resolve) => (finishFirst = resolve)))
      .mockImplementationOnce(() => new Promise<void>((resolve) => (finishSecond = resolve)));
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: true,
      })
    );

    let first!: Promise<boolean>;
    let second!: Promise<boolean>;
    act(() => {
      first = result.current.patchField("notes", "First" as never);
      second = result.current.patchField("notes", "Second" as never);
    });
    expect(result.current.isUpdating).toBe(true);

    await act(async () => {
      finishFirst();
      await first;
    });
    expect(result.current.isUpdating).toBe(true);

    await act(async () => {
      finishSecond();
      await second;
    });
    expect(result.current.isUpdating).toBe(false);
  });

  it("keeps generic mutation callbacks stable when a fresh character snapshot remains available", () => {
    const { result, rerender } = renderHook(
      ({ character }: { character: Character | null }) =>
        useCharacterMutations({
          campaignId: "camp-1",
          characterId: "char-1",
          character,
          allowedToEdit: true,
        }),
      { initialProps: { character: baseCharacter as Character | null } }
    );
    const initial = {
      updateField: result.current.updateField,
      patchField: result.current.patchField,
      patchFields: result.current.patchFields,
    };

    rerender({ character: { ...baseCharacter, notes: "new snapshot" } as unknown as Character });

    expect(result.current.updateField).toBe(initial.updateField);
    expect(result.current.patchField).toBe(initial.patchField);
    expect(result.current.patchFields).toBe(initial.patchFields);
  });
});

describe("useCharacterMutations: updateCharacteristic", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("merges the changed stat into the full characteristics map and calls patchCharacterField", async () => {
    mockPatchCharacterField.mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: true,
      })
    );

    await act(() => result.current.updateCharacteristic("ws", { base: 30, advances: 2 }));

    expect(mockPatchCharacterField).toHaveBeenCalledWith("camp-1", "char-1", "characteristics", {
      ...baseCharacter.characteristics,
      ws: { base: 30, advances: 2 },
    });
  });

  it("does nothing when not allowed to edit", async () => {
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: false,
      })
    );

    await act(() => result.current.updateCharacteristic("ws", { base: 30, advances: 2 }));

    expect(mockPatchCharacterField).not.toHaveBeenCalled();
  });

  it("shows an error toast and does not throw when the Function call fails", async () => {
    mockPatchCharacterField.mockRejectedValue(new Error("permission-denied"));
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: true,
      })
    );

    await act(() => result.current.updateCharacteristic("ws", { base: 30, advances: 2 }));

    expect(mockToastError).toHaveBeenCalledWith(expect.stringContaining("permission-denied"));
  });

  it("reports whether the save was accepted", async () => {
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: true,
      })
    );

    let accepted: boolean | undefined;
    mockPatchCharacterField.mockResolvedValueOnce(undefined);
    await act(async () => {
      accepted = await result.current.updateCharacteristic("ws", { base: 30, advances: 2 });
    });
    expect(accepted).toBe(true);

    mockPatchCharacterField.mockRejectedValueOnce(new Error("permission-denied"));
    await act(async () => {
      accepted = await result.current.updateCharacteristic("ws", { base: 30, advances: 3 });
    });
    expect(accepted).toBe(false);
  });
});

describe("useCharacterMutations: patchFields", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls patchCharacterFields with the campaign, character, and the fields map", async () => {
    mockPatchCharacterFields.mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: true,
      })
    );

    await act(() =>
      result.current.patchFields({
        talentsAndTraits: { talents: [], traits: [] },
        psychic: { psyRating: 1 },
      })
    );

    expect(mockPatchCharacterFields).toHaveBeenCalledWith("camp-1", "char-1", {
      talentsAndTraits: { talents: [], traits: [] },
      psychic: { psyRating: 1 },
    });
  });

  it("does nothing when not allowed to edit", async () => {
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: false,
      })
    );

    await act(() => result.current.patchFields({ psychic: { psyRating: 1 } }));

    expect(mockPatchCharacterFields).not.toHaveBeenCalled();
  });

  it("shows an error toast and does not throw when the Function call fails", async () => {
    mockPatchCharacterFields.mockRejectedValue(new Error("permission-denied"));
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: true,
      })
    );

    await act(() => result.current.patchFields({ psychic: { psyRating: 1 } }));

    expect(mockToastError).toHaveBeenCalledWith(expect.stringContaining("permission-denied"));
  });
});

describe("useCharacterMutations: patchCollectionField", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("routes a collection update through the numeric-aware service", async () => {
    mockPatchCharacterCollectionField.mockResolvedValue(undefined);
    const before = [{ id: "drug-1", quantity: 2 }];
    const after = [{ id: "drug-1", quantity: 3 }];
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: true,
      })
    );

    await act(() => result.current.patchCollectionField("drugs", before, after));

    expect(mockPatchCharacterCollectionField).toHaveBeenCalledWith(
      "camp-1",
      "char-1",
      "drugs",
      before,
      after,
      { flushPendingNumbers: false }
    );
  });
});

describe("useCharacterMutations: adjustXp", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("routes a signed XP adjustment through the ledger service", async () => {
    mockAdjustCharacterXp.mockResolvedValue(undefined);
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: true,
      })
    );

    let saved = false;
    await act(async () => {
      saved = await result.current.adjustXp(-100, "Corrected award");
    });
    expect(saved).toBe(true);
    expect(mockAdjustCharacterXp).toHaveBeenCalledWith("camp-1", "char-1", -100, "Corrected award");
  });

  it("does nothing while character editing is disabled", async () => {
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: false,
      })
    );

    let saved = true;
    await act(async () => {
      saved = await result.current.adjustXp(100, "Award");
    });
    expect(saved).toBe(false);
    expect(mockAdjustCharacterXp).not.toHaveBeenCalled();
  });
});

describe("useCharacterMutations: optimistic updates", () => {
  function makeOverlay() {
    return { apply: vi.fn(() => 7), confirm: vi.fn(), revert: vi.fn() };
  }

  function renderMutations(overlay: ReturnType<typeof makeOverlay>) {
    return renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: true,
        overlay,
      })
    );
  }

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("applies the value before saving and confirms it once the save succeeds", async () => {
    mockPatchCharacterField.mockResolvedValue(undefined);
    const overlay = makeOverlay();
    const { result } = renderMutations(overlay);

    await act(() => result.current.patchField("shields", [], { optimistic: true }));

    expect(overlay.apply).toHaveBeenCalledWith("shields", []);
    expect(overlay.apply.mock.invocationCallOrder[0]).toBeLessThan(
      mockPatchCharacterField.mock.invocationCallOrder[0]
    );
    expect(overlay.confirm).toHaveBeenCalledWith("shields", 7);
    expect(overlay.revert).not.toHaveBeenCalled();
  });

  it("reverts the value and shows the error when the save fails", async () => {
    mockPatchCharacterField.mockRejectedValue(new Error("permission-denied"));
    const overlay = makeOverlay();
    const { result } = renderMutations(overlay);

    await act(() => result.current.patchField("shields", [], { optimistic: true }));

    expect(overlay.revert).toHaveBeenCalledWith("shields", 7);
    expect(overlay.confirm).not.toHaveBeenCalled();
    expect(mockToastError).toHaveBeenCalledWith(expect.stringContaining("permission-denied"));
  });

  it("leaves the overlay alone when the call is not optimistic", async () => {
    mockPatchCharacterField.mockResolvedValue(undefined);
    const overlay = makeOverlay();
    const { result } = renderMutations(overlay);

    await act(() => result.current.patchField("shields", []));

    expect(overlay.apply).not.toHaveBeenCalled();
    expect(overlay.confirm).not.toHaveBeenCalled();
  });

  it("does not apply anything when editing is not allowed", async () => {
    const overlay = makeOverlay();
    const { result } = renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: false,
        overlay,
      })
    );

    await act(() => result.current.patchField("shields", [], { optimistic: true }));

    expect(overlay.apply).not.toHaveBeenCalled();
    expect(mockPatchCharacterField).not.toHaveBeenCalled();
  });

  it("applies and confirms a collection change", async () => {
    mockPatchCharacterCollectionField.mockResolvedValue(undefined);
    const overlay = makeOverlay();
    const { result } = renderMutations(overlay);
    const after = [{ id: "w1", equipped: true }];

    await act(() =>
      result.current.patchCollectionField("rangedWeapons", [], after, { optimistic: true })
    );

    expect(overlay.apply).toHaveBeenCalledWith("rangedWeapons", after);
    expect(mockPatchCharacterCollectionField).toHaveBeenCalledWith(
      "camp-1",
      "char-1",
      "rangedWeapons",
      [],
      after,
      { flushPendingNumbers: true }
    );
    expect(overlay.confirm).toHaveBeenCalledWith("rangedWeapons", 7);
  });

  it("reverts a collection change and shows the error when the save fails", async () => {
    mockPatchCharacterCollectionField.mockRejectedValue(new Error("not editable"));
    const overlay = makeOverlay();
    const { result } = renderMutations(overlay);

    await act(() =>
      result.current.patchCollectionField("meleeWeapons", [], [{ id: "m1" }], { optimistic: true })
    );

    expect(overlay.revert).toHaveBeenCalledWith("meleeWeapons", 7);
    expect(mockToastError).toHaveBeenCalledWith(expect.stringContaining("not editable"));
  });
});

describe("useCharacterMutations: grouped counter saves", () => {
  const counterOptions = { optimistic: true, coalesceMs: 300 };

  function makeOverlay() {
    let version = 0;
    return { apply: vi.fn(() => ++version), confirm: vi.fn(), revert: vi.fn() };
  }

  function renderMutations(overlay: ReturnType<typeof makeOverlay>) {
    return renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character: baseCharacter,
        allowedToEdit: true,
        overlay,
      })
    );
  }

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows each change at once and sends one save with the latest value after the pause", async () => {
    mockPatchCharacterField.mockResolvedValue(undefined);
    const overlay = makeOverlay();
    const { result } = renderMutations(overlay);

    let first!: Promise<boolean>;
    let second!: Promise<boolean>;
    act(() => {
      first = result.current.patchField(
        "wounds",
        { total: 20, current: 5 } as never,
        counterOptions
      );
      second = result.current.patchField(
        "wounds",
        { total: 20, current: 6 } as never,
        counterOptions
      );
    });

    expect(overlay.apply).toHaveBeenCalledTimes(2);
    expect(mockPatchCharacterField).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
      await Promise.all([first, second]);
    });

    expect(mockPatchCharacterField).toHaveBeenCalledOnce();
    expect(mockPatchCharacterField).toHaveBeenCalledWith("camp-1", "char-1", "wounds", {
      total: 20,
      current: 6,
    });
    expect(overlay.confirm).toHaveBeenCalledWith("wounds", 2);
  });

  it("sends an ordinary save for the same field at once and drops the pending counter save", async () => {
    mockPatchCharacterField.mockResolvedValue(undefined);
    const overlay = makeOverlay();
    const { result } = renderMutations(overlay);

    let counter!: Promise<boolean>;
    let ordinary!: Promise<boolean>;
    act(() => {
      counter = result.current.patchField(
        "corruption",
        { points: 5, malignancies: [] },
        counterOptions
      );
      ordinary = result.current.patchField(
        "corruption",
        { points: 5, malignancies: [{ id: "m1", name: "Witch-mark" }] },
        { optimistic: true }
      );
    });

    await act(async () => {
      await Promise.all([counter, ordinary]);
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(mockPatchCharacterField).toHaveBeenCalledOnce();
    expect(mockPatchCharacterField).toHaveBeenCalledWith(
      "camp-1",
      "char-1",
      "corruption",
      expect.objectContaining({ malignancies: [expect.objectContaining({ id: "m1" })] })
    );
  });

  it("reverts once and shows one error when the grouped save fails", async () => {
    mockPatchCharacterField.mockRejectedValue(new Error("not editable"));
    const overlay = makeOverlay();
    const { result } = renderMutations(overlay);

    let first!: Promise<boolean>;
    let second!: Promise<boolean>;
    act(() => {
      first = result.current.patchField("fate", { total: 3, current: 1 }, counterOptions);
      second = result.current.patchField("fate", { total: 3, current: 0 }, counterOptions);
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
      await Promise.all([first, second]);
    });

    expect(overlay.revert).toHaveBeenCalledOnce();
    expect(overlay.revert).toHaveBeenCalledWith("fate", 2);
    expect(mockToastError).toHaveBeenCalledOnce();
  });

  it("keeps separate pending saves for different fields", async () => {
    mockPatchCharacterField.mockResolvedValue(undefined);
    const overlay = makeOverlay();
    const { result } = renderMutations(overlay);

    let wounds!: Promise<boolean>;
    let fate!: Promise<boolean>;
    act(() => {
      wounds = result.current.patchField(
        "wounds",
        { total: 20, current: 4 } as never,
        counterOptions
      );
      fate = result.current.patchField("fate", { total: 3, current: 1 }, counterOptions);
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
      await Promise.all([wounds, fate]);
    });

    expect(mockPatchCharacterField).toHaveBeenCalledTimes(2);
  });

  it("sends a pending counter save straight away when the sheet is left", async () => {
    mockPatchCharacterField.mockResolvedValue(undefined);
    const overlay = makeOverlay();
    const { result, unmount } = renderMutations(overlay);

    act(() => {
      void result.current.patchField("fate", { total: 3, current: 2 }, counterOptions);
    });
    expect(mockPatchCharacterField).not.toHaveBeenCalled();

    unmount();
    await vi.advanceTimersByTimeAsync(0);

    expect(mockPatchCharacterField).toHaveBeenCalledWith("camp-1", "char-1", "fate", {
      total: 3,
      current: 2,
    });
  });
});

describe("useCharacterMutations: dmForceRelease", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function renderForceRelease(character: Character | null = baseCharacter) {
    return renderHook(() =>
      useCharacterMutations({
        campaignId: "camp-1",
        characterId: "char-1",
        character,
        allowedToEdit: true,
      })
    );
  }

  it("returns true and confirms with a message when the force release works", async () => {
    mockForceReleaseCharacter.mockResolvedValue(undefined);
    const { result } = renderForceRelease();

    let outcome: boolean | undefined;
    await act(async () => {
      outcome = await result.current.dmForceRelease();
    });

    expect(outcome).toBe(true);
    expect(mockForceReleaseCharacter).toHaveBeenCalledWith("camp-1", "char-1");
    expect(mockToastSuccess).toHaveBeenCalledWith("Character force-released");
  });

  it("returns false and shows the error when the force release fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mockForceReleaseCharacter.mockRejectedValue(new Error("Not allowed."));
    const { result } = renderForceRelease();

    let outcome: boolean | undefined;
    await act(async () => {
      outcome = await result.current.dmForceRelease();
    });

    expect(outcome).toBe(false);
    expect(mockToastError).toHaveBeenCalledWith("Force release failed: Not allowed.");
  });

  it("returns false and calls nothing before the character has loaded", async () => {
    const { result } = renderForceRelease(null);

    let outcome: boolean | undefined;
    await act(async () => {
      outcome = await result.current.dmForceRelease();
    });

    expect(outcome).toBe(false);
    expect(mockForceReleaseCharacter).not.toHaveBeenCalled();
  });
});
