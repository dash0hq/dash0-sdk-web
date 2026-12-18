import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { win } from "./globals";

describe("afterInteraction", () => {
  let afterInteraction: typeof import("./after-interaction").afterInteraction;
  let AFTER_INTERACTION_MAX_WAIT_MILLIS: number;

  beforeEach(async () => {
    vi.useFakeTimers();
    // The timer wrappers capture the timer functions when they load, so the module must load after faking them.
    vi.resetModules();
    ({ afterInteraction, AFTER_INTERACTION_MAX_WAIT_MILLIS } = await import("./after-interaction"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // Fake animation frames run on a 16 ms grid.
  function nextFrame(): void {
    vi.advanceTimersByTime(20);
  }

  it("waits until the pointer is released and the next frame was painted", () => {
    const fn = vi.fn();
    afterInteraction(fn);

    vi.advanceTimersByTime(100);
    expect(fn).not.toHaveBeenCalled();

    win!.dispatchEvent(new Event("pointerup"));
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(0);
    expect(fn).not.toHaveBeenCalled();
    nextFrame();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it.each(["keyup", "pointercancel"])("runs after %s", (type) => {
    const fn = vi.fn();
    afterInteraction(fn);

    win!.dispatchEvent(new Event(type));
    nextFrame();

    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("runs when no interaction ends within the maximum wait", () => {
    const fn = vi.fn();
    afterInteraction(fn);

    vi.advanceTimersByTime(AFTER_INTERACTION_MAX_WAIT_MILLIS);
    nextFrame();

    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("runs once, however many interactions end", () => {
    const fn = vi.fn();
    afterInteraction(fn);

    win!.dispatchEvent(new Event("pointerup"));
    win!.dispatchEvent(new Event("keyup"));
    nextFrame();
    vi.advanceTimersByTime(AFTER_INTERACTION_MAX_WAIT_MILLIS);
    win!.dispatchEvent(new Event("pointerup"));
    nextFrame();

    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("runs in the next task when the browser has no animation frames", () => {
    const requestAnimationFrame = win!.requestAnimationFrame;
    (win as any).requestAnimationFrame = undefined;
    try {
      const fn = vi.fn();
      afterInteraction(fn);

      win!.dispatchEvent(new Event("pointerup"));
      vi.advanceTimersByTime(0);

      expect(fn).toHaveBeenCalledTimes(1);
    } finally {
      win!.requestAnimationFrame = requestAnimationFrame;
    }
  });
});
