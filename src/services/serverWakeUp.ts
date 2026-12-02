// src/services/serverWakeUp.ts
//
// Sends a harmless wake-up request to the server jobs a screen is about to use,
// so a job that has gone quiet is already running when the real call arrives.
// A job is woken at most once per window, and any real call to it also counts.

import { auth } from "../firebase";
import { isServerCallRecent, serverCall } from "./serverCalls";

type WakeUp = ReturnType<typeof serverCall<{ wakeUp: true }, { awake: true; cold: boolean }>>;

const wakeUps = new Map<string, WakeUp>();

function getWakeUp(name: string): WakeUp {
  let wakeUp = wakeUps.get(name);
  if (!wakeUp) {
    wakeUp = serverCall<{ wakeUp: true }, { awake: true; cold: boolean }>(name);
    wakeUps.set(name, wakeUp);
  }
  return wakeUp;
}

/** Wakes each named job unless it was called within the window. Never throws and never shows an error. */
export function wakeServer(names: readonly string[]): void {
  if (!auth.currentUser) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;
  for (const name of names) {
    if (isServerCallRecent(name)) continue;
    getWakeUp(name)({ wakeUp: true }).catch(() => undefined);
  }
}
