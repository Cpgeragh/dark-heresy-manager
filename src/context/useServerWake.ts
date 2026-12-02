// src/context/useServerWake.ts

import { createContext, useContext, useEffect } from "react";

/** The server job that saves every character field and purchase. */
export const CHARACTER_SAVE_JOBS = ["patchCharacterField"] as const;

export type WakeServer = (names: readonly string[]) => void;

/** Does nothing until the app provides the real wake-up, so screens never depend on Firebase to render. */
export const ServerWakeContext = createContext<WakeServer>(() => undefined);

/** Wakes the named server jobs when the screen using this opens, unless they were used recently. */
export function useWakeServer(names: readonly string[]) {
  const wake = useContext(ServerWakeContext);
  const key = names.join("|");
  useEffect(() => {
    wake(key.split("|"));
  }, [key, wake]);
}
