import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom";
import { AppHeaderShell } from "../../src/components/AppHeaderShell";
import { ToastContainer } from "../../src/components/Toast/ToastContainer";
import {
  ToastContext,
  ToastStateContext,
  type ToastContextValue,
} from "../../src/components/Toast/ToastContext";
import { PENDING_OVERLAY_DELAY_MS } from "../../src/constants/ui";
import { RouteReadyContext } from "../../src/context/useRouteReady";
import { ManageModal } from "../../src/ui/modals/ManageModal";
import { PendingOverlay, type PendingCover } from "../../src/ui/PendingOverlay";
import { colourDimming } from "../../src/ui/styles/colourTokens";
import { uiStackPage } from "../../src/ui/styles/editableStyles";
import {
  uiBackdropBlur,
  uiDimFadeIn,
  uiLayerBackdrop,
  uiLayerForeground,
  uiLayerLocal,
} from "../../src/ui/styles/layerStyles";
import { uiCorner } from "../../src/ui/styles/shapeStyles";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.style.overflow = "";
});

function waitOutTheDelay() {
  act(() => {
    vi.advanceTimersByTime(PENDING_OVERLAY_DELAY_MS);
  });
}

function App({
  cover,
  active,
  second = false,
  extra = false,
}: {
  cover: PendingCover;
  active: boolean;
  second?: boolean;
  extra?: boolean;
}) {
  return (
    <div>
      <AppHeaderShell left={<button type="button">Home</button>} />
      <main>
        <button type="button">Toolbar menu</button>
        <section aria-label="Area">
          <button type="button">Inside the area</button>
          {extra && <button type="button">Added later</button>}
          <PendingOverlay active={active} cover={cover} />
          {second && <PendingOverlay active cover={cover} />}
        </section>
      </main>
      <p data-testid="footer">Footer</p>
    </div>
  );
}

const isBlocked = (text: string) => screen.getByText(text).closest("[inert]") !== null;

