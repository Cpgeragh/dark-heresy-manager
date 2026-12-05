// src/hooks/useBodyScrollLock.ts
// Stops the page scrolling while a pop-up or a screen-filling loading cover is up.

import { useEffect } from "react";

let scrollLockCount = 0;
let previousBodyOverflow = "";

export function useBodyScrollLock(enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    if (scrollLockCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    scrollLockCount += 1;

    return () => {
      scrollLockCount = Math.max(0, scrollLockCount - 1);
      if (scrollLockCount === 0) {
        document.body.style.overflow = previousBodyOverflow;
      }
    };
  }, [enabled]);
}
