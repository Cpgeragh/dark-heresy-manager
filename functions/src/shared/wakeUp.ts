// functions/src/shared/wakeUp.ts
//
// The app sends a wake-up request when a screen opens, so the job that screen
// will call is already running when the real call arrives. Answering it needs
// no database access: it only reports whether this running copy had just started.

import { logger } from "firebase-functions";

export interface WakeUpReply {
  awake: true;
  /** True when this call was the first one this running copy served, so the call started it. */
  cold: boolean;
}

let servedBefore = false;

/** Reports whether the request being handled is the first this running copy has served. */
export function takeColdStart(): boolean {
  const cold = !servedBefore;
  servedBefore = true;
  return cold;
}

/** A wake-up is exactly `{ wakeUp: true }` and nothing else. */
export function isWakeUpRequest(data: unknown): boolean {
  if (typeof data !== "object" || data === null) return false;
  const keys = Object.keys(data);
  return (
    keys.length === 1 && keys[0] === "wakeUp" && (data as { wakeUp?: unknown }).wakeUp === true
  );
}

export function answerWakeUp(operation: string, cold: boolean): WakeUpReply {
  logger.info("wake-up", { operation, cold });
  return { awake: true, cold };
}
