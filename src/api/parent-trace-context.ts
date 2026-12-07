import { parseTraceparent, TraceContext } from "../utils/otel/trace-context";
import { debug, generateUniqueId, TRACE_ID_BYTES } from "../utils";

// 2 to 12 bytes, so that at least 4 bytes of each trace id stay random. `d042` marks the SDK's own trace ids, and
// an all-zero prefix could produce the invalid all-zero trace id.
const TRACE_ID_PREFIX = /^(?!d042)(?!0+$)(?:[0-9a-f]{2}){2,12}$/;

let parentTraceContext: Required<TraceContext> | undefined;
let traceIdPrefix: string | undefined;

export function setParentTraceContext(traceparent: string | null | undefined) {
  if (traceparent === undefined || traceparent === null) {
    parentTraceContext = undefined;
    return;
  }
  const parsed = typeof traceparent === "string" ? parseTraceparent(traceparent) : undefined;
  if (!parsed) {
    debug("Ignoring invalid traceparent", traceparent);
    return;
  }
  parentTraceContext = parsed;
}

export function getParentTraceContext(): Required<TraceContext> | undefined {
  return parentTraceContext;
}

export function setTraceIdPrefix(prefix: string | null | undefined) {
  if (prefix === undefined || prefix === null) {
    traceIdPrefix = undefined;
    return;
  }
  const trimmed = typeof prefix === "string" ? prefix.trim() : undefined;
  if (!trimmed || !TRACE_ID_PREFIX.test(trimmed)) {
    debug("Ignoring invalid trace id prefix", prefix);
    return;
  }
  traceIdPrefix = trimmed;
}

/**
 * Returns a new trace id that starts with the prefix set through `setTraceIdPrefix`, or `undefined` without one.
 */
export function generatePrefixedTraceId(): string | undefined {
  return traceIdPrefix && `${traceIdPrefix}${generateUniqueId(TRACE_ID_BYTES - traceIdPrefix.length / 2)}`;
}
