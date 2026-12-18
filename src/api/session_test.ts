import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { doc, localStorage, win } from "../utils/globals";

type Module = typeof import("./session");

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const START = Date.UTC(2026, 11, 16, 9, 0, 0);
const STORAGE_KEY = "d0_session";

describe("session tracking", () => {
  let mod: Module;
  let added: Array<{ target: EventTarget; type: string; listener: EventListenerOrEventListenerObject; capture: any }>;

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(START);
    localStorage!.clear();
    setVisibilityState("visible");

    // Every test imports a fresh module, which registers its own listeners. Removing them afterwards keeps an
    // earlier test's module from reacting to the next test's events.
    added = [];
    for (const target of [win!, doc!] as EventTarget[]) {
      const original = target.addEventListener.bind(target);
      vi.spyOn(target, "addEventListener").mockImplementation((type, listener, capture) => {
        added.push({ target, type, listener: listener!, capture });
        original(type, listener, capture);
      });
    }

    vi.resetModules();
    mod = await import("./session");
  });

  afterEach(() => {
    for (const { target, type, listener, capture } of added) {
      target.removeEventListener(type, listener, capture);
    }
    vi.restoreAllMocks();
    vi.useRealTimers();
    setVisibilityState("visible");
  });

  function setVisibilityState(state: DocumentVisibilityState): void {
    Object.defineProperty(doc!, "visibilityState", { value: state, configurable: true });
  }

  function returnToTab(): void {
    setVisibilityState("hidden");
    doc!.dispatchEvent(new Event("visibilitychange"));
    setVisibilityState("visible");
    doc!.dispatchEvent(new Event("visibilitychange"));
  }

  function click(): void {
    win!.dispatchEvent(new Event("pointerdown"));
  }

  function stored(): { id: string; startTime: number; lastActivityTime: number } {
    const [id, startTime, lastActivityTime] = localStorage!.getItem(STORAGE_KEY)!.split("#");
    return { id: id!, startTime: Number(startTime), lastActivityTime: Number(lastActivityTime) };
  }

  function storeSession(id: string, startTime: number, lastActivityTime: number): void {
    localStorage!.setItem(STORAGE_KEY, `${id}#${startTime}#${lastActivityTime}`);
  }

  describe("on page load", () => {
    it("starts a new session when none is stored", () => {
      mod.trackSessions();

      expect(mod.sessionId).toMatch(/^[0-9a-f]+$/);
      expect(stored()).toEqual({ id: mod.sessionId, startTime: START, lastActivityTime: START });
    });

    it("resumes a stored session that was active within the last 30 minutes", () => {
      storeSession("aabbccdd11223344", START - 2 * HOUR, START - 29 * MINUTE);

      mod.trackSessions();

      expect(mod.sessionId).toBe("aabbccdd11223344");
      expect(stored()).toEqual({ id: "aabbccdd11223344", startTime: START - 2 * HOUR, lastActivityTime: START });
    });

    it("starts a new session after 30 minutes of inactivity", () => {
      storeSession("aabbccdd11223344", START - 2 * HOUR, START - 31 * MINUTE);

      mod.trackSessions();

      expect(mod.sessionId).not.toBe("aabbccdd11223344");
    });

    it("starts a new session 6 hours after the session started, however active it was", () => {
      storeSession("aabbccdd11223344", START - 6 * HOUR - 1, START - MINUTE);

      mod.trackSessions();

      expect(mod.sessionId).not.toBe("aabbccdd11223344");
    });

    it("applies a configured inactivity timeout", () => {
      storeSession("aabbccdd11223344", START - 2 * HOUR, START - 90 * MINUTE);

      mod.trackSessions(2 * HOUR);

      expect(mod.sessionId).toBe("aabbccdd11223344");
    });
  });

  describe("while the page stays open", () => {
    it("starts a new session when the user returns to the tab after 30 minutes", () => {
      const listener = vi.fn();
      mod.onSessionChange(listener);
      mod.trackSessions();
      const first = mod.sessionId;

      vi.advanceTimersByTime(30 * MINUTE + 1);
      returnToTab();

      expect(mod.sessionId).not.toBe(first);
      expect(stored()).toEqual({ id: mod.sessionId, startTime: Date.now(), lastActivityTime: Date.now() });
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it("starts a new session on the first input after 30 minutes without any", () => {
      const listener = vi.fn();
      mod.onSessionChange(listener);
      mod.trackSessions();
      const first = mod.sessionId;

      vi.advanceTimersByTime(45 * MINUTE);
      click();

      expect(mod.sessionId).not.toBe(first);
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it("keeps the session while the user keeps interacting", () => {
      const listener = vi.fn();
      mod.onSessionChange(listener);
      mod.trackSessions();
      const first = mod.sessionId;

      for (let i = 0; i < 4; i++) {
        vi.advanceTimersByTime(20 * MINUTE);
        click();
      }

      expect(mod.sessionId).toBe(first);
      expect(stored().lastActivityTime).toBe(Date.now());
      expect(listener).not.toHaveBeenCalled();
    });

    it("keeps the session when the user returns within 30 minutes", () => {
      mod.trackSessions();
      const first = mod.sessionId;

      vi.advanceTimersByTime(29 * MINUTE);
      returnToTab();

      expect(mod.sessionId).toBe(first);
    });

    it("counts activity in other tabs of the origin", () => {
      mod.trackSessions();
      const first = mod.sessionId!;

      vi.advanceTimersByTime(25 * MINUTE);
      storeSession(first, START, Date.now());
      vi.advanceTimersByTime(25 * MINUTE);
      returnToTab();

      expect(mod.sessionId).toBe(first);
    });

    it("joins the session another tab started", () => {
      const listener = vi.fn();
      mod.onSessionChange(listener);
      mod.trackSessions();

      vi.advanceTimersByTime(40 * MINUTE);
      storeSession("1122334455667788", Date.now(), Date.now());
      returnToTab();

      expect(mod.sessionId).toBe("1122334455667788");
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it("starts a new session 6 hours after the session started, on the next input", () => {
      mod.trackSessions();
      const first = mod.sessionId;

      for (let i = 0; i < 18; i++) {
        vi.advanceTimersByTime(20 * MINUTE);
        click();
      }
      expect(mod.sessionId).toBe(first);

      vi.advanceTimersByTime(20 * MINUTE);
      click();

      expect(mod.sessionId).not.toBe(first);
    });

    it("starts a new session on the next input after terminateSession, even right after the last check", () => {
      mod.trackSessions();
      const first = mod.sessionId;

      vi.advanceTimersByTime(10 * 1000);
      click();
      mod.terminateSession();
      vi.advanceTimersByTime(1000);
      click();

      expect(mod.sessionId).not.toBe(first);
    });

    it("writes input to storage at most once every 5 seconds", () => {
      mod.trackSessions();

      vi.advanceTimersByTime(10 * 1000);
      click();
      const written = stored().lastActivityTime;
      vi.advanceTimersByTime(4 * 1000);
      click();

      expect(stored().lastActivityTime).toBe(written);
    });

    it("tries storage at most once every 5 seconds while writing fails", () => {
      mod.trackSessions();
      const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      });
      const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

      vi.advanceTimersByTime(10 * 1000);
      for (let i = 0; i < 5; i++) {
        click();
        vi.advanceTimersByTime(500);
      }

      expect(setItem).toHaveBeenCalledTimes(1);
      expect(consoleWarn).toHaveBeenCalledTimes(1);
    });

    it("runs session end listeners while the ending session is current, before change listeners", () => {
      const calls: string[] = [];
      mod.onSessionEnd(() => calls.push(`end ${mod.sessionId}`));
      mod.onSessionChange(() => calls.push(`change ${mod.sessionId}`));
      mod.trackSessions();
      const first = mod.sessionId;

      vi.advanceTimersByTime(31 * MINUTE);
      click();

      expect(calls).toEqual([`end ${first}`, `change ${mod.sessionId}`]);
    });

    it("does not run session end listeners when the session continues", () => {
      const listener = vi.fn();
      mod.onSessionEnd(listener);
      mod.trackSessions();

      vi.advanceTimersByTime(10 * MINUTE);
      click();
      returnToTab();

      expect(listener).not.toHaveBeenCalled();
    });

    it("keeps working when a session change listener throws", () => {
      const listener = vi.fn();
      mod.onSessionChange(() => {
        throw new Error("boom");
      });
      mod.onSessionChange(listener);
      mod.trackSessions();

      vi.advanceTimersByTime(31 * MINUTE);
      click();

      expect(listener).toHaveBeenCalledTimes(1);
    });
  });
});
