// src/ui/usePendingClick.ts
// Wraps a click handler so a returned promise keeps the control busy until it settles.

import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { then?: unknown }).then === "function"
  );
}

export function usePendingAction<Args extends unknown[]>(
  onAction: ((...args: Args) => unknown) | undefined
) {
  const [pending, setPending] = useState(false);
  const mounted = useRef(true);
  const pendingRef = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const handleAction = useCallback(
    (...args: Args) => {
      if (pendingRef.current) return;
      const result: unknown = onAction?.(...args);
      if (isThenable(result)) {
        pendingRef.current = true;
        setPending(true);
        const settle = () => {
          pendingRef.current = false;
          if (mounted.current) setPending(false);
        };
        result.then(settle, settle);
      }
    },
    [onAction]
  );

  return { pending, handleAction: onAction ? handleAction : undefined };
}

export function usePendingClick<E extends Element>(
  onClick: ((event: MouseEvent<E>) => unknown) | undefined
) {
  const { pending, handleAction } = usePendingAction(onClick);
  return { pending, handleClick: handleAction };
}
