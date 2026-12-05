import { fireEvent } from "@testing-library/react";

/** A finger put down on `target`, `y` pixels down the screen, and moved well to the left. */
export function swipeLeft(target: Element, y: number) {
  fireEvent.touchStart(target, { touches: [{ clientX: 200, clientY: y }] });
  fireEvent.touchMove(target, { touches: [{ clientX: 50, clientY: y }] });
  fireEvent.touchEnd(target, { changedTouches: [{ clientX: 50, clientY: y }] });
}
