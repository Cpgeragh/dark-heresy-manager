// tests/integration/Onboarding.test.tsx
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import type { User } from "firebase/auth";
import "@testing-library/jest-dom";

vi.mock("../../src/context/useServerWake", () => ({ useWakeServer: () => undefined }));

const createAccountMock = vi.fn();
const getRecoveryCodeMock = vi.fn();
vi.mock("../../src/services/identityService", () => ({
  createAccount: (...args: unknown[]) => createAccountMock(...args),
  getRecoveryCode: (...args: unknown[]) => getRecoveryCodeMock(...args),
}));

vi.mock("../../src/services/userAccountService", () => ({
  completeOnboarding: vi.fn(),
  discardOnboardingSetup: vi.fn(),
}));

const saveFirstNameMock = vi.fn();
vi.mock("../../src/services/profileService", () => ({
  saveFirstName: (...args: unknown[]) => saveFirstNameMock(...args),
}));

vi.mock("../../src/components/Toast", () => ({
  useToast: () => ({ error: vi.fn(), success: vi.fn(), warning: vi.fn() }),
}));

vi.mock("../../src/hooks/useIdentityRecoveryFlow", () => ({
  useIdentityRecoveryFlow: () => ({
    phase: "idle",
    linkRequestPending: false,
    failCompletion: vi.fn(),
    reset: vi.fn(),
  }),
}));

vi.mock("../../src/components/IdentityRecoveryForm", () => ({
  IdentityRecoveryForm: () => null,
}));

import Onboarding from "../../src/pages/Onboarding";
import { uiMainPadding } from "../../src/ui/styles/editableStyles";

function renderOnboarding() {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Onboarding
        user={{ uid: "user-1" } as User}
        onComplete={() => {}}
        effectiveUserId="user-1"
        firstName={null}
      />
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  createAccountMock.mockResolvedValue({ code: "DH-ABCD-1234" });
  saveFirstNameMock.mockResolvedValue(undefined);
  getRecoveryCodeMock.mockResolvedValue(null);
});

describe("Onboarding page frame", () => {
  it("uses the same main padding as the other pages", () => {
    renderOnboarding();

    expect(screen.getByRole("main")).toHaveClass(...uiMainPadding.split(" "));
  });
});

describe("Onboarding recovery code", () => {
  it("shows the new account's code under a red Recovery Code title, with no box round it", async () => {
    const user = userEvent.setup();
    renderOnboarding();

    await user.type(screen.getByPlaceholderText("e.g. David"), "David");
    await user.type(screen.getByPlaceholderText("e.g. My phone"), "My phone");
    await user.click(screen.getByRole("button", { name: "Create New Account" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Save Your Recovery Code" })
    ).toBeInTheDocument();
    const code = screen.getByText("DH-ABCD-1234");
    expect(code.tagName).toBe("CODE");
    expect(screen.getByRole("heading", { level: 3, name: "Recovery Code" })).toBeInTheDocument();
    expect(code.parentElement?.className).not.toContain("border");
    expect(createAccountMock).toHaveBeenCalledWith("My phone");
  });
});
