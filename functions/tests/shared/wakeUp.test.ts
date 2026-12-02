// functions/tests/shared/wakeUp.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { logger } from "firebase-functions";

vi.mock("firebase-functions", () => ({
  logger: { info: vi.fn() },
}));

describe("wake-up requests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("recognises exactly { wakeUp: true } and nothing else", async () => {
    const { isWakeUpRequest } = await import("../../src/shared/wakeUp");

    expect(isWakeUpRequest({ wakeUp: true })).toBe(true);
    expect(isWakeUpRequest({ wakeUp: false })).toBe(false);
    expect(isWakeUpRequest({ wakeUp: "true" })).toBe(false);
    expect(isWakeUpRequest({ wakeUp: true, code: "DH-ABCD-1234" })).toBe(false);
    expect(isWakeUpRequest({})).toBe(false);
    expect(isWakeUpRequest(null)).toBe(false);
    expect(isWakeUpRequest(undefined)).toBe(false);
    expect(isWakeUpRequest("wakeUp")).toBe(false);
  });

  it("reports the first request a running copy serves as cold and every later one as warm", async () => {
    const { takeColdStart } = await import("../../src/shared/wakeUp");

    expect(takeColdStart()).toBe(true);
    expect(takeColdStart()).toBe(false);
    expect(takeColdStart()).toBe(false);
  });

  it("starts cold again for a fresh copy", async () => {
    const first = await import("../../src/shared/wakeUp");
    expect(first.takeColdStart()).toBe(true);

    vi.resetModules();
    const second = await import("../../src/shared/wakeUp");
    expect(second.takeColdStart()).toBe(true);
  });

  it("replies awake with the cold flag and logs the job name and flag only", async () => {
    const { answerWakeUp } = await import("../../src/shared/wakeUp");

    expect(answerWakeUp("patch-character-field", true)).toEqual({ awake: true, cold: true });
    expect(answerWakeUp("patch-character-field", false)).toEqual({ awake: true, cold: false });
    expect(logger.info).toHaveBeenNthCalledWith(1, "wake-up", {
      operation: "patch-character-field",
      cold: true,
    });
    expect(logger.info).toHaveBeenNthCalledWith(2, "wake-up", {
      operation: "patch-character-field",
      cold: false,
    });
  });
});