describe("PendingOverlay", () => {
  it("shows nothing when it is not active", () => {
    render(<PendingOverlay active={false} />);

    act(() => {
      vi.advanceTimersByTime(PENDING_OVERLAY_DELAY_MS * 5);
    });

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("stays hidden for a fast wait", () => {
    const view = render(<PendingOverlay active />);

    act(() => {
      vi.advanceTimersByTime(PENDING_OVERLAY_DELAY_MS - 1);
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    view.rerender(<PendingOverlay active={false} />);
    act(() => {
      vi.advanceTimersByTime(PENDING_OVERLAY_DELAY_MS * 5);
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("appears with the dots once the delay has passed", () => {
    render(<PendingOverlay active />);

    waitOutTheDelay();

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("disappears as soon as the wait ends and starts its delay again for the next wait", () => {
    const view = render(<PendingOverlay active />);
    waitOutTheDelay();
    expect(screen.getByRole("status")).toBeInTheDocument();

    view.rerender(<PendingOverlay active={false} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    view.rerender(<PendingOverlay active />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    waitOutTheDelay();
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it.each(["card", "flat", "page", "screen"] as const)(
    "lays the shared dimming and blur, fades in and centres the dots on a %s cover",
    (cover) => {
      render(<PendingOverlay active cover={cover} />);
      waitOutTheDelay();

      expect(screen.getByRole("status")).toHaveClass(
        colourDimming,
        uiBackdropBlur.page,
        uiDimFadeIn,
        "flex",
        "items-center",
        "justify-center"
      );
    }
  );

  it.each(["card", "flat", "page", "screen"] as const)(
    "cannot be pushed down by a parent's stack gap on a %s cover",
    (cover) => {
      render(
        <div className={uiStackPage}>
          <p>Above</p>
          <PendingOverlay active cover={cover} />
        </div>
      );
      waitOutTheDelay();

      expect(screen.getByRole("status")).toHaveClass("!m-0");
    }
  );

  it("rounds a cover over a card and leaves every other cover square", () => {
    const view = render(<PendingOverlay active />);
    waitOutTheDelay();
    expect(screen.getByRole("status")).toHaveClass("absolute", "inset-0", uiLayerLocal, uiCorner);

    view.rerender(<PendingOverlay active cover="flat" />);
    expect(screen.getByRole("status")).toHaveClass("absolute", "inset-0", uiLayerLocal);
    expect(screen.getByRole("status")).not.toHaveClass(uiCorner);

    view.rerender(<PendingOverlay active cover="page" />);
    expect(screen.getByRole("status")).toHaveClass(
      "fixed",
      "inset-x-0",
      "bottom-0",
      uiLayerBackdrop,
      "touch-none"
    );
    expect(screen.getByRole("status")).not.toHaveClass(uiCorner);

    view.rerender(<PendingOverlay active cover="screen" />);
    expect(screen.getByRole("status")).toHaveClass(
      "fixed",
      "inset-0",
      uiLayerForeground,
      "touch-none"
    );
    expect(screen.getByRole("status")).not.toHaveClass(uiCorner);
  });

  it("starts a page cover at the bottom of the top bar", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement
    ) {
      return { bottom: this.tagName === "HEADER" ? 57 : 0 } as DOMRect;
    });
    render(<App cover="page" active />);
    waitOutTheDelay();

    expect(screen.getByRole("status")).toHaveStyle({ top: "57px" });
  });

  it("blocks nothing before the delay has passed", () => {
    render(<App cover="screen" active />);

    expect(isBlocked("Inside the area")).toBe(false);
    expect(document.body.style.overflow).toBe("");
  });

  it("blocks only what is beside a card cover and leaves the page scrolling", () => {
    const view = render(<App cover="card" active />);
    waitOutTheDelay();

    expect(isBlocked("Inside the area")).toBe(true);
    expect(isBlocked("Toolbar menu")).toBe(false);
    expect(isBlocked("Home")).toBe(false);
    expect(document.body.style.overflow).toBe("");

    view.rerender(<App cover="card" active={false} />);
    expect(isBlocked("Inside the area")).toBe(false);
  });

  it("blocks everything below the top bar and stops scrolling under a page cover", () => {
    const view = render(<App cover="page" active />);
    waitOutTheDelay();

    expect(isBlocked("Inside the area")).toBe(true);
    expect(isBlocked("Toolbar menu")).toBe(true);
    expect(isBlocked("Footer")).toBe(true);
    expect(isBlocked("Home")).toBe(false);
    expect(document.body.style.overflow).toBe("hidden");

    view.rerender(<App cover="page" active={false} />);
    expect(document.querySelectorAll("[inert]")).toHaveLength(0);
    expect(document.body.style.overflow).toBe("");
  });

  it("blocks the top bar as well under a screen cover", () => {
    const view = render(<App cover="screen" active />);
    waitOutTheDelay();

    expect(isBlocked("Home")).toBe(true);
    expect(isBlocked("Toolbar menu")).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");

    view.unmount();
    expect(document.body.style.overflow).toBe("");
  });

  it("takes the keyboard off a blocked control and gives it back afterwards", () => {
    const view = render(<App cover="card" active={false} />);
    const button = screen.getByRole("button", { name: "Inside the area" });
    button.focus();

    view.rerender(<App cover="card" active />);
    waitOutTheDelay();
    expect(button).not.toHaveFocus();

    view.rerender(<App cover="card" active={false} />);
    expect(button).toHaveFocus();
  });

  it("blocks something that appears while the cover is up", async () => {
    const view = render(<App cover="card" active />);
    waitOutTheDelay();

    await act(async () => {
      view.rerender(<App cover="card" active extra />);
    });

    expect(isBlocked("Added later")).toBe(true);
  });

  it("keeps the area blocked until the last of two covers has gone", () => {
    const view = render(<App cover="page" active second />);
    waitOutTheDelay();

    view.rerender(<App cover="page" active={false} second />);
    expect(isBlocked("Toolbar menu")).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");

    view.rerender(<App cover="page" active={false} />);
    expect(isBlocked("Toolbar menu")).toBe(false);
    expect(document.body.style.overflow).toBe("");
  });

  it("leaves a toast message drawn inside a busy pop-up usable", async () => {
    const toast = { id: "t1", type: "success" as const, message: "Saved" };
    await act(async () => {
      render(
        <ToastContext.Provider value={{ removeToast: vi.fn() } as unknown as ToastContextValue}>
          <ToastStateContext.Provider value={[toast]}>
            <ManageModal title="Manage Thing" ariaLabel="Manage Thing" onClose={vi.fn()} pending>
              <button type="button">Run first</button>
            </ManageModal>
            <ToastContainer />
          </ToastStateContext.Provider>
        </ToastContext.Provider>
      );
    });
    waitOutTheDelay();

    const dialog = screen.getByRole("dialog", { name: "Manage Thing" });
    expect(dialog).toContainElement(screen.getByText("Saved"));
    expect(isBlocked("Run first")).toBe(true);
    expect(isBlocked("Saved")).toBe(false);
  });

  it("blocks nothing from a page that is being built out of sight", () => {
    render(
      <RouteReadyContext.Provider
        value={{ active: false, timedOut: false, hold: () => () => undefined }}
      >
        <App cover="page" active />
      </RouteReadyContext.Provider>
    );
    waitOutTheDelay();

    expect(document.querySelectorAll("[inert]")).toHaveLength(0);
    expect(document.body.style.overflow).toBe("");
  });
});
