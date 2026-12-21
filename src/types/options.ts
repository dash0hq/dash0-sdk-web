import { AttributeValueType } from "../utils/otel";
import { AnyValue } from "./otlp";
import { Endpoint, Vars, PropagatorConfig } from "../vars";
import { ConsoleLogSettings } from "./console";

export type InstrumentationName =
  | "@dash0/navigation"
  | "@dash0/web-vitals"
  | "@dash0/error"
  | "@dash0/fetch"
  | "@dash0/xhr"
  | "@dash0/session-recording"
  | "@dash0/frustration-signals"
  | "@dash0/resource-timing"
  | "@dash0/profiling"
  | "@dash0/console";

/**
 * VCS (version control) context describing the build the SDK is running
 * inside. Used both as the public manual-override shape on `InitOptions.vcs`
 * and internally as the merged result of auto-detection. Each field maps to
 * a standard OpenTelemetry `vcs.*` resource attribute.
 */
export type VcsAttributes = {
  /** vcs.provider.name — e.g. "github", "gitlab", "bitbucket". */
  providerName?: string;
  /** vcs.owner.name — repository owner / organization. */
  ownerName?: string;
  /** vcs.repository.name — short repository name (no owner prefix). */
  repositoryName?: string;
  /** vcs.repository.url.full — canonical repository URL. */
  repositoryUrlFull?: string;
  /** vcs.ref.head.name — branch or tag name the build was made from. */
  refHeadName?: string;
  /** vcs.ref.head.revision — commit SHA the build was made from. */
  refHeadRevision?: string;
  /** vcs.change.id — pull/merge request identifier (preview deploys). */
  changeId?: string;
};

export type InitOptions = {
  serviceName: string;
  serviceNamespace?: string;
  serviceVersion?: string;
  environment?: string;
  deploymentName?: string;
  deploymentId?: string;

  /**
   * Additional attributes to include with transmitted signals
   */
  additionalSignalAttributes?: Record<string, AttributeValueType | AnyValue>;

  /**
   * When enabled (the default), reject `serviceName` values that contain
   * characters commonly associated with injection payloads (quotes, angle
   * brackets, braces, semicolons, control characters) and fall back to
   * `location.hostname`. This guards against automated security scanners or
   * untrusted callers influencing the value sent to `init()`.
   *
   * Set to `false` to opt out and pass the `serviceName` through unchanged.
   */
  rejectSuspiciousServiceName?: boolean;

  /**
   * When `true`, disable auto-detection of VCS (version control) context
   * from the build environment. By default the SDK reads VCS context from
   * Vercel (`<FRAMEWORK_PREFIX>VERCEL_GIT_*`) and Netlify
   * (`<FRAMEWORK_PREFIX>REPOSITORY_URL`, `<FRAMEWORK_PREFIX>BRANCH`,
   * `<FRAMEWORK_PREFIX>COMMIT_REF`, `<FRAMEWORK_PREFIX>REVIEW_ID`) and applies the values
   * as resource attributes following the OTel `vcs.*` semantic conventions:
   *
   *   - vcs.provider.name
   *   - vcs.owner.name
   *   - vcs.repository.name
   *   - vcs.repository.url.full
   *   - vcs.ref.head.name
   *   - vcs.ref.head.revision
   *   - vcs.change.id
   *
   * Pairing telemetry with the git commit + branch the build came from lets
   * Dash0 Agent answer questions like "which PR introduced this error?".
   *
   * Note: any fields supplied via `vcs` are still applied even when this flag
   * is `true` — manual overrides always win. Set this flag when you want to
   * prevent env-var reads entirely but still supply context explicitly.
   */
  disableVcsDetection?: boolean;

  /**
   * Manually specify VCS (version control) context. Each provided field
   * overrides the value the SDK would otherwise auto-detect from the build
   * environment for that attribute. Use this for non-Vercel/Netlify
   * deployments, or when the auto-detected values are wrong.
   */
  vcs?: VcsAttributes;

  /**
   * OTLP endpoints to which the generated telemetry should be sent to.
   */
  endpoint: Endpoint | Endpoint[];

  /**
   * Which instrumentations to enable. Defaults to undefined, which means all instrumentations.
   */
  enabledInstrumentations?: InstrumentationName[];

  /**
   * The percentage of sessions for which telemetry data is recorded and transmitted.
   * Must be a number between 0 and 100.
   * - 0: No sessions are recorded/transferred.
   * - 100: All sessions are recorded/transferred (default).
   * - Any other value: That percentage of sessions are recorded/transferred.
   * The sampling decision is deterministic per session ID.
   */
  sessionSamplingRate?: number;

  /**
   * The session inactivity timeout. Session inactivity is the maximum allowed time to pass without user activity
   * (a page load, input such as clicks and key presses, or showing a tab) in any tab of the origin before the session
   * is considered to be expired. A tab that stays open starts a new session when the user returns to it after that.
   * Defaults to 30 minutes. Also think of cache time-to-idle configuration options.
   */
  sessionInactivityTimeoutMillis?: number;

  /**
   * The default session termination timeout. Session termination is the maximum
   * allowed time to pass since session start before the session is considered
   * to be expired. It is checked on page loads and on user activity, so an open tab starts a new session on the
   * first activity after it. Also think of cache time-to-live configuration options.
   */
  sessionTerminationTimeoutMillis?: number;

  /**
   * Separates the SDK's browser storage from other apps on the same origin. When set, every key the SDK writes to
   * localStorage and sessionStorage is prefixed with it, e.g. `storageNamespace: "docs"` stores the session under
   * `docs:d0_session` instead of `d0_session`. Give each app on a shared origin its own namespace so that they do not
   * share a session or session recording. Leading and trailing whitespace is ignored.
   */
  storageNamespace?: string;

  /**
   * Configure trace context propagators for different URL patterns.
   * Each propagator defines which header type to send for matching URLs.
   */
  propagators?: PropagatorConfig[];

  /**
   * Which console messages the `@dash0/console` instrumentation sends.
   */
  consoleLogs?: ConsoleLogSettings;
} & Partial<
  Pick<
    Vars,
    | "ignoreUrls"
    | "ignoreErrorMessages"
    | "ignoreCrossOriginScriptErrors"
    | "ignoreBrowserExtensionErrors"
    | "wrapEventHandlers"
    | "wrapTimers"
    | "propagateTraceHeadersCorsURLs"
    | "maxWaitForResourceTimingsMillis"
    | "maxToleranceForResourceTimingsMillis"
    | "headersToCapture"
    | "urlAttributeScrubber"
    | "pageViewInstrumentation"
    | "sessionRecording"
    | "frustrationSignals"
    | "resourceTiming"
    | "profiling"
    | "enableTransportCompression"
  >
>;
