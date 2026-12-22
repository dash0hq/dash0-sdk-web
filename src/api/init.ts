import { vars } from "../vars";
import { localApi, page, SDK } from "./page";
import {
  DEPLOYMENT_ENVIRONMENT_NAME,
  DEPLOYMENT_ID,
  DEPLOYMENT_NAME,
  PAGE_LOAD_ID,
  SERVICE_NAME,
  SERVICE_NAMESPACE,
  SERVICE_VERSION,
  USER_AGENT,
} from "../semantic-conventions";
import {
  fetch,
  generateUniqueId,
  isSessionSampledIn,
  isSafeServiceName,
  PAGE_LOAD_ID_BYTES,
  warn,
  error,
  debug,
  perf,
  nav,
  NO_VALUE_FALLBACK,
  pick,
  loc,
} from "../utils";
import { onSessionChange, sessionId, trackSessions } from "./session";
import { startWebVitalsInstrumentation } from "../instrumentations/web-vitals";
import { startErrorInstrumentation } from "../instrumentations/errors";
import { addAttribute } from "../utils/otel";
import { normalizePatterns } from "../utils/ignore-rules";
import { instrumentFetch } from "../instrumentations/http/fetch";
import { instrumentXhr } from "../instrumentations/http/xhr";
import { startNavigationInstrumentation } from "../instrumentations/navigation";
import { initializeTabId } from "../utils/tab-id";
import { InitOptions, InstrumentationName } from "../types/options";
import { BrowserBuildEnv, pickFirstString } from "./browser-env";
import { applyVcsResourceAttributes } from "./vcs";
import { armSessionRecording } from "../instrumentations/session-recording";
import { startRageClickInstrumentation } from "../instrumentations/frustration/rage-click";
import { startResourceTimingInstrumentation } from "../instrumentations/resources";
import { startProfiling } from "../instrumentations/profiling";
import { startConsoleInstrumentation } from "../instrumentations/console";
import { findAuthTokenProblem, withTrimmedAuthToken } from "./auth-token";

declare const process: { env?: BrowserBuildEnv } | undefined;

// Not part of the default set: these run only when listed in `enabledInstrumentations`.
const OPT_IN_INSTRUMENTATIONS: InstrumentationName[] = ["@dash0/profiling", "@dash0/resource-timing"];

export function init(opts: InitOptions) {
  if (page?.[SDK]) {
    debug("Dash0 SDK is being reinitialized, skipping ...");
    return;
  }

  if (!page) {
    debug("Looks like we are not running in a browser context. Stopping Dash0 Web SDK initialization.");
    return;
  }

  if (!isSupported()) {
    debug("Stopping Dash0 Web SDK initialization. This browser does not support the necessary APIs.");
    return;
  }

  const trimmedServiceName = opts.serviceName.trim();
  if (!trimmedServiceName) {
    debug("Missing or empty serviceName value. Falling back to location.hostname.");
    opts.serviceName = loc?.hostname ?? "unknown";
  } else if (opts.rejectSuspiciousServiceName !== false && !isSafeServiceName(trimmedServiceName)) {
    debug("serviceName contains disallowed characters. Falling back to location.hostname.");
    opts.serviceName = loc?.hostname ?? "unknown";
  }

  const endpoints = (opts.endpoint instanceof Array ? opts.endpoint : [opts.endpoint]).map(withTrimmedAuthToken);
  if (endpoints.length === 0) {
    warn("No telemetry endpoint configured. Aborting Dash0 Web SDK initialization process.");
    return;
  }
  const tokenProblems = endpoints.map(findAuthTokenProblem);
  const refusal = tokenProblems.find((problem) => problem?.refuseToStart);
  if (refusal) {
    error(refusal.message);
    return;
  }
  tokenProblems.forEach((problem) => problem && warn(problem.message));
  vars.endpoints = endpoints;

  Object.assign(
    vars,
    merge(
      vars,
      pick(opts, [
        "ignoreUrls",
        "ignoreErrorMessages",
        "ignoreCrossOriginScriptErrors",
        "ignoreBrowserExtensionErrors",
        "wrapEventHandlers",
        "wrapTimers",
        "propagateTraceHeadersCorsURLs",
        "maxWaitForResourceTimingsMillis",
        "maxToleranceForResourceTimingsMillis",
        "headersToCapture",
        "urlAttributeScrubber",
        "pageViewInstrumentation",
        "sessionRecording",
        "frustrationSignals",
        "resourceTiming",
        "profiling",
        "consoleLogs",
        "enableTransportCompression",
      ])
    )
  );

  vars.ignoreUrls = normalizePatterns(vars.ignoreUrls, "ignoreUrls");
  vars.ignoreErrorMessages = normalizePatterns(vars.ignoreErrorMessages, "ignoreErrorMessages");
  initializePropagators(opts);

  initializeResourceAttributes(opts);
  initializeSignalAttributes(opts);
  vars.storageNamespace = opts.storageNamespace?.trim() ?? "";
  // Claim the page before any instrumentation can call application code, even for an unsampled session.
  page[SDK] = localApi;
  try {
    start(opts);
  } catch (error) {
    delete page[SDK];
    throw error;
  }
}

