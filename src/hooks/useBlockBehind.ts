// src/hooks/useBlockBehind.ts
// Stops the keyboard and taps reaching whatever a loading cover or the open side menu hides.

import { useLayoutEffect, type RefObject } from "react";

/**
 * `beside` blocks what sits next to the cover in the area it covers. `page` blocks the whole app
 * apart from the top bar, and `screen` blocks the top bar too.
 */
export type BlockReach = "beside" | "page" | "screen";

const holds = new WeakMap<Element, number>();

/** Makes an element inert, counting covers so the last one to leave is the one that releases it. */
function hold(element: Element): boolean {
  const count = holds.get(element) ?? 0;
  // Something else made this element inert, so it is not a cover's to release.
  if (count === 0 && element.hasAttribute("inert")) return false;
  holds.set(element, count + 1);
  element.setAttribute("inert", "");
  return true;
}

function release(element: Element) {
  const count = (holds.get(element) ?? 1) - 1;
  if (count > 0) {
    holds.set(element, count);
    return;
  }
  holds.delete(element);
  element.removeAttribute("inert");
}

function staysUsable(element: Element, reach: BlockReach): boolean {
  // Toasts stay in use, covers must still be able to block, and the side menu's dimming must still
  // be able to close it.
  if (element.matches("[data-toast-layer], [data-loading-cover], [data-drawer-backdrop]")) {
    return true;
  }
  if (reach !== "page") return false;
  return (
    element.matches("[data-app-header]") || element.querySelector("[data-app-header]") !== null
  );
}

export function useBlockBehind(
  coverRef: RefObject<HTMLElement | null>,
  enabled: boolean,
  reach: BlockReach
) {
  useLayoutEffect(() => {
    const cover = coverRef.current;
    if (!enabled || !cover) return;

    const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const held: Element[] = [];
    let tookFocus = false;

    const block = (element: Element) => {
      if (staysUsable(element, reach) || !hold(element)) return;
      held.push(element);
      if (focused && element.contains(focused)) {
        focused.blur();
        tookFocus = true;
      }
    };

    // The cover's own level, then every level above it up to the app root. Pop-ups and toasts are
    // drawn straight into the document body, so the walk stops before reaching them.
    const levels: { parent: Element; path: Element }[] = [];
    let path: Element = cover;
    while (path.parentElement && path.parentElement !== document.body) {
      levels.push({ parent: path.parentElement, path });
      if (reach === "beside") break;
      path = path.parentElement;
    }

    const observers = levels.map(({ parent, path: onPath }) => {
      Array.from(parent.children)
        .filter((child) => child !== onPath)
        .forEach(block);
      const observer = new MutationObserver((records) => {
        records.forEach((record) => {
          record.addedNodes.forEach((node) => {
            if (node instanceof Element && node !== onPath && node.parentElement === parent) {
              block(node);
            }
          });
        });
      });
      observer.observe(parent, { childList: true });
      return observer;
    });

    return () => {
      observers.forEach((observer) => observer.disconnect());
      held.forEach(release);
      const nothingFocused = !document.activeElement || document.activeElement === document.body;
      if (tookFocus && focused?.isConnected && nothingFocused) {
        focused.focus({ preventScroll: true });
      }
    };
  }, [coverRef, enabled, reach]);
}
