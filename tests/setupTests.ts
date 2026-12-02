// tests/setupTests.ts

import "@testing-library/jest-dom";

// jsdom has no ResizeObserver; stub it so components that measure their own
// size don't throw. Tests don't assert on live measured dimensions.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;

// The handful of suites that declare `@vitest-environment node` (e.g. to spawn
// a real child process and check build output) have no window/DOM at all;
// everything below is jsdom-only setup, so it's skipped for those.
if (typeof window !== "undefined") {
  // Component tests default to the desktop layout. Responsive suites override
  // this per test when they exercise the mobile-only tree.
  window.matchMedia = (query: string) =>
    ({
      matches: query === "(min-width: 1024px)",
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => true,
    }) as MediaQueryList;

  // jsdom loads no stylesheet, so the `pointer-events-none` layer that sits over a card's tap
  // button does nothing here, and a click on the card's name would never reach the button as it
  // does in a browser. Send such a click to the card's own tap button, as the browser would.
  document.addEventListener(
    "click",
    (event) => {
      const target = event.target as Element | null;
      const inert = target?.closest?.(".pointer-events-none");
      if (!target || !inert) return;
      const interactive = target.closest(".pointer-events-auto");
      if (interactive && inert.contains(interactive)) return;
      const tapButton = Array.from(inert.parentElement?.children ?? []).find(
        (child): child is HTMLButtonElement =>
          child instanceof HTMLButtonElement && child.classList.contains("peer")
      );
      if (!tapButton || tapButton.disabled) return;
      event.stopPropagation();
      event.preventDefault();
      tapButton.click();
    },
    true
  );

  // jsdom doesn't implement <dialog>'s showModal()/close(), used directly via
  // ref by InfoModal, WeaponTrainingTab's exotic-weapon modal, etc. Stub them
  // to toggle the `open` attribute/fire the close event like a real browser.
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  }
}
