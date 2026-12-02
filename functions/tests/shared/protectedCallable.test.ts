// functions/tests/shared/protectedCallable.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { HttpsError, type CallableRequest } from "firebase-functions/v2/https";
import { logger } from "firebase-functions";
import { protectedCallable } from "../../src/shared/protectedCallable";
import { withSafeErrors } from "../../src/shared/errors";
import { requireAuth } from "../../src/shared/auth";
import { assertRequestFields } from "../../src/shared/validation";
import { enforceRateLimit } from "../../src/shared/rateLimit";
import { claimIdempotency } from "../../src/shared/idempotency";
import { recordCallableOutcome } from "../../src/shared/audit";

vi.mock("firebase-functions", () => ({
  logger: { warn: vi.fn(), info: vi.fn() },
}));

vi.mock("../../src/shared/errors", () => ({
  withSafeErrors: vi.fn((_operation: string, handler: () => Promise<unknown>) => handler()),
}));
vi.mock("../../src/shared/auth", () => ({ requireAuth: vi.fn() }));
vi.mock("../../src/shared/validation", () => ({
  assertRequestFields: vi.fn(),
  assertFieldShapes: vi.fn(),
  assertRequestPayloadBounds: vi.fn(),
}));
vi.mock("../../src/shared/rateLimit", () => ({ enforceRateLimit: vi.fn() }));
vi.mock("../../src/shared/idempotency", () => ({
  claimIdempotency: vi.fn(async () => ({
    kind: "claimed" as const,
    execution: { runTransaction: vi.fn() },
    hasCompleted: () => true,
    release: vi.fn(),
  })),
}));
vi.mock("../../src/shared/audit", () => ({ recordCallableOutcome: vi.fn() }));

function makeRequest(data: unknown = {}): CallableRequest {
  return { data } as CallableRequest;
}

