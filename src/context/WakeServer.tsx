// src/context/WakeServer.tsx

import { useWakeServer } from "./useServerWake";

/** Draws nothing. Put it inside a form, menu or window that is only drawn while open, to wake its server jobs. */
export function WakeServer({ jobs }: { jobs: readonly string[] }) {
  useWakeServer(jobs);
  return null;
}
