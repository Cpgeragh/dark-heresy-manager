// tests/integration/AdminTab.test.tsx
//
// Focused on Force Assign wiring and the on-demand claim-history lifecycle.

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";

const { mockGetFirstName, mockUseClaimLogs } = vi.hoisted(() => ({
  mockGetFirstName: vi.fn(),
  mockUseClaimLogs: vi.fn<(...args: unknown[]) => unknown>(() => ({
    logs: [],
    loading: false,
    error: null,
  })),
}));

vi.mock("../../src/hooks/useClaimLogs", () => ({
  useClaimLogs: (...args: unknown[]) => mockUseClaimLogs(...args),
}));

vi.mock("../../src/services/profileService", () => ({
  getFirstName: mockGetFirstName,
}));

import { AdminTab } from "../../src/pages/CharacterSheet/AdminTab";
import { uiRoundedDividedEntry } from "../../src/ui/styles/editableStyles";
import { ToastProvider } from "../../src/components/Toast";
import type { Character } from "../../src/types/Character";

const character = { id: "char-1", userId: "owner-1", isEditableByPlayer: true } as Character;
const unclaimedCharacter = {
  id: "char-1",
  userId: null,
  isEditableByPlayer: false,
} as Character;

function renderAdminTab(overrides: Partial<React.ComponentProps<typeof AdminTab>> = {}) {
  const onDMForceRelease = vi.fn();
  const onDMForceAssign = vi.fn();
  const onDMToggleEdit = vi.fn();
  render(
    <ToastProvider>
      <AdminTab
        campaignId="campaign-1"
        character={character}
        ownerName="Alice"
        onDMForceRelease={onDMForceRelease}
        onDMForceAssign={onDMForceAssign}
        onDMToggleEdit={onDMToggleEdit}
        memberIds={["uid-1", "uid-2"]}
        {...overrides}
      />
    </ToastProvider>
  );
  return { onDMForceRelease, onDMForceAssign, onDMToggleEdit };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AdminTab Force Assign", () => {
  it("disables the Force Assign button when the campaign has no members", () => {
    renderAdminTab({ character: unclaimedCharacter, memberIds: [] });
    expect(screen.getByRole("button", { name: "Force Assign To…" })).toBeDisabled();
  });

  it("disables the Force Assign button when the character is already claimed", () => {
    renderAdminTab({ memberIds: ["owner-1", "uid-2"] });
    expect(screen.getByRole("button", { name: "Force Assign To…" })).toBeDisabled();
  });

  it("enables the Force Assign button for an unclaimed character when the campaign has members", () => {
    renderAdminTab({ character: unclaimedCharacter });
    expect(screen.getByRole("button", { name: "Force Assign To…" })).toBeEnabled();
  });

  it("opens the player picker when Force Assign To… is clicked", async () => {
    const user = userEvent.setup();
    mockGetFirstName.mockResolvedValue("Bob");
    renderAdminTab({ character: unclaimedCharacter });

    await user.click(screen.getByRole("button", { name: "Force Assign To…" }));

    expect(screen.getByText("Assign to")).toBeInTheDocument();
  });

  it("calls onDMForceAssign with the selected uid and closes the picker", async () => {
    const user = userEvent.setup();
    mockGetFirstName.mockResolvedValue("Bob");
    const { onDMForceAssign } = renderAdminTab({ character: unclaimedCharacter });

    await user.click(screen.getByRole("button", { name: "Force Assign To…" }));
    await waitFor(() => expect(screen.getAllByText("Bob")).toHaveLength(2));
    await user.click(screen.getAllByText("Bob")[0]);

    expect(onDMForceAssign).toHaveBeenCalledWith("uid-1");
    expect(screen.queryByText("Assign to")).not.toBeInTheDocument();
  });

  it("closes the picker without calling onDMForceAssign when dismissed", async () => {
    const user = userEvent.setup();
    mockGetFirstName.mockResolvedValue("Bob");
    const { onDMForceAssign } = renderAdminTab({ character: unclaimedCharacter });

    await user.click(screen.getByRole("button", { name: "Force Assign To…" }));
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onDMForceAssign).not.toHaveBeenCalled();
    expect(screen.queryByText("Assign to")).not.toBeInTheDocument();
  });

  it("shows Assigning… and disables the button while isDmForceAssigning is true", () => {
    renderAdminTab({ character: unclaimedCharacter, isDmForceAssigning: true });
    const button = screen.getByRole("button", { name: "Assigning" });
    expect(button).toBeDisabled();
  });
});

