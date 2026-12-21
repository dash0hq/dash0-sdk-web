import { isSupported, getItem, setItem, removeItem } from "../utils";
import { debug, doc, now, win } from "../utils";
import { info, warn } from "../utils";
import { addEventListener } from "../utils/listeners";
import { generateSessionId } from "../utils/session-id";
import { storageKey } from "../utils/storage-key";

interface Session {
  id: string;
  startTime: number;
  lastActivityTime: number;
}

const SESSION_STORAGE_KEY = "d0_session";
const STORAGE_SEPARATOR_KEY = "#";
const DEFAULT_SESSION_INACTIVITY_TIMEOUT_MILLIS = 1000 * 60 * 30;
const DEFAULT_SESSION_TERMINATION_TIMEOUT_MILLIS = 1000 * 60 * 60 * 6;
const MAX_ALLOWED_SESSION_TIMEOUT_MILLIS = 1000 * 60 * 60 * 24;
// Bounds how often user input reaches localStorage. Inactivity is measured to within this interval.
const ACTIVITY_CHECK_INTERVAL_MILLIS = 5000;
// Only input a person causes: `scroll` is left out because pages also scroll programmatically, e.g. a live log tail.
const ACTIVITY_EVENTS = ["pointerdown", "mousedown", "touchstart", "keydown", "wheel"];

export let sessionId: string | null = null;

let sessionInactivityTimeoutMillis = DEFAULT_SESSION_INACTIVITY_TIMEOUT_MILLIS;
let sessionTerminationTimeoutMillis = DEFAULT_SESSION_TERMINATION_TIMEOUT_MILLIS;
let lastCheckTime = -Infinity;
let activityTracked = false;

type SessionChangeListener = () => void;

const sessionEndListeners: SessionChangeListener[] = [];
const sessionChangeListeners: SessionChangeListener[] = [];

/**
 * Subscribes to the end of a session within a page: the listener is called while `sessionId` still holds the ending
 * session, before any {@link onSessionChange} listener runs. Signals buffered for the ending session must be sent
 * here, before the new session's sampling decision applies to the transport.
 */
export function onSessionEnd(listener: SessionChangeListener): void {
  sessionEndListeners.push(listener);
}

/**
 * Subscribes to session changes within a page: the listener is called after `sessionId` changed because the session
 * expired while the page stayed open, or because another tab started a new one. Not called for the session that
 * `init()` resumes or starts.
 */
export function onSessionChange(listener: SessionChangeListener): void {
  sessionChangeListeners.push(listener);
}

export function trackSessions(inactivityTimeoutMillis?: number, terminationTimeoutMillis?: number): void {
  if (!isSupported) {
    debug("Storage API is not available and session tracking is therefore not supported.");

    // we still generate a session ID to ensure that the session ID is always available
    sessionId = generateSessionId();
    return;
  }

  sessionInactivityTimeoutMillis = Math.min(
    inactivityTimeoutMillis || DEFAULT_SESSION_INACTIVITY_TIMEOUT_MILLIS,
    MAX_ALLOWED_SESSION_TIMEOUT_MILLIS
  );
  sessionTerminationTimeoutMillis = Math.min(
    terminationTimeoutMillis || DEFAULT_SESSION_TERMINATION_TIMEOUT_MILLIS,
    MAX_ALLOWED_SESSION_TIMEOUT_MILLIS
  );

  refreshSession();
  trackActivity();
}

/**
 * The session will be terminated. This takes effect on the next page load, or on the next user activity in any open
 * tab, whichever comes first.
 */
export function terminateSession() {
  if (!isSupported) {
    return;
  }

  try {
    removeItem(storageKey(SESSION_STORAGE_KEY));
  } catch (e) {
    info("Failed to terminate session", e);
  }
  // The input that led to this call has usually just refreshed the session, and the next input must not be throttled.
  lastCheckTime = -Infinity;
}

/**
 * Records user activity on the stored session, which all tabs of the origin share. Continues the stored session
 * while it is valid, even when another tab started it, and starts a new one otherwise.
 */
function refreshSession(): void {
  const time = now();
  // Set before storage is touched, so input keeps being throttled when storage fails, e.g. when its quota is exceeded.
  lastCheckTime = time;
  try {
    let session = parseSession(getItem(storageKey(SESSION_STORAGE_KEY)));
    if (session && !isSessionValid(session, time)) {
      session = null;
    }

    if (session) {
      session.lastActivityTime = time;
    } else {
      session = {
        id: generateSessionId(),
        startTime: time,
        lastActivityTime: time,
      };
    }

    setItem(storageKey(SESSION_STORAGE_KEY), serializeSession(session));

    const previousSessionId = sessionId;
    const changed = previousSessionId != null && previousSessionId !== session.id;
    if (changed) {
      notify(sessionEndListeners, "Session end listener failed");
    }
    sessionId = session.id;
    if (changed) {
      debug("Session changed", { previousSessionId, sessionId });
      notify(sessionChangeListeners, "Session change listener failed");
    }
  } catch (e) {
    warn("Failed to record session information", e);
  }
}

function trackActivity(): void {
  if (activityTracked || !win) {
    return;
  }
  activityTracked = true;

  // Capture listeners on the window run before any page or SDK listener sees the input, so the signals that input
  // produces already carry the new session.
  const onActivity = () => {
    if (now() - lastCheckTime >= ACTIVITY_CHECK_INTERVAL_MILLIS) {
      refreshSession();
    }
  };
  for (let i = 0; i < ACTIVITY_EVENTS.length; i++) {
    addEventListener(win, ACTIVITY_EVENTS[i]!, onActivity, true);
  }

  if (doc) {
    addEventListener(doc, "visibilitychange", () => {
      if (doc!.visibilityState === "visible") {
        refreshSession();
      }
    });
  }
}

function notify(listeners: SessionChangeListener[], failureMessage: string): void {
  for (let i = 0; i < listeners.length; i++) {
    try {
      listeners[i]!();
    } catch (e) {
      warn(failureMessage, e);
    }
  }
}

function parseSession(storedValue?: string | null): Session | null {
  if (!storedValue) {
    return null;
  }

  const values = storedValue.split(STORAGE_SEPARATOR_KEY);
  if (values.length < 3) {
    return null;
  }

  const id = values[0];
  const startTime = parseInt(values[1]!, 10);
  const lastActivityTime = parseInt(values[2]!, 10);
  if (!id || isNaN(startTime) || isNaN(lastActivityTime)) {
    return null;
  }

  return {
    id,
    startTime,
    lastActivityTime,
  };
}

function serializeSession(session: Session): string {
  return session.id + STORAGE_SEPARATOR_KEY + session.startTime + STORAGE_SEPARATOR_KEY + session.lastActivityTime;
}

function isSessionValid(session: Session, time: number): boolean {
  if (session.lastActivityTime < time - sessionInactivityTimeoutMillis) {
    return false;
  }
  return session.startTime >= time - sessionTerminationTimeoutMillis;
}
