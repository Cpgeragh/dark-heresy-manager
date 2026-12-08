// tests/unit/chatsContext.test.tsx
//
// Tests for ChatsProvider, which runs one Firestore listener on the signed-in
// account's own chats and counts the chats with unread messages.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import React from "react";
import { ChatsProvider } from "../../src/context/ChatsContext";
import { useChatsContext } from "../../src/context/useChatsContext";

const { mockLimit, mockOrderBy, mockOnSnapshot, mockQuery, mockUnsubscribe } = vi.hoisted(() => ({
  mockLimit: vi.fn((value: number) => ({ type: "limit", value })),
  mockOrderBy: vi.fn((field: string, direction: string) => ({ type: "orderBy", field, direction })),
  mockOnSnapshot: vi.fn(),
  mockQuery: vi.fn((..._args: unknown[]) => "query-ref"),
  mockUnsubscribe: vi.fn(),
}));

vi.mock("../../src/firebase/converters", () => ({
  chatsCollectionRef: vi.fn((accountId: string) => `chats-ref:${accountId}`),
}));

vi.mock("firebase/firestore", () => ({
  limit: (value: number) => mockLimit(value),
  orderBy: (field: string, direction: string) => mockOrderBy(field, direction),
  onSnapshot: (...args: unknown[]) => mockOnSnapshot(...args),
  query: (...args: unknown[]) => mockQuery(...args),
}));

type SnapshotCallback = (snap: { docs: { data: () => object }[] }) => void;
type ErrorCallback = (err: Error) => void;

let onNext: SnapshotCallback | null = null;
let onError: ErrorCallback | null = null;

function makeChat(id: string, unreadCount: number, closed = false, otherAccountId = id) {
  return { data: () => ({ id, unreadCount, closed, otherAccountId }) };
}

const at = (millis: number) => ({ toMillis: () => millis });

function makeBinnedChat(id: string, unreadCount: number, clearedAt: number, lastTimestamp: number) {
  return {
    data: () => ({
      id,
      otherAccountId: id,
      unreadCount,
      closed: false,
      clearedAt: at(clearedAt),
      lastTimestamp: at(lastTimestamp),
    }),
  };
}

function makeWrapper(accountId: string) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <ChatsProvider accountId={accountId}>{children}</ChatsProvider>;
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  onNext = null;
  onError = null;
  mockOnSnapshot.mockImplementation(
    (_query: unknown, next: SnapshotCallback, error: ErrorCallback) => {
      onNext = next;
      onError = error;
      return mockUnsubscribe;
    }
  );
});

describe("ChatsProvider", () => {
  it("listens to the account's chats, newest first, with the chat limit", () => {
    renderHook(() => useChatsContext(), { wrapper: makeWrapper("acc-1") });

    expect(mockOrderBy).toHaveBeenCalledWith("lastTimestamp", "desc");
    expect(mockLimit).toHaveBeenCalledWith(200);
    expect(mockQuery).toHaveBeenCalledWith(
      "chats-ref:acc-1",
      { type: "orderBy", field: "lastTimestamp", direction: "desc" },
      { type: "limit", value: 200 }
    );
    expect(mockOnSnapshot).toHaveBeenCalledTimes(1);
  });

  it("counts each unread character chat, including two chats with the same player", () => {
    const { result } = renderHook(() => useChatsContext(), { wrapper: makeWrapper("acc-1") });
    expect(result.current.loading).toBe(true);
    expect(result.current.chats).toEqual([]);
    expect(result.current.unreadChatCount).toBe(0);

    act(() => {
      onNext?.({
        docs: [
          makeChat("a", 2),
          makeChat("b", 0),
          makeChat("c", 3, true),
          makeChat("d", 1, false, "a"),
        ],
      });
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.chats.map((chat) => chat.id)).toEqual(["a", "b", "c", "d"]);
    expect(result.current.unreadChatCount).toBe(3);
  });

  it("keeps binned chats out of the active list and unread chat count", () => {
    const { result } = renderHook(() => useChatsContext(), { wrapper: makeWrapper("acc-1") });

    act(() => {
      onNext?.({
        docs: [makeChat("a", 2), makeBinnedChat("b", 4, 2000, 1000), makeChat("c", 1)],
      });
    });

    expect(result.current.chats.map((chat) => chat.id)).toEqual(["a", "b", "c"]);
    expect(result.current.activeChats.map((chat) => chat.id)).toEqual(["a", "c"]);
    expect(result.current.clearedChats.map((chat) => chat.id)).toEqual(["b"]);
    expect(result.current.unreadChatCount).toBe(2);
  });

  it("treats a binned chat with a newer message as active again", () => {
    const { result } = renderHook(() => useChatsContext(), { wrapper: makeWrapper("acc-1") });

    act(() => {
      onNext?.({ docs: [makeBinnedChat("a", 1, 2000, 3000)] });
    });

    expect(result.current.activeChats.map((chat) => chat.id)).toEqual(["a"]);
    expect(result.current.clearedChats.map((chat) => chat.id)).toEqual(["a"]);
    expect(result.current.unreadChatCount).toBe(1);
  });

  it("returns an empty list and the error when the listener fails", () => {
    const { result } = renderHook(() => useChatsContext(), { wrapper: makeWrapper("acc-1") });

    act(() => {
      onError?.(new Error("denied"));
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.chats).toEqual([]);
    expect(result.current.unreadChatCount).toBe(0);
    expect(result.current.error?.message).toBe("denied");
  });

  it("does not listen without an account id", () => {
    const { result } = renderHook(() => useChatsContext(), { wrapper: makeWrapper("") });

    expect(mockOnSnapshot).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
    expect(result.current.chats).toEqual([]);
  });

  it("stops listening when it unmounts", () => {
    const { unmount } = renderHook(() => useChatsContext(), { wrapper: makeWrapper("acc-1") });

    unmount();

    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
  });
});
