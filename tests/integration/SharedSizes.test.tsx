import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

vi.mock("../../src/context/useRouteReady", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/context/useRouteReady")>()),
  useRouteLoadTimedOut: () => false,
}));

const removeToastMock = vi.fn();
vi.mock("../../src/components/Toast/ToastContext", async () => {
  const actual = await vi.importActual<typeof import("../../src/components/Toast/ToastContext")>(
    "../../src/components/Toast/ToastContext"
  );
  return { ...actual, useToast: () => ({ removeToast: removeToastMock }) };
});

import { ChatAvatar } from "../../src/components/chat/ChatAvatar";
import { ErrorBoundary } from "../../src/components/ErrorBoundary";
import { SplashScreen } from "../../src/components/SplashScreen";
import { Stepper } from "../../src/components/Stepper";
import type { Toast } from "../../src/components/Toast/ToastContext";
import { ToastItem } from "../../src/components/Toast/ToastItem";
import { SectionPending } from "../../src/pages/CampaignOverview/SectionPending";
import { CloseButton } from "../../src/ui/buttons/CloseButton";
import { TitleHeaderActionButton } from "../../src/ui/buttons/TitleHeaderActionButton";
import { NestedStatChip, StatChip } from "../../src/ui/chips/StatChip";
import { ModalShell } from "../../src/ui/modals/ModalShell";
import { QuantityControl } from "../../src/ui/QuantityControl";
import {
  uiAvatarSize,
  uiCounterSize,
  uiPlaceholderMinHeight,
  uiScreenHeight,
  uiSquareButtonSize,
  uiValueBoxMinWidth,
} from "../../src/ui/styles/sizeStyles";
import { uiWidthPopupEdge } from "../../src/ui/styles/widthStyles";

const has = (value: string) => value.split(" ");

/** No width or height of the element changes with the screen size. */
function expectSameAtEveryWidth(element: Element | null) {
  expect(element).not.toBeNull();
  const changing = [...(element as Element).classList].filter((name) =>
    /^(?:sm|md|lg|xl):(?:min-|max-)?[wh]-/.test(name)
  );
  expect(changing).toEqual([]);
}

function toast(over: Partial<Toast> = {}): Toast {
  return { id: "t1", message: "Saved.", type: "success", copyText: "Saved.", ...over };
}

function AlwaysThrows(): never {
  throw new Error("boom");
}

describe("shared sizes on the screens that use them", () => {
  it("draws every counter at its size from the one scale, the same at every width", () => {
    for (const size of ["xs", "sm", "md"] as const) {
      const { unmount } = render(
        <QuantityControl quantity={2} editable onUpdate={vi.fn()} size={size} />
      );
      const minus = screen.getByRole("button", { name: "Decrease quantity" });
      const plus = screen.getByRole("button", { name: "Increase quantity" });
      const display = screen.getByRole("button", { name: /Edit quantity/ });

      expect(minus).toHaveClass(...has(uiCounterSize[size].button));
      expect(plus).toHaveClass(...has(uiCounterSize[size].button));
      expect(display).toHaveClass(uiCounterSize[size].display);
      expectSameAtEveryWidth(minus);
      expectSameAtEveryWidth(display);
      unmount();
    }
  });

  it("draws the Stepper tile, buttons and number at the 36 pixel size at every width", () => {
    const { container } = render(<Stepper value={4} editable onChange={vi.fn()} />);
    const { height, button, value } = uiCounterSize.stepper;

    expect(container.firstElementChild).toHaveClass(height);
    expect(screen.getByRole("button", { name: "Increase" })).toHaveClass(button);
    expect(screen.getByRole("button", { name: "Decrease" })).toHaveClass(button);
    expect(screen.getByRole("button", { name: /Edit value/ })).toHaveClass(value);
    expectSameAtEveryWidth(container.firstElementChild);
    expectSameAtEveryWidth(screen.getByRole("button", { name: "Increase" }));
  });

  it("draws the toast copy and dismiss buttons as the 32 pixel square", () => {
    render(<ToastItem toast={toast()} />);

    for (const name of ["Copy message to clipboard", "Dismiss notification"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveClass(...has(uiSquareButtonSize));
      expectSameAtEveryWidth(button);
    }
  });

  it("draws the close button and the title bar action as the 32 pixel square", () => {
    render(
      <>
        <CloseButton />
        <TitleHeaderActionButton aria-label="Edit title" onClick={vi.fn()}>
          X
        </TitleHeaderActionButton>
      </>
    );

    expect(screen.getByRole("button", { name: "Close" })).toHaveClass(...has(uiSquareButtonSize));
    expect(screen.getByRole("button", { name: "Edit title" })).toHaveClass(
      ...has(uiSquareButtonSize)
    );
  });

  it("gives both stat chip layouts the shared least value box width", () => {
    const { container: normal } = render(<StatChip label="Total" value={3} />);
    const { container: nested } = render(<NestedStatChip label="Total" value={3} />);

    expect(normal.firstElementChild).toHaveClass(...has(uiValueBoxMinWidth));
    expect(nested.firstElementChild).toHaveClass(...has(uiValueBoxMinWidth));
  });

  it("draws a chat avatar at the shared avatar size", () => {
    const { container } = render(<ChatAvatar name="Brother Kael" picture={{ status: "none" }} />);

    expect(container.firstElementChild).toHaveClass(...has(uiAvatarSize));
  });

  it("draws the error circle at the shared avatar size", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { container } = render(
      <ErrorBoundary>
        <AlwaysThrows />
      </ErrorBoundary>
    );

    expect(container.querySelector(".rounded-full")).toHaveClass(...has(uiAvatarSize));
  });

  it("keeps the room of a loading section at the shared placeholder height", () => {
    const { container } = render(<SectionPending />);

    expect(container.firstElementChild).toHaveClass(uiPlaceholderMinHeight);
  });

  it("makes the loading screen as tall as the visible screen", () => {
    const { container } = render(<SplashScreen label="Loading…" />);

    expect(container.firstElementChild).toHaveClass(uiScreenHeight);
  });

  it("gives a pop-up the shared width on a narrow screen", () => {
    render(
      <ModalShell ariaLabel="Sized pop-up" onClose={vi.fn()}>
        Content
      </ModalShell>
    );

    expect(screen.getByRole("dialog", { name: "Sized pop-up" })).toHaveClass(uiWidthPopupEdge);
  });
});
