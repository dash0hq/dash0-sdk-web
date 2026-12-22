import { win } from "../utils";
import { reportError } from "./report-error";
import { identify } from "./identify";
import { debug } from "./debug";
import { terminateSession } from "./session";
import { addSignalAttribute, removeSignalAttribute } from "./attributes";
import { sendEvent } from "./events";
import { setActiveLogLevel } from "./log-level";
import { startView } from "./start-view";
import { setParentTraceContext, setTraceIdPrefix } from "./parent-trace-context";
import { startSessionRecording, stopSessionRecording } from "./session-recording";

export const SDK = Symbol.for("dash0.sdk-web");
export const page = win as (Window & { [SDK]?: typeof localApi }) | undefined;

// Only publish local implementations. Publishing the forwarding functions would create a loop.
// Copies of different versions share this object, so change it only by adding methods.
export const localApi = {
  debug,
  identify,
  terminateSession,
  reportError,
  addSignalAttribute,
  removeSignalAttribute,
  setActiveLogLevel,
  sendEvent,
  startView,
  startSessionRecording,
  stopSessionRecording,
  setParentTraceContext,
  setTraceIdPrefix,
};

/** Resolve at call time because a different bundle can initialize after this one loads. */
export function currentApi() {
  return page?.[SDK] ?? localApi;
}