function start(opts: InitOptions) {
  initializeTabId();
  trackSessions(opts.sessionInactivityTimeoutMillis, opts.sessionTerminationTimeoutMillis);

  if (opts.sessionSamplingRate != null) {
    const rate = Math.max(0, Math.min(100, opts.sessionSamplingRate));
    const applySessionSampling = () => {
      vars.isSessionSampled = sessionId != null ? isSessionSampledIn(sessionId, rate) : rate > 0;
    };
    applySessionSampling();
    // Registered before any instrumentation subscribes, so they read the new session's sampling decision.
    onSessionChange(applySessionSampling);
  }

  if (!vars.isSessionSampled) {
    debug("Session is not sampled. No telemetry will be transmitted for this session.");
    return;
  }

  if (isInstrumentationEnabled("@dash0/navigation", opts)) {
    startNavigationInstrumentation();
  }
  if (isInstrumentationEnabled("@dash0/web-vitals", opts)) {
    startWebVitalsInstrumentation();
  }
  if (isInstrumentationEnabled("@dash0/error", opts)) {
    startErrorInstrumentation();
  }
  if (isInstrumentationEnabled("@dash0/fetch", opts)) {
    instrumentFetch();
  }
  if (isInstrumentationEnabled("@dash0/xhr", opts)) {
    instrumentXhr();
  }
  if (isInstrumentationEnabled("@dash0/session-recording", opts)) {
    armSessionRecording();
  }
  if (isInstrumentationEnabled("@dash0/frustration-signals", opts)) {
    startRageClickInstrumentation();
  }
  if (isInstrumentationEnabled("@dash0/resource-timing", opts)) {
    startResourceTimingInstrumentation();
  }
  if (isInstrumentationEnabled("@dash0/profiling", opts)) {
    startProfiling();
  }
  if (isInstrumentationEnabled("@dash0/console", opts)) {
    startConsoleInstrumentation();
  }
}

function initializeResourceAttributes(opts: InitOptions) {
  addAttribute(vars.resource.attributes, SERVICE_NAME, opts["serviceName"]);

  if (opts.serviceNamespace) {
    addAttribute(vars.resource.attributes, SERVICE_NAMESPACE, opts["serviceNamespace"]);
  }

  if (opts.serviceVersion) {
    addAttribute(vars.resource.attributes, SERVICE_VERSION, opts["serviceVersion"]);
  }

  const env = detectEnvironment(opts);
  if (env) {
    addAttribute(vars.resource.attributes, DEPLOYMENT_ENVIRONMENT_NAME, env);
  }

  const deploymentName = detectDeploymentName(opts);
  if (deploymentName) {
    addAttribute(vars.resource.attributes, DEPLOYMENT_NAME, deploymentName);
  }

  const deploymentId = detectDeploymentId(opts);
  if (deploymentId) {
    addAttribute(vars.resource.attributes, DEPLOYMENT_ID, deploymentId);
  }

  applyVcsResourceAttributes(opts);
}

function initializeSignalAttributes(opts: InitOptions) {
  addAttribute(vars.signalAttributes, PAGE_LOAD_ID, generateUniqueId(PAGE_LOAD_ID_BYTES));
  addAttribute(vars.signalAttributes, USER_AGENT, nav?.userAgent ?? NO_VALUE_FALLBACK);

  if (opts.additionalSignalAttributes) {
    Object.entries(opts.additionalSignalAttributes).forEach(([key, value]) => {
      addAttribute(vars.signalAttributes, key, value);
    });
  }
}

function isSupported() {
  return typeof fetch === "function" && perf && perf.getEntriesByType;
}

// Vercel auto-prefixes its system env vars under every framework preset
// (see https://vercel.com/docs/environment-variables/framework-environment-variables).
// The shared `FrameworkPrefix` union in `./browser-env` is the single source
// of truth for which prefixes the SDK recognises. To add a new prefix, edit
// it there; the literal accessors below pick it up automatically via the
// typed `process.env` declaration.

function detectEnvironment(opts: InitOptions): string | undefined {
  if (opts.environment) {
    return opts.environment;
  }
  try {
    return pickFirstString(
      process?.env?.NEXT_PUBLIC_VERCEL_ENV,
      process?.env?.NUXT_PUBLIC_VERCEL_ENV,
      process?.env?.NUXT_ENV_VERCEL_ENV,
      process?.env?.REACT_APP_VERCEL_ENV,
      process?.env?.GATSBY_VERCEL_ENV,
      process?.env?.VITE_VERCEL_ENV,
      process?.env?.PUBLIC_VERCEL_ENV,
      process?.env?.VUE_APP_VERCEL_ENV,
      process?.env?.REDWOOD_ENV_VERCEL_ENV,
      process?.env?.SANITY_STUDIO_VERCEL_ENV
    );
  } catch (_ignored) {
    return undefined;
  }
}

