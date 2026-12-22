import { debug as logDebug, INIT_MESSAGE } from "../utils";
import { init as initApi } from "../api/init";
import { InitOptions } from "../types/options";
import { currentApi, localApi } from "../api/page";

function forward<K extends keyof typeof localApi>(name: K): (typeof localApi)[K] {
  return (...args: unknown[]) => {
    // An older owner may not implement a newer API. Never run it against the inactive copy.
    const method = currentApi()[name];
    if (method) Reflect.apply(method, undefined, args);
  };
}

export const debug = forward("debug");
export const identify = forward("identify");
export const terminateSession = forward("terminateSession");
export const reportError = forward("reportError");
export const addSignalAttribute = forward("addSignalAttribute");
export const removeSignalAttribute = forward("removeSignalAttribute");
export const setActiveLogLevel = forward("setActiveLogLevel");
export const sendEvent = forward("sendEvent");
export const startView = forward("startView");
export const startSessionRecording = forward("startSessionRecording");
export const stopSessionRecording = forward("stopSessionRecording");
export const setParentTraceContext = forward("setParentTraceContext");
export const setTraceIdPrefix = forward("setTraceIdPrefix");

export type { LogLevel } from "../api/log-level";

// Additional utility types
export type { AttributeValueType } from "../utils/otel";
export type { AnyValue } from "../types/otlp";
export type { MatchPattern, PageViewMeta, PropagatorConfig, PropagatorType } from "../vars";
export type { UrlAttributeScrubber, UrlAttributeRecord } from "../attributes/url";
export type { StartViewOptions } from "../api/start-view";
export type { SessionRecorder, SessionRecorderOptions, SessionRecordingSettings } from "../types/session-recording";
export type { ProfilingSettings } from "../types/profiling";
export type { ConsoleLogSettings, ConsoleMethod } from "../types/console";

export function init(opts: InitOptions): void {
  logDebug(`${INIT_MESSAGE} (via package)`);
  initApi(opts);
}