describe("AdminTab claim-history listener", () => {
  it("keeps claim history disabled until the DM opens History", async () => {
    const user = userEvent.setup();
    renderAdminTab();

    expect(mockUseClaimLogs).toHaveBeenLastCalledWith("campaign-1", "char-1", false);

    expect(screen.getByRole("button", { name: "Open History" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
    await user.click(screen.getByRole("button", { name: "Open History" }));

    expect(mockUseClaimLogs).toHaveBeenLastCalledWith("campaign-1", "char-1", true);
    expect(screen.getByRole("button", { name: "Close History" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
  });
});

describe("AdminTab claim-history loading cover", () => {
  it("covers only the Claim History card while the entries load", async () => {
    const user = userEvent.setup();
    const idle = { logs: [], loading: false, error: null };
    mockUseClaimLogs.mockImplementation((...args: unknown[]) =>
      args[2] ? { ...idle, loading: true } : idle
    );
    renderAdminTab();

    await user.click(screen.getByRole("button", { name: "Open History" }));

    const cover = await screen.findByRole("status", { name: "Loading" });
    const card = cover.closest("section")!;
    expect(card).toHaveTextContent("Claim History");
    expect(card).not.toHaveTextContent("Ownership");
    expect(card).toHaveClass("relative");
    expect(cover).toHaveClass("absolute", "inset-0", "rounded-lg");
    expect(screen.getByText("Force Release Ownership").closest("[inert]")).toBeNull();

    mockUseClaimLogs.mockImplementation(() => idle);
  });
});

describe("AdminTab claim-history entries", () => {
  it("separates the entries with lines instead of boxing each one", async () => {
    const user = userEvent.setup();
    const idle = { logs: [], loading: false, error: null };
    const logs = [
      { id: "one", action: "claim", actorUid: "uid-1" },
      { id: "two", action: "release", actorUid: "uid-2" },
    ];
    mockUseClaimLogs.mockImplementation((...args: unknown[]) =>
      args[2] ? ({ ...idle, logs } as never) : idle
    );
    renderAdminTab();

    await user.click(screen.getByRole("button", { name: "Open History" }));

    const entries = screen.getAllByRole("listitem");
    expect(entries).toHaveLength(2);
    for (const entry of entries) {
      expect(entry).toHaveClass(...uiRoundedDividedEntry.split(" "));
      expect(entry).not.toHaveClass("border", "rounded-lg");
    }
    expect(screen.getByRole("list")).toHaveClass("gap-1.5", "lg:gap-2");

    mockUseClaimLogs.mockImplementation(() => idle);
  });

  it("shows when each entry happened on a 24-hour clock", async () => {
    const user = userEvent.setup();
    const idle = { logs: [], loading: false, error: null };
    const logs = [
      {
        id: "one",
        action: "claim",
        actorUid: "uid-1",
        timestamp: { toDate: () => new Date(2026, 11, 8, 20, 20) },
      },
    ];
    mockUseClaimLogs.mockImplementation((...args: unknown[]) =>
      args[2] ? ({ ...idle, logs } as never) : idle
    );
    renderAdminTab();

    await user.click(screen.getByRole("button", { name: "Open History" }));

    const entry = screen.getByRole("listitem");
    expect(entry).toHaveTextContent("20:20");
    expect(entry.textContent).not.toMatch(/\b[ap]m\b/i);

    mockUseClaimLogs.mockImplementation(() => idle);
  });
});