function detectDeploymentName(opts: InitOptions): string | undefined {
  if (opts.deploymentName) {
    return opts.deploymentName;
  }
  try {
    return pickFirstString(
      process?.env?.NEXT_PUBLIC_VERCEL_TARGET_ENV,
      process?.env?.NUXT_PUBLIC_VERCEL_TARGET_ENV,
      process?.env?.NUXT_ENV_VERCEL_TARGET_ENV,
      process?.env?.REACT_APP_VERCEL_TARGET_ENV,
      process?.env?.GATSBY_VERCEL_TARGET_ENV,
      process?.env?.VITE_VERCEL_TARGET_ENV,
      process?.env?.PUBLIC_VERCEL_TARGET_ENV,
      process?.env?.VUE_APP_VERCEL_TARGET_ENV,
      process?.env?.REDWOOD_ENV_VERCEL_TARGET_ENV,
      process?.env?.SANITY_STUDIO_VERCEL_TARGET_ENV
    );
  } catch (_ignored) {
    return undefined;
  }
}

function detectDeploymentId(opts: InitOptions): string | undefined {
  if (opts.deploymentId) {
    return opts.deploymentId;
  }
  try {
    return pickFirstString(
      process?.env?.NEXT_PUBLIC_VERCEL_BRANCH_URL,
      process?.env?.NUXT_PUBLIC_VERCEL_BRANCH_URL,
      process?.env?.NUXT_ENV_VERCEL_BRANCH_URL,
      process?.env?.REACT_APP_VERCEL_BRANCH_URL,
      process?.env?.GATSBY_VERCEL_BRANCH_URL,
      process?.env?.VITE_VERCEL_BRANCH_URL,
      process?.env?.PUBLIC_VERCEL_BRANCH_URL,
      process?.env?.VUE_APP_VERCEL_BRANCH_URL,
      process?.env?.REDWOOD_ENV_VERCEL_BRANCH_URL,
      process?.env?.SANITY_STUDIO_VERCEL_BRANCH_URL
    );
  } catch (_ignored) {
    return undefined;
  }
}

function initializePropagators(opts: InitOptions) {
  if (opts.propagators) {
    if (opts.propagateTraceHeadersCorsURLs) {
      warn(
        "Both 'propagators' and deprecated 'propagateTraceHeadersCorsURLs' were provided. Using 'propagators' configuration. Please migrate to the new 'propagators' config."
      );
    }
    // Configurations from plain JavaScript can hold anything. They must not break init.
    vars.propagators = Array.isArray(opts.propagators)
      ? opts.propagators.map(
          (propagator) => propagator && { ...propagator, match: normalizePatterns(propagator.match, "propagators") }
        )
      : opts.propagators;
  }
  // Handle legacy configuration
  else if (opts.propagateTraceHeadersCorsURLs && opts.propagateTraceHeadersCorsURLs.length > 0) {
    warn("'propagateTraceHeadersCorsURLs' is deprecated. Please use the new 'propagators' configuration.");
    // Convert legacy config to new format - only include cross-origin URLs since same-origin is automatic
    vars.propagators = [
      {
        type: "traceparent",
        match: normalizePatterns(opts.propagateTraceHeadersCorsURLs, "propagateTraceHeadersCorsURLs"),
      },
    ];
  }
  // Default configuration - traceparent with empty match array
  // Same-origin requests get ALL configured propagators, so this ensures traceparent for same-origin
  else {
    vars.propagators = [
      {
        type: "traceparent",
        match: [],
      },
    ];
  }
}

function isInstrumentationEnabled(name: InstrumentationName, opts: InitOptions): boolean {
  const instrumentations = opts.enabledInstrumentations;

  if (!instrumentations) return !OPT_IN_INSTRUMENTATIONS.includes(name);

  return instrumentations.includes(name);
}

type NestedPartial<T> = { [K in keyof T]?: T[K] extends Record<string, unknown> ? Partial<T[K]> : T[K] };

function merge<T extends Record<string, unknown>>(target: T, source: NestedPartial<T>): T {
  const result = { ...target };
  for (const key of Object.keys(source) as Array<keyof T>) {
    const srcVal = source[key];
    const dstVal = target[key];
    if (srcVal !== undefined) {
      if (
        srcVal !== null &&
        typeof srcVal === "object" &&
        !Array.isArray(srcVal) &&
        typeof dstVal === "object" &&
        dstVal !== null &&
        !Array.isArray(dstVal)
      ) {
        // Like the top-level rule above, an explicit `undefined` inside a nested object means "not provided" and
        // must not erase the default. Otherwise `sessionRecording: { maskAllInputs: someUnsetFlag }` would
        // silently turn input masking off.
        result[key] = { ...dstVal, ...withoutUndefined(srcVal as Record<string, unknown>) } as T[keyof T];
      } else {
        result[key] = srcVal as T[keyof T];
      }
    }
  }
  return result;
}

function withoutUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const result: Partial<T> = {};
  for (const key of Object.keys(obj) as Array<keyof T>) {
    if (obj[key] !== undefined) {
      result[key] = obj[key];
    }
  }
  return result;
}
