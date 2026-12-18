import { win } from "./globals";
import { addEventListener, removeEventListener } from "./listeners";
import { clearTimeout, setTimeout } from "./timers";

const INTERACTION_END_EVENTS = ["pointerup", "pointercancel", "keyup"];

/**
 * Upper bound on the wait, for work that no interaction started, a key that is held down, or a pointer that is
 * released outside the window.
 */
export const AFTER_INTERACTION_MAX_WAIT_MILLIS = 1000;

/**
 * Runs `fn` once the interaction in progress has ended and the browser has painted its response, so a long task in
 * `fn` delays neither the page's handlers nor the paint that INP measures.
 */
export function afterInteraction(fn: () => void): void {
  if (!win) {
    fn();
    return;
  }
  const w = win;
  let ended = false;

  const end = () => {
    if (ended) {
      return;
    }
    ended = true;
    for (let i = 0; i < INTERACTION_END_EVENTS.length; i++) {
      removeEventListener(w, INTERACTION_END_EVENTS[i]!, end, true);
    }
    clearTimeout(maxWait);
    // A task, because `click` is dispatched after `pointerup` in the same task. Scheduling the frame from the timer
    // also keeps it in the root zone for Zone.js users, so it triggers no change detection.
    setTimeout(() => afterNextPaint(w, fn), 0);
  };

  for (let i = 0; i < INTERACTION_END_EVENTS.length; i++) {
    addEventListener(w, INTERACTION_END_EVENTS[i]!, end, true);
  }
  const maxWait = setTimeout(end, AFTER_INTERACTION_MAX_WAIT_MILLIS);
}

function afterNextPaint(w: NonNullable<typeof win>, fn: () => void): void {
  if (typeof w.requestAnimationFrame !== "function") {
    fn();
    return;
  }
  // Frame callbacks run right before the paint, so the task they queue runs after it.
  w.requestAnimationFrame(() => setTimeout(fn, 0));
}
