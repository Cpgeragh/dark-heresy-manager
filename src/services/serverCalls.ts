// src/services/serverCalls.ts
//
// The one place the app turns a server job name into a callable. It records when
// each job was last called, so a real call counts as a wake-up for that job and
// the app does not send another one straight after it.

import { httpsCallable, type HttpsCallableResult } from "firebase/functions";
import { functions } from "../firebase";

/** How long after a call to a job the app treats it as still running. */
export const WAKE_WINDOW_MS = 5 * 60 * 1000;

const lastCallAt = new Map<string, number>();

/** True when the app called this job within the wake-up window. */
export function isServerCallRecent(name: string, now = Date.now()): boolean {
  const last = lastCallAt.get(name);
  return last !== undefined && now - last < WAKE_WINDOW_MS;
}

export function serverCall<Request = unknown, Response = unknown>(name: string) {
  const callable = httpsCallable<Request, Response>(functions, name);
  return (data?: Request | null): Promise<HttpsCallableResult<Response>> => {
    lastCallAt.set(name, Date.now());
    return callable(data);
  };
}
