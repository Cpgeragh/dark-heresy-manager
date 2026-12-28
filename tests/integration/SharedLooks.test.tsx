import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

const removeToastMock = vi.fn();
vi.mock("../../src/components/Toast/ToastContext", async () => {
  const actual = await vi.importActual<typeof import("../../src/components/Toast/ToastContext")>(
    "../../src/components/Toast/ToastContext"
  );
  return { ...actual, useToast: () => ({ removeToast: removeToastMock }) };
});

import { AppHeaderShell } from "../../src/components/AppHeaderShell";
import { ChatAvatar } from "../../src/components/chat/ChatAvatar";
import { UnreadBadge } from "../../src/components/chat/UnreadBadge";
import { ErrorBoundary } from "../../src/components/ErrorBoundary";
import { Stepper } from "../../src/components/Stepper";
import type { Toast } from "../../src/components/Toast/ToastContext";
import { ToastItem } from "../../src/components/Toast/ToastItem";
import { RecoveryCodeInput } from "../../src/ui/forms/RecoveryCodeInput";
import { uiBorderLine } from "../../src/ui/styles/borderStyles";
import { uiIconButtonBorderless } from "../../src/ui/styles/buttonStyles";
import { colourFillRow, colourHeadingAccent } from "../../src/ui/styles/colourTokens";
import { uiDividerLeft } from "../../src/ui/styles/editableStyles";
import { uiBackdropBlur } from "../../src/ui/styles/layerStyles";
import { uiCorner, uiCornerRound } from "../../src/ui/styles/shapeStyles";
import { uiSlashedZero } from "../../src/ui/styles/typographyStyles";

function AlwaysThrows(): never {
  throw new Error("boom");
}

describe("shared corners, lines and blur on the screens that use them", () => {
  it("draws the error circle with the round corner and the same thin line as the avatars", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { container } = render(
      <ErrorBoundary>
        <AlwaysThrows />
      </ErrorBoundary>
    );
    const circle = container.querySelector(`.${uiCornerRound}`) as HTMLElement;

    expect(circle).toHaveClass(uiCornerRound, uiBorderLine);
    expect(circle.className.split(" ")).not.toContain("border-2");
  });

  it("draws a chat avatar and the unread badge with the round corner", () => {
    const { container: avatar } = render(
      <ChatAvatar name="Brother Kael" picture={{ status: "none" }} />
    );
    const { container: badge } = render(<UnreadBadge count={3} />);

    expect(avatar.firstElementChild).toHaveClass(uiCornerRound, uiBorderLine);
    expect(badge.firstElementChild).toHaveClass(uiCornerRound);
  });

  it("draws the Stepper as a slate tile with red buttons and inset dividers", () => {
    const { container } = render(<Stepper value={4} editable onChange={vi.fn()} />);

    expect(container.firstElementChild).toHaveClass(uiCorner, colourFillRow);
    expect(container.firstElementChild).not.toHaveClass("border-2");
    const value = screen.getByRole("button", { name: "Edit value, currently 4" });
    for (const divider of [value.previousElementSibling, value.nextElementSibling]) {
      expect(divider).toHaveClass("my-2", "self-stretch", ...uiDividerLeft.split(" "));
    }
    for (const name of ["Decrease", "Increase"]) {
      expect(screen.getByRole("button", { name })).toHaveClass(
        colourHeadingAccent,
        ...uiIconButtonBorderless.split(" ")
      );
    }
  });

  it("blurs the top bar and the toast by the same page amount", () => {
    const { container: header } = render(<AppHeaderShell />);
    render(<ToastItem toast={{ id: "t1", message: "Saved.", type: "success" } satisfies Toast} />);

    expect(header.querySelector("header")).toHaveClass(uiBackdropBlur.page);
    expect(header.querySelector("header")?.className.split(" ")).not.toContain("backdrop-blur");
    expect(screen.getByText("Saved.").closest("div[class*='backdrop-blur']")).toHaveClass(
      uiBackdropBlur.page,
      uiBorderLine
    );
  });

  it("draws the recovery code box with the slashed zero", () => {
    render(<RecoveryCodeInput value="" onValueChange={vi.fn()} />);

    expect(screen.getByRole("textbox")).toHaveClass(uiSlashedZero);
  });
});