describe("protectedCallable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireAuth).mockReturnValue({ uid: "user-1", appCheckVerified: true });
    vi.mocked(enforceRateLimit).mockResolvedValue(undefined);
    vi.mocked(recordCallableOutcome).mockResolvedValue(undefined);
  });

  it("runs auth, validation, and the handler in order, and records a success outcome", async () => {
    const handler = vi.fn(async () => "handler-result");

    const result = await protectedCallable({
      request: makeRequest({ code: "DH-ABCD-1234" }),
      operation: "test-op",
      allowedFields: ["code"],
      handler,
    });

    expect(result).toBe("handler-result");
    expect(requireAuth).toHaveBeenCalled();
    expect(assertRequestFields).toHaveBeenCalledWith({ code: "DH-ABCD-1234" }, ["code"], []);
    expect(handler).toHaveBeenCalledWith({
      uid: "user-1",
      appCheckVerified: true,
      data: { code: "DH-ABCD-1234" },
      idempotency: null,
    });
    expect(recordCallableOutcome).toHaveBeenCalledWith(
      expect.objectContaining({ operation: "test-op", actorUid: "user-1", outcome: "success" })
    );
  });

  it("never forwards a raw Recovery Code to audit or usage metrics", async () => {
    const code = "DH-ABCD-1234";

    await protectedCallable({
      request: makeRequest({ code }),
      operation: "claim-character",
      allowedFields: ["code"],
      handler: async () => "ok",
    });

    expect(JSON.stringify(vi.mocked(recordCallableOutcome).mock.calls)).not.toContain(code);
    expect(recordCallableOutcome).toHaveBeenCalledWith({
      operation: "claim-character",
      actorUid: "user-1",
      outcome: "success",
    });
  });

  it("enforces every configured rate limit, in order, before running the handler", async () => {
    await protectedCallable({
      request: makeRequest(),
      operation: "test-op",
      allowedFields: [],
      rateLimits: [
        { key: "key-a", limit: 5, windowMs: 900_000 },
        { key: "key-b", limit: 10, windowMs: 60_000 },
      ],
      handler: async () => "ok",
    });

    expect(enforceRateLimit).toHaveBeenNthCalledWith(1, {
      key: "key-a",
      limit: 5,
      windowMs: 900_000,
    });
    expect(enforceRateLimit).toHaveBeenNthCalledWith(2, {
      key: "key-b",
      limit: 10,
      windowMs: 60_000,
    });
  });

  it("does not enforce any rate limit when none are configured", async () => {
    await protectedCallable({
      request: makeRequest(),
      operation: "test-op",
      allowedFields: [],
      handler: async () => "ok",
    });

    expect(enforceRateLimit).not.toHaveBeenCalled();
  });

  it("logs a rate-limit rejection without logging its account key", async () => {
    vi.mocked(enforceRateLimit).mockRejectedValueOnce(new HttpsError("resource-exhausted", "Wait"));
    await expect(
      protectedCallable({
        request: makeRequest(),
        operation: "patch-character-field",
        allowedFields: [],
        rateLimits: [{ key: "patch-character-field:private-user", limit: 1, windowMs: 1000 }],
        handler: async () => "ok",
      })
    ).rejects.toMatchObject({ code: "resource-exhausted" });
    expect(logger.warn).toHaveBeenCalledWith("rate-limit-rejected", {
      operation: "patch-character-field",
    });
    expect(JSON.stringify(vi.mocked(logger.warn).mock.calls)).not.toContain("private-user");
  });

  it("routes the handler through idempotency when a key is supplied", async () => {
    await protectedCallable({
      request: makeRequest(),
      operation: "test-op",
      allowedFields: [],
      idempotencyKey: "idem-1",
      handler: async () => "ok",
    });

    expect(claimIdempotency).toHaveBeenCalledWith("idem-1");
  });

  it("releases an idempotency claim if the rate limit rejects the call it raced against", async () => {
    vi.mocked(enforceRateLimit).mockRejectedValueOnce(new HttpsError("resource-exhausted", "Wait"));
    const release = vi.fn();
    vi.mocked(claimIdempotency).mockResolvedValueOnce({
      kind: "claimed",
      execution: { runTransaction: vi.fn() },
      hasCompleted: () => false,
      release,
    });

    await expect(
      protectedCallable({
        request: makeRequest(),
        operation: "test-op",
        allowedFields: [],
        rateLimits: [{ key: "key-a", limit: 1, windowMs: 1000 }],
        idempotencyKey: "idem-1",
        handler: async () => "ok",
      })
    ).rejects.toMatchObject({ code: "resource-exhausted" });

    expect(release).toHaveBeenCalledOnce();
  });

  it("records a failure outcome and rethrows when the handler throws", async () => {
    const failure = new Error("handler failed");

    await expect(
      protectedCallable({
        request: makeRequest(),
        operation: "test-op",
        allowedFields: [],
        handler: async () => {
          throw failure;
        },
      })
    ).rejects.toBe(failure);

    expect(recordCallableOutcome).toHaveBeenCalledWith(
      expect.objectContaining({ operation: "test-op", actorUid: "user-1", outcome: "failure" })
    );
  });

  it("does not let an audit/metric recording failure mask a successful result", async () => {
    vi.mocked(recordCallableOutcome).mockRejectedValue(new Error("audit write failed with secret"));

    const result = await protectedCallable({
      request: makeRequest(),
      operation: "test-op",
      allowedFields: [],
      handler: async () => "handler-result",
    });

    expect(result).toBe("handler-result");
    expect(logger.warn).toHaveBeenCalledWith("Failed to record audit/metric for test-op");
    expect(JSON.stringify(vi.mocked(logger.warn).mock.calls)).not.toContain("secret");
  });

  it("waits for the single durable outcome commit", async () => {
    let resolveCommit!: () => void;
    vi.mocked(recordCallableOutcome).mockImplementation(
      () => new Promise<void>((resolve) => (resolveCommit = resolve))
    );

    const pending = protectedCallable({
      request: makeRequest(),
      operation: "test-op",
      allowedFields: [],
      handler: async () => "ok",
    });

    await vi.waitFor(() => {
      expect(recordCallableOutcome).toHaveBeenCalledOnce();
    });
    resolveCommit();

    await expect(pending).resolves.toBe("ok");
  });

  describe("wake-up requests", () => {
    it("answers a signed-in wake-up without running any check or the handler", async () => {
      const handler = vi.fn(async () => "handler-result");

      const result = await protectedCallable({
        request: makeRequest({ wakeUp: true }),
        operation: "test-op",
        allowedFields: ["code"],
        rateLimits: [{ key: "key-a", limit: 1, windowMs: 1000 }],
        idempotencyKey: "idem-1",
        handler,
      });

      expect(result).toEqual({ awake: true, cold: expect.any(Boolean) });
      expect(requireAuth).toHaveBeenCalled();
      expect(handler).not.toHaveBeenCalled();
      expect(assertRequestFields).not.toHaveBeenCalled();
      expect(enforceRateLimit).not.toHaveBeenCalled();
      expect(claimIdempotency).not.toHaveBeenCalled();
      expect(recordCallableOutcome).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith("wake-up", {
        operation: "test-op",
        cold: expect.any(Boolean),
      });
    });

    it("refuses a wake-up from a caller who is not signed in", async () => {
      vi.mocked(requireAuth).mockImplementationOnce(() => {
        throw new HttpsError("unauthenticated", "Sign in required.");
      });
      const handler = vi.fn(async () => "handler-result");

      await expect(
        protectedCallable({
          request: makeRequest({ wakeUp: true }),
          operation: "test-op",
          allowedFields: [],
          handler,
        })
      ).rejects.toMatchObject({ code: "unauthenticated" });
      expect(handler).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();
    });

    it("treats a request that carries wakeUp with other fields as a normal request", async () => {
      const handler = vi.fn(async () => "handler-result");

      const result = await protectedCallable({
        request: makeRequest({ wakeUp: true, code: "DH-ABCD-1234" }),
        operation: "test-op",
        allowedFields: ["code", "wakeUp"],
        handler,
      });

      expect(result).toBe("handler-result");
      expect(handler).toHaveBeenCalledOnce();
      expect(assertRequestFields).toHaveBeenCalled();
    });
  });

  it("wraps the whole operation in withSafeErrors", async () => {
    await protectedCallable({
      request: makeRequest(),
      operation: "test-op",
      allowedFields: [],
      handler: async () => "ok",
    });

    expect(withSafeErrors).toHaveBeenCalledWith("test-op", expect.any(Function));
  });
});
