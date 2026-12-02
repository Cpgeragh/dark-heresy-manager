// src/context/ServerWakeProvider.tsx

import type { ReactNode } from "react";
import { wakeServer } from "../services/serverWakeUp";
import { ServerWakeContext } from "./useServerWake";

export function ServerWakeProvider({ children }: { children: ReactNode }) {
  return <ServerWakeContext.Provider value={wakeServer}>{children}</ServerWakeContext.Provider>;
}
