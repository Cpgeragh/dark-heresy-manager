import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { callables, authState, httpsCallableMock } = vi.hoisted(() => {
  const callables = new Map<string, ReturnType<typeof vi.fn>>();
  return {
    callables,
    authState: { currentUser: { uid: "user-1" } as { uid: string } | null },
    httpsCallableMock: vi.fn((_functions: unknown, name: string) => {
      const callable = vi.fn(async () => ({ data: { awake: true, cold: false } }));
      callables.set(name, callable);
      return callable;
    }),
  };
});

vi.mock("firebase/functions", () => ({ httpsCallable: httpsCallableMock }));
vi.mock("../../src/firebase", () => ({
  functions: { region: "europe-west2" },
  get auth() {
    return authState;
  },
}));

import { WAKE_WINDOW_MS, isServerCallRecent, serverCall } from "../../src/services/serverCalls";
import { wakeServer } from "../../src/services/serverWakeUp";

describe("server calls and wake-ups", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T10:00:00Z"));
    authState.currentUser = { uid: "user-1" };
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("hands a call to Firebase under the job's name and records the time", async () => {
    const call = serverCall<{ id: string }, { ok: boolean }>("jobRecorded");

    expect(httpsCallableMock).toHaveBeenCalledWith(expect.anything(), "jobRecorded");
    expect(isServerCallRecent("jobRecorded")).toBe(false);
    await call({ id: "a" });

    expect(callables.get("jobRecorded")).toHaveBeenCalledWith({ id: "a" });
    expect(isServerCallRecent("jobRecorded")).toBe(true);
  });

  it("treats a job as recent only for the length of the wake-up window", async () => {
    await serverCall("jobWindow")({});

    vi.advanceTimersByTime(WAKE_WINDOW_MS - 1);
    expect(isServerCallRecent("jobWindow")).toBe(true);
    vi.advanceTimersByTime(1);
    expect(isServerCallRecent("jobWindow")).toBe(false);
  });

  it("wakes a job that has not been used, with exactly { wakeUp: true }", () => {
    wakeServer(["jobFresh"]);

    expect(callables.get("jobFresh")).toHaveBeenCalledOnce();
    expect(callables.get("jobFresh")).toHaveBeenCalledWith({ wakeUp: true });
  });

  it("does not wake a job again inside the window, even for repeated opens", () => {
    wakeServer(["jobRepeat"]);
    wakeServer(["jobRepeat"]);
    wakeServer(["jobRepeat"]);

    expect(callables.get("jobRepeat")).toHaveBeenCalledOnce();
  });

  it("wakes the job again once the window has passed", () => {
    wakeServer(["jobAgain"]);
    vi.advanceTimersByTime(WAKE_WINDOW_MS);
    wakeServer(["jobAgain"]);

    expect(callables.get("jobAgain")).toHaveBeenCalledTimes(2);
  });

  it("counts a real call as a wake-up, so no wake-up follows it", async () => {
    await serverCall("jobReal")({ id: "a" });
    wakeServer(["jobReal"]);

    expect(callables.get("jobReal")).toHaveBeenCalledOnce();
    expect(callables.get("jobReal")).toHaveBeenCalledWith({ id: "a" });
  });

  it("tracks each job separately", () => {
    wakeServer(["jobOne"]);
    wakeServer(["jobOne", "jobTwo"]);

    expect(callables.get("jobOne")).toHaveBeenCalledOnce();
    expect(callables.get("jobTwo")).toHaveBeenCalledOnce();
  });

  it("sends nothing when nobody is signed in", () => {
    authState.currentUser = null;
    wakeServer(["jobSignedOut"]);

    expect(httpsCallableMock).not.toHaveBeenCalledWith(expect.anything(), "jobSignedOut");
  });

  it("sends nothing while the browser is offline", () => {
    vi.stubGlobal("navigator", { onLine: false });
    try {
      wakeServer(["jobOffline"]);
      expect(httpsCallableMock).not.toHaveBeenCalledWith(expect.anything(), "jobOffline");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("swallows a failed wake-up and does not try again straight away", async () => {
    httpsCallableMock.mockImplementationOnce((_functions: unknown, name: string) => {
      const callable = vi.fn(async () => {
        throw new Error("unavailable");
      });
      callables.set(name, callable);
      return callable;
    });

    expect(() => wakeServer(["jobFails"])).not.toThrow();
    await vi.advanceTimersByTimeAsync(0);
    wakeServer(["jobFails"]);

    expect(callables.get("jobFails")).toHaveBeenCalledOnce();
  });
});
