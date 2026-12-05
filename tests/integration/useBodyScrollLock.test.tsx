import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useBodyScrollLock } from "../../src/hooks/useBodyScrollLock";
import { ModalShell } from "../../src/ui/modals/ModalShell";

function Lock({ enabled = true }: { enabled?: boolean }) {
  useBodyScrollLock(enabled);
  return null;
}

describe("useBodyScrollLock", () => {
  it("does nothing when it is switched off", () => {
    const view = render(<Lock enabled={false} />);

    expect(document.body.style.overflow).toBe("");
    view.unmount();
  });

  it("stops the page scrolling until the last holder has gone", () => {
    document.body.style.overflow = "auto";
    const first = render(<Lock />);
    const second = render(<Lock />);

    first.unmount();
    expect(document.body.style.overflow).toBe("hidden");
    second.unmount();
    expect(document.body.style.overflow).toBe("auto");
    document.body.style.overflow = "";
  });

  it("is what stops the page scrolling behind a pop-up", () => {
    const view = render(
      <ModalShell ariaLabel="Window" onClose={vi.fn()}>
        Content
      </ModalShell>
    );

    expect(document.body.style.overflow).toBe("hidden");
    view.unmount();
    expect(document.body.style.overflow).toBe("");
  });
});
