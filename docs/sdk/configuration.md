# Configuration

The following configuration options are available, in order to customize the behaviour of the Dash0 Web SDK.
These can all be passed via the Dash0 Web SDK's `init` call.

### Backend Correlation

The SDK supports trace context propagation to correlate frontend requests with backend services, for both `fetch`
and `XMLHttpRequest` (including libraries built on XHR, such as axios's default browser adapter). You can configure
different header types (`traceparent`, `X-Amzn-Trace-Id`) for different endpoints using the `propagators` configuration.

> [!IMPORTANT]
> To correlate frontend requests with a backend on a **different origin**, you must configure **propagators** below
> (recommended over the deprecated legacy `propagateTraceHeadersCorsURLs` option). Same-origin requests are propagated
> automatically. Misconfiguration of cross origin trace correlation can lead to request failures — please make sure to
> carefully validate the configuration provided in the next steps.

#### Propagators Configuration (Recommended)

Configure trace context propagators for different URL patterns:

```js
init({
  propagators: [
    // W3C traceparent headers for internal APIs
    { type: "traceparent", match: ["https://api.example.com/internal/"] },
    // AWS X-Ray headers for AWS services, on any subdomain
    { type: "xray", match: [/^https:\/\/[^/]+\.amazonaws\.com\//] },
    // Send both headers to specific endpoints
    { type: "traceparent", match: ["https://api.example.com/special/"] },
    { type: "xray", match: ["https://api.example.com/special/"] },
  ],
});
```

**Supported propagator types:**

- `"traceparent"`: W3C TraceContext headers for OpenTelemetry-compatible services
- `"xray"`: AWS X-Ray trace headers for AWS services

**Same-origin requests**: All same-origin requests automatically receive `traceparent` headers plus headers for ALL
other configured propagator types, regardless of match patterns. This ensures consistent trace correlation within your
application.

**Match patterns for cross-origin requests:**

- `string`: matches any full URL that contains it, case-sensitive. Leading and trailing whitespace is removed, and an
  empty string matches nothing.
- `RegExp`: matches the full URL as `RegExp.test` does.

A string also matches where you might not expect it: `"api.example.com"` matches
`https://api.example.com.evil.net/` and `https://other.com/?next=api.example.com`, and these requests then get trace
headers too. Include the scheme and the slash after the host, as in `"https://api.example.com/"`, or use an anchored
regular expression. Browsers lowercase the host in request URLs, so write hosts in lowercase.

**Multiple Headers**: When multiple propagators match the same URL, both headers will be added to the request. This is
useful when you need to support multiple tracing systems simultaneously.

**Backend setup**

- Make sure the endpoints respond to `OPTIONS` requests and include the appropriate headers in their
  `Access-Control-Allow-Headers` response header:
  - `traceparent` for W3C trace context
  - `X-Amzn-Trace-Id` for AWS X-Ray

#### Legacy Configuration

> These configurations are deprecated

The legacy `propagateTraceHeadersCorsURLs` configuration is still supported but deprecated:

- Include a string or regular expression matching the endpoint you want to enable in
  the [propagateTraceHeadersCorsURLs](#http-request-instrumentation) configuration option.

### Configuration auto-detection

Certain configuration values can be auto-detected if using the module version of the Dash0 Web SDK in combination with
certain cloud providers.

#### Vercel — environment and deployment

The SDK detects `environment`, `deploymentName`, and `deploymentId` from Vercel's auto-prefixed system env vars. The same 9 framework prefixes listed under [VCS context](#vcs-version-control-context) are supported — the SDK picks up whichever variant the bundler substituted at build time.

| Configuration Key | Vercel system var (auto-prefixed per framework)                                                                                    |
| :---------------- | :--------------------------------------------------------------------------------------------------------------------------------- |
| environment       | [`VERCEL_ENV`](https://vercel.com/docs/environment-variables/framework-environment-variables#NEXT_PUBLIC_VERCEL_ENV)               |
| deploymentName    | [`VERCEL_TARGET_ENV`](https://vercel.com/docs/environment-variables/framework-environment-variables#NEXT_PUBLIC_VERCEL_TARGET_ENV) |
| deploymentId      | [`VERCEL_BRANCH_URL`](https://vercel.com/docs/environment-variables/framework-environment-variables#NEXT_PUBLIC_VERCEL_BRANCH_URL) |

#### VCS (version control) context

The SDK auto-detects VCS context from the build environment and applies it as OpenTelemetry [`vcs.*`](https://opentelemetry.io/docs/specs/semconv/registry/attributes/vcs/) resource attributes on every signal. Pairing telemetry with the git commit, branch, and PR the build came from lets Dash0 Agent answer questions like _"which PR introduced this error?"_ out of the box.

**Detected attributes:**

| Resource attribute        | Vercel source                | Netlify source   |
| :------------------------ | :--------------------------- | :--------------- |
| `vcs.provider.name`       | `VERCEL_GIT_PROVIDER`        | derived from URL |
| `vcs.owner.name`          | `VERCEL_GIT_REPO_OWNER`      | derived from URL |
| `vcs.repository.name`     | `VERCEL_GIT_REPO_SLUG`       | derived from URL |
| `vcs.repository.url.full` | constructed from above       | `REPOSITORY_URL` |
| `vcs.ref.head.name`       | `VERCEL_GIT_COMMIT_REF`      | `BRANCH`         |
| `vcs.ref.head.revision`   | `VERCEL_GIT_COMMIT_SHA`      | `COMMIT_REF`     |
| `vcs.change.id`           | `VERCEL_GIT_PULL_REQUEST_ID` | `REVIEW_ID`      |

**Supported framework prefixes:**

The SDK enumerates the env vars above under every framework prefix the bundler exposes to the browser. On Vercel these prefixes are applied [automatically](https://vercel.com/docs/environment-variables/framework-environment-variables). On Netlify (and other CI/CD platforms that do not auto-prefix) you can expose the raw build env vars under your framework's prefix to get the same auto-detection — e.g. set `NEXT_PUBLIC_REPOSITORY_URL = $REPOSITORY_URL` in your Netlify build env, or the equivalent for your bundler.

| Framework                                | Prefix           |
| :--------------------------------------- | :--------------- |
| Next.js / Blitz.js                       | `NEXT_PUBLIC_`   |
| Nuxt 3                                   | `NUXT_PUBLIC_`   |
| Nuxt 2                                   | `NUXT_ENV_`      |
| Create React App                         | `REACT_APP_`     |
| Gatsby                                   | `GATSBY_`        |
| Vite / SvelteKit (v0) / SolidStart       | `VITE_`          |
| Astro / Hydrogen (v1) / modern SvelteKit | `PUBLIC_`        |
| Vue CLI                                  | `VUE_APP_`       |
| RedwoodJS                                | `REDWOOD_ENV_`   |
| Sanity Studio                            | `SANITY_STUDIO_` |

> **Bundler caveat for Vite-based setups:** Vite reads env vars via `import.meta.env.VITE_*` by default and does not substitute `process.env.VITE_*` in source code. The SDK relies on `process.env.VITE_*` literal accessors, so Vite users on Vercel get auto-detection (Vercel applies `VITE_` prefixing inside the build environment before Vite's substitution layer runs). Vite users on other platforms need to add a `define` entry or `process.env` polyfill to their `vite.config.ts` to substitute the relevant literals — or use the [`vcs`](#vcs-context) manual override.

**Detection precedence**, per attribute: `vcs` (manual override) → Vercel env var → Netlify env var → unset. Set [`vcs`](#vcs-context) to override any auto-detected value, or [`disableVcsDetection`](#vcs-context) to disable env-var reads entirely.

### Configuration Overview

#### General

- **Enabled Instrumentations**<br>
  key: `enabledInstrumentations`<br>
  type: `InstrumentationName[]`<br>
  optional: `true`<br>
  default: `undefined`<br>
  List of instrumentations to enable. Defaults to `undefined`, enabling all instrumentations except
  `@dash0/profiling` and `@dash0/resource-timing`.
  Supported values: `'@dash0/navigation' | '@dash0/web-vitals' | '@dash0/error' | '@dash0/fetch' | '@dash0/xhr' | '@dash0/session-recording' | '@dash0/frustration-signals' | '@dash0/profiling' | '@dash0/console' | '@dash0/resource-timing'`
  `'@dash0/profiling'` and `'@dash0/resource-timing'` are not part of the default: they only run when listed here.
  Please note that some dash0 features might not work as expected if instrumentations are disabled.

  Providing a list turns off every instrumentation left out of it. To enable `@dash0/resource-timing`, list it along
  with every other instrumentation you want. It is off by default because it emits one span per static asset. See
  [static asset instrumentation](#static-asset-instrumentation).

- **Ignore URLs**<br>
  key: `ignoreUrls`<br>
  type: `Array<string | RegExp>`<br>
  optional: `true`<br>
  default: `undefined`<br>
  URLs for which no data should be collected.
  A string matches any URL that contains it, anywhere and case-sensitive.
  Leading and trailing whitespace is removed from a string, and a string that is empty after that matches nothing.
  A regular expression matches the URL as `RegExp.test` does; use one to anchor, to ignore case or to match whitespace.
  Prefer strings where a substring is enough, as a string check stays fast on long URLs.
  A regular expression does not need `.*` at its start or end: `/\/callback/` matches the same URLs as
  `/.*\/callback.*/`.

  ```js
  ignoreUrls: [
    "/callback", // contains "/callback"
    /^https:\/\/[^/]+\/admin\//, // admin pages, on any host
  ];
  ```

  These patterns are evaluated against the document, XMLHttpRequest and fetch URLs, and against static asset URLs
  when `@dash0/resource-timing` is enabled.
  While the document URL matches, no page views, navigation timings, web vitals, errors or rage clicks are sent, and no session recording is started.
  Page views from `startView` and custom events from `sendEvent` are always sent.
  XMLHttpRequest and fetch requests made from an ignored page are still recorded, unless the request URL matches too.
  Signals sent from an ignored page have no `page.url.*` attributes, unless `startView` sets the URL explicitly.
  A page view has no `referrer` when the referrer matches.
  In error messages and stack traces, the page URL, the referrer, the URL the document was loaded with and the request URL are replaced with `REDACTED` when they match.
  Other URLs in these texts are not changed.

- ** URL Attribute Scrubber**<br>
  key: `urlAttributeScrubber`<br>
  type: `UrlAttributeScrubber`<br>
  optional: `true`<br>
  default: `(attributes) => attributes`
  Allows the application of a custom scrubbing function to url attributes before they are applied to signals.
  This is invoked for each url processed for inclusion in signal attributes. For example this applies both to
  `page.url.*`
  and `url.*` attribute namespaces.
  Sensitive parts of the url attributes should be replaced with `REDACTED`,
  avoid partially or fully dropping attributes to preserve telemetry quality.
  The scrubbed `url.full` value is also used where a url is reported as plain text: the navigation timing `name`, the
  page view `referrer`, HTTP request failure messages, and the page url inside error messages and stack traces. If the
  scrubber changes or removes any other url attribute but returns `url.full` unchanged, `url.full` is rebuilt from the
  scrubbed parts. In session replays, these urls pass this scrubber: the page url, the `href` and `xlink:href` of
  every `<a>` and `<area>`, the `src` of every `<iframe>`, the `href` of `<link rel="canonical">` and
  `<link rel="alternate">`, and the `content` of `<meta property="og:url">`. Other urls in replay data do not, such
  as image sources, `<form action>` and `<a ping>`.
  Note: basic auth credentials in urls are automatically redacted before this is invoked.

#### Website Details and Attributes

- **Service Name**<br>
  key: `serviceName`<br>
  type: `string`<br>
  optional: `false`<br>
  The logical name or your website, maps to
  the [service.name](https://opentelemetry.io/docs/specs/semconv/registry/attributes/service/#service-name) otel
  attribute.
- **Service Namespace**<br>
  key: `serviceNamespace`<br>
  type: `string`<br>
  optional: `true`<br>
  default: `undefined`<br>
  A namespace for `serviceName`, maps to
  the [service.namespace](https://opentelemetry.io/docs/specs/semconv/registry/attributes/service/#service-namespace) otel
  attribute.
- **Service Version**<br>
  key: `serviceVersion`<br>
  type: `string`<br>
  optional: `true`<br>
  default: `undefined`<br>
  The current version of your website, maps to
  the [service.version](https://opentelemetry.io/docs/specs/semconv/registry/attributes/service/#service-version) otel
  attribute.
- **Environment**<br>
  key: `environment`<br>
  type: `string`<br>
  optional: `true`<br>
  default: `undefined`<br>
  Name of the deployment environment, for example `staging`, or `production`. Maps to
  the [deployment.environment.name](https://opentelemetry.io/docs/specs/semconv/registry/attributes/deployment/#deployment-environment-name)
  otel attribute.
  This value is [auto detected](#configuration-auto-detection) in certain build environments.
- **Deployment Name**<br>
  key: `deploymentName`<br>
  type: `string`<br>
  optional: `true`<br>
  default: `undefined`<br>
  Name of the deployment, maps to
  the [deployment.name](https://opentelemetry.io/docs/specs/semconv/registry/attributes/deployment/#deployment-name)
  otel attribute.
  This value is [auto detected](#configuration-auto-detection) in certain build environments.
- **Deployment Id**<br>
  key: `deploymentId`<br>
  type: `string`<br>
  optional: `true`<br>
  default: `undefined`<br>
  Id of the deployment, maps to
  the [deployment.id](https://opentelemetry.io/docs/specs/semconv/registry/attributes/deployment/#deployment-id) otel
  attribute.
  This value is [auto detected](#configuration-auto-detection) in certain build environments.
- **Additional Signal Attributes**<br>
  key: `additionalSignalAttributes`<br>
  type: `Record<string, AttributeValueType | AnyValue>`<br>
  optional: `true`<br>
  default: `undefined`<br>
  Allows the configuration of additional attributes to be included with any transmitted event.
  See [AttributeValueType](https://github.com/dash0hq/dash0-sdk-web/blob/main/src/utils/otel/attributes.ts#L4)
  and [AnyValue](https://github.com/dash0hq/dash0-sdk-web/blob/main/types/otlp.d.ts#L3) for detailed types.

#### VCS context

The SDK auto-detects VCS (version control) context from the build environment and applies it as `vcs.*` resource attributes — see [Configuration auto-detection > VCS](#vcs-version-control-context) for the full list of detected attributes and supported framework prefixes.

- **Disable VCS Detection**<br>
  key: `disableVcsDetection`<br>
  type: `boolean`<br>
  optional: `true`<br>
  default: `false`<br>
  When `true`, the SDK does not read any build env vars to derive `vcs.*` attributes. Any values supplied via `vcs` are still applied — manual overrides always win.

- **VCS Manual Override**<br>
  key: `vcs`<br>
  type: `VcsAttributes`<br>
  optional: `true`<br>
  default: `undefined`<br>
  Manually specify VCS context. Each provided field overrides the auto-detected value for that attribute. Use this for platforms without supported auto-detection, or when the auto-detected values are wrong. Supported fields:
  - `providerName` — maps to `vcs.provider.name`
  - `ownerName` — maps to `vcs.owner.name`
  - `repositoryName` — maps to `vcs.repository.name`
  - `repositoryUrlFull` — maps to `vcs.repository.url.full`
  - `refHeadName` — maps to `vcs.ref.head.name` (branch or tag)
  - `refHeadRevision` — maps to `vcs.ref.head.revision` (commit SHA)
  - `changeId` — maps to `vcs.change.id` (PR / MR identifier)

#### Telemetry Transmission

- **Endpoint**<br>
  key: `endpoint`<br>
  type: `Endpoint | Endpoint[]`<br>
  optional: `false`<br>
  The OTLP to which the generated telemetry should be sent. Supports multiple endpoints in parallel if an array is
  provided.
- **Endpoint URL**<br>
  key: `endpoint.url`<br>
  type: `string`<br>
  optional: `false`<br>
  The OTLP HTTP URL of the endpoint, not including the `/v1/*` part of the path
- **Endpoint Auth Token**<br>
  key: `endpoint.authToken`<br>
  type: `string`<br>
  optional: `false`<br>
  The public token used for the endpoint. Will be placed into `Authorization: Bearer {auth_token}` header. Must be a
  public token, which starts with `dash0_pk_`. `init` removes leading and trailing whitespace first. With a secret
  token (`dash0_sk_`), `init` logs an error and the SDK does not start. With any other token, such as an older `auth_`
  token, the SDK starts and logs a warning; version 1.0 will refuse those too.
- **Endpoint Dataset**<br>
  key: `endpoint.dataset`<br>
  type: `string`<br>
  optional: `true`<br>
  Optionally specify what dataset should be placed into. Can also be configured within Dash0 through the auth token.
- **Enable Transport Compression**<br>
  key: `enableTransportCompression`<br>
  type: `boolean`<br>
  optional: `true`<br>
  Enables telemetry transport compression using gzip.
  EXPERIMENTAL - in rare cases causes Chrome to crash to use at your own risk.

#### Session Tracking

- **Session Sampling Rate**<br>
  key: `sessionSamplingRate`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `100`<br>
  The percentage of sessions for which telemetry data is recorded and transmitted.
  Must be a number between 0 and 100.

  - `0`: No sessions are recorded or transferred.
  - `100`: All sessions are recorded and transferred (default).
  - Any other value: That percentage of sessions are recorded and transferred.

  The sampling decision is deterministic per session ID, so a given session will always produce the same
  sampling outcome.

- **Session Inactivity Timeout**<br>
  key: `sessionInactivityTimeoutMillis`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `1800000` (30 minutes)<br>
  The session inactivity timeout. Session inactivity is the maximum allowed time to pass without user activity in any
  tab of the origin before the session is considered to be expired. User activity is a page load, input (clicks, taps,
  key presses and mouse wheel), or showing a tab. A tab that stays open starts a new session when the user returns to
  it after the timeout, without a page load. The maximum value is the maximum session duration of 24 hours.
- **Session Termination Timeout**<br>
  key: `sessionTerminationTimeoutMillis`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `21600000` (6 hours)<br>
  The default session termination timeout. Session termination is the maximum allowed time to pass since session start
  before the session is considered to be expired. It is checked on page loads and on user activity, so a tab that
  stays open starts a new session on the first activity after the timeout.
- **Storage Namespace**<br>
  key: `storageNamespace`<br>
  type: `string`<br>
  optional: `true`<br>
  default: `undefined`<br>
  Prefixes every key the SDK writes to `localStorage` and `sessionStorage`. For example, `storageNamespace: "docs"`
  stores the session under `docs:d0_session` instead of `d0_session`.

  Browser storage is shared by all pages of an origin, so two apps on different paths of one origin (for example
  `example.com/docs` and `example.com/shop`) share a session and a session recording by default, even when their
  `serviceName` values differ. Give each of them its own namespace to keep their sessions apart.

  Setting or changing the namespace starts a new session for visitors who already have one.

#### Error tracking

- **Ignore Error Messages**<br>
  key: `ignoreErrorMessages`<br>
  type: `Array<string | RegExp>`<br>
  optional: `true`<br>
  default: `undefined`<br>
  Error messages for which no data should be collected.
  A string matches any message that contains it, anywhere and case-sensitive.
  Leading and trailing whitespace is removed from a string, and a string that is empty after that matches nothing.
  A regular expression matches the message as `RegExp.test` does; use one to anchor, to ignore case or to match
  whitespace.

  ```js
  ignoreErrorMessages: [
    "ResizeObserver loop", // contains "ResizeObserver loop"
    /^Network request failed$/i, // exactly this message, in any case
  ];
  ```

- **Ignore Cross-Origin Script Errors**<br>
  key: `ignoreCrossOriginScriptErrors`<br>
  type: `boolean`<br>
  optional: `true`<br>
  default: `true`<br>
  Whether to drop the "Script error." that browsers report in place of an error thrown by a script they treat as
  cross-origin. It carries no message, stack or location. To see these errors in full instead, load the script with
  the `crossorigin` attribute and serve it with an `Access-Control-Allow-Origin` header.
- **Ignore Browser Extension Errors**<br>
  key: `ignoreBrowserExtensionErrors`<br>
  type: `boolean`<br>
  optional: `true`<br>
  default: `true`<br>
  Whether to drop errors whose stack frames with a URL all belong to a browser extension: `chrome-extension://`,
  `moz-extension://`, `ms-browser-extension://`, `safari-extension://`, `safari-web-extension://` or Safari's
  `webkit-masked-url://`. An error with any frame from the page is still reported, including a page error that
  passes through an extension's wrapper of `fetch` or `setTimeout`. Errors without a stack are always reported.
  Dropped errors are logged at the `debug` log level.
- **Wrap Event Handlers**<br>
  key: `wrapEventHandlers`<br>
  type: `boolean`<br>
  optional: `true`<br>
  default: `true`<br>
  Whether we should automatically wrap DOM event handlers added via addEventListener for improved uncaught error
  tracking.
  This results in improved uncaught error tracking for cross-origin errors,
  but may have adverse effects on website performance and stability.
- **Wrap Timers**<br>
  key: `wrapTimers`<br>
  type: `boolean`<br>
  optional: `true`<br>
  default: `true`<br>
  Whether we should automatically wrap timers added via setTimeout / setInterval for improved uncaught error tracking.
  This results in improved uncaught error tracking for cross-origin errors,
  but may have adverse effects on website performance and stability.

#### Console logs

The `@dash0/console` instrumentation sends messages logged through the browser console as `browser.console` events.
It is on by default and captures `console.warn` and `console.error`; list more methods in `consoleLogs.levels` to
capture all console output. The original console method is always called, so the browser's developer tools show every
message as before.

To turn console capture off, set `consoleLogs.levels` to an empty array. No console method is then wrapped:

```js
init({
  // ...
  consoleLogs: { levels: [] },
});
```

Leaving `@dash0/console` out of `enabledInstrumentations` turns it off as well, but that list replaces the default set,
so it must name every other instrumentation you want to keep.

Each event carries the formatted message as its body, a severity derived from the method (`debug` and `trace` are
`DEBUG`, `log` and `info` are `INFO`, `warn` is `WARN`, `error` is `ERROR`), the method in `dash0.web.console.method`,
and the same session, tab and page attributes as other events. When an argument is an `Error`, its type, message and
stack trace are added as `exception.*` attributes. `console.trace` adds the caller's stack trace as `code.stacktrace`.
Capturing a console error does not report a `browser.error`.

Messages are formatted the way browsers print them: `%s`, `%d`, `%i`, `%f`, `%o`, `%O` and `%c` are applied, and
objects are serialized as JSON, up to three levels deep and 50 entries per object or array. Like in developer tools,
getters are not run: they are written as `[Getter]`. URLs are scrubbed like in error messages (see
`urlAttributeScrubber` and `ignoreUrls`), and nothing is sent while the page URL matches `ignoreUrls`. Console messages
have their own rate limit of 50 messages per 10 seconds and 1000 per 10 minutes, so a page that logs heavily cannot
crowd out errors and requests. Messages dropped by `consoleLogs.ignoreMessages` do not count against it. Messages the
Dash0 SDK logs itself are never captured. A message logged while the SDK is sending data, for example by a `fetch`
wrapper that logs every request, does not cause a request of its own: it is sent together with the next data.

Console messages may contain personal data or secrets that the application logs. Use `consoleLogs.ignoreMessages` to
drop such messages, or keep the captured levels to the ones your application uses for actionable problems.

Only messages logged after `init` are captured. Because the console methods are wrapped, browser developer tools
show the Dash0 SDK as the source location of console messages.

- **Captured Levels**<br>
  key: `consoleLogs.levels`<br>
  type: `Array<'debug' | 'log' | 'info' | 'warn' | 'error' | 'trace'>`<br>
  optional: `true`<br>
  default: `['warn', 'error']`<br>
  The console methods whose messages are sent. Replaces the default rather than adding to it. An empty array turns
  console capture off.
- **Ignore Messages**<br>
  key: `consoleLogs.ignoreMessages`<br>
  type: `Array<RegExp>`<br>
  optional: `true`<br>
  default: `[]`<br>
  Messages matching any of these regular expressions are not sent. Matched against the formatted message.
- **Maximum Message Length**<br>
  key: `consoleLogs.maxMessageLength`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `4096`<br>
  The maximum length of a sent message, in characters. Longer messages are truncated.

#### HTTP request instrumentation

- **Propagators**<br>
  key: `propagators`<br>
  type: `PropagatorConfig[]`<br>
  optional: `true`<br>
  default: `undefined`<br>
  Configure trace context propagators for different URL patterns. Each propagator defines which header type to send for
  matching URLs.

  ```typescript
  type PropagatorConfig = {
    type: "traceparent" | "xray";
    match: Array<string | RegExp>;
  };
  ```

  A string in `match` matches any cross-origin URL that contains it, case-sensitive. Leading and trailing whitespace is
  removed, and an empty string matches nothing. A regular expression matches the URL as `RegExp.test` does.
  Include the scheme and the slash after the host in a string: `"https://api.example.com/"` does not match
  `https://api.example.com.evil.net/`, but `"api.example.com"` does, and that request then gets trace headers too.

  Example:

  ```js
  propagators: [
    // A string matches URLs that contain it
    { type: "traceparent", match: ["https://api.example.com/internal/"] },
    // A RegExp for patterns, here any amazonaws.com subdomain
    { type: "xray", match: [/^https:\/\/[^/]+\.amazonaws\.com\//] },
    // Multiple propagators can match the same URL to send both headers
    { type: "traceparent", match: ["https://api.example.com/both/"] },
    { type: "xray", match: ["https://api.example.com/both/"] },
  ];
  ```

  **Same-origin behavior**: All same-origin requests automatically get `traceparent` headers plus headers for ALL other
  configured propagator types, regardless of match patterns.

  **Cross-origin behavior**: When multiple propagators match the same cross-origin URL, both headers will be sent.
  Duplicate propagator types for the same URL are automatically deduplicated.

  NOTE: Any cross origin endpoints allowed via this option need to include the appropriate headers in the
  `Access-Control-Allow-Headers`
  response header (`traceparent` for W3C, `X-Amzn-Trace-Id` for X-Ray). Misconfiguration will cause request failures!

- **Propagate Trace Header Cors URLs** ⚠️ **DEPRECATED**<br>
  key: `propagateTraceHeadersCorsURLs`<br>
  type: `Array<string | RegExp>`<br>
  optional: `true`<br>
  default: `undefined`<br>
  **DEPRECATED: Use `propagators` instead.** URLs for which trace context headers should be sent across origins by http
  client instrumentations. Strings and regular expressions match as in `propagators`.
  NOTE: Any cross origin endpoints allowed via this option need to include `traceparent` in the
  `Access-Control-Allow-Headers`
  response header. Misconfiguration will cause request failures!
- **Max Wait For Resource Timings**<br>
  key: `maxWaitForResourceTimingsMillis`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `10000`<br>
  How long to wait after an XMLHttpRequest or fetch request has finished for the retrieval of resource timing data.
  Performance timeline events are placed on the low priority task queue and therefore high values might be necessary.
- **Max Tolerance For Resource Timings**<br>
  key: `maxToleranceForResourceTimingsMillis`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `50`<br>
  The number of milliseconds of tolerance between resolution of a http request promise and the end time of
  performanceEntries
  applied when matching a request to its respective performance entry. A higher value might increase match frequency at
  the cost of potential incorrect matches. Matching is performed based on request timing and url.
- **Headers to Capture**<br>
  key: `headersToCapture`<br>
  type: `Array<RegExp>`<br>
  optional: `true`<br>
  default: `undefined`<br>
  A set of regular expressions that will be matched against the HTTP request and response headers of requests made via
  the `XMLHttpRequest` and `fetch` instrumentations. Matching headers are transferred as span attributes
  (`http.request.header.<name>` and `http.response.header.<name>`).
  Matching is performed against the lowercased header name, so make sure your regular expressions match lowercase names
  (e.g. `/^x-my-header$/` instead of `/^X-My-Header$/`).

  NOTE: For cross-origin requests, browsers only expose response headers that the server lists in its
  `Access-Control-Expose-Headers` response header (besides the CORS-safelisted ones). Response headers that are not
  exposed this way are silently omitted from the span — the browser hides them without any error or log entry.

Both the `fetch` and `XMLHttpRequest` instrumentations report request outcomes on the span as follows:

**Responses**: `http.response.status_code` is always set when a response was received. Status codes 200-399 leave the
span status unset; all other status codes set the span status to error. For `fetch`, a response with status `0`
(e.g. an opaque response) additionally sets `error.type` to the response type.

**Errors and timeouts**: A failed `fetch` (rejected promise) sets the span status to error, records an `exception`
span event, and sets `error.type` to the exception name (typically `TypeError`); no `http.response.status_code` is
set. A failed `XMLHttpRequest` behaves the same, with `error.type` set to `error` for network errors and `timeout`
when `xhr.timeout` elapses (including synchronous requests, where `send()` throws).

**Cancellations**: Aborted requests (via `AbortController` for `fetch`, or `xhr.abort()`) are considered benign: the
span gets `dash0.web.request.cancelled` set to `true`, the span status stays unset, and no `error.type` or exception
event is recorded. If the response headers had already arrived (e.g. the request was aborted while the body was being
read), `http.response.status_code` is present as well. Note that `AbortSignal.timeout()` surfaces as a cancellation
for `fetch`, while an `XMLHttpRequest` timeout is an error — this asymmetry is inherent to the two APIs.

#### Page view instrumentation

- **Provide Page Metadata**<br>
  key: `pageViewInstrumentation.generateMetadata`<br>
  type: `(url: URL) => PageViewMeta | undefined`<br>
  optional: `true`<br>
  default: `undefined`<br>
  Allows websites to dynamically provide page metadata based on the current url. Metadata may include the page title
  and a set of attributes. See [PageViewMeta](https://github.com/dash0hq/dash0-sdk-web/blob/main/src/vars.ts#L25) for
  detailed type information.
- **Track Virtual Page Views**<br>
  key: `pageViewInstrumentation.trackVirtualPageViews`<br>
  type: `boolean`<br>
  optional: `true`<br>
  default: `true`<br>
  Whether the sdk should track virtual page views by instrumenting the history api.
  Only relevant for websites utilizing virtual navigation.
- **Track Url Part Changes**<br>
  key: `pageViewInstrumentation.includeParts`<br>
  type: `Array<"HASH" | "SEARCH">`<br>
  optional: `true`<br>
  default: `[]`<br>
  Additionally generate virtual page views when these url parts change.
  - "HASH" changes to the urls hash / fragment
  - "SEARCH" changes to the urls search / query parameters

#### Session replay

Session replay captures a replay of the user's session with [rrweb](https://github.com/rrweb-io/rrweb) and
transmits it as `browser.session_recording` log records. Every record of one recording shares a trace ID that
embeds the session ID, so a replay can be opened from any span or log of that session.

The recorder ships as a separate bundle, `@dash0/sdk-web/session-recording`, so websites that do not use session
replay do not pay for it. See [Setup](./setup.md#session-replay) for how to load it. All options below live
under the `sessionRecording` key of the `init` options.

By default, the value of every visible input, textarea and select is replaced with asterisks before it leaves the
browser. Page text is captured, and so are element attributes: `<input type="hidden">` values, `<meta content>`,
`data-*` attributes and `value=` set in markup are not masked. Add the class `dash0-mask` to an element to mask its
text, or `dash0-block` to leave it out of the recording entirely (for example `blockSelector: 'input[type=hidden]'`
to drop hidden inputs). Set `maskTextSelector` to `"*"` to mask all text on the page. Where text is masked, the
`title`, `placeholder` and `alt` attributes and the labels of `<input type="submit">`, `<input type="button">` and
`<input type="reset">` are masked too (see `maskAttributes`). The page url, link and iframe urls, and the canonical
and `og:url` copies of the page url pass `urlAttributeScrubber`.

- **Recorder**<br>
  key: `sessionRecording.recorder`<br>
  type: `SessionRecorder`<br>
  optional: `true`<br>
  default: `undefined`<br>
  The recorder to use. Pass `recorder` from `@dash0/sdk-web/session-recording`. When omitted, recording starts as
  soon as a recorder is registered through `startSessionRecording(recorder)` or through the
  `dash0-session-recording.iife.js` script.
- **Sampling Rate**<br>
  key: `sessionRecording.samplingRate`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `100`<br>
  The percentage of sessions for which a recording is captured, between 0 and 100. The decision is deterministic
  per session ID and uses the same hash as `sessionSamplingRate`, so recorded sessions are always a subset of the
  sessions for which telemetry is transmitted.
- **Mask All Inputs**<br>
  key: `sessionRecording.maskAllInputs`<br>
  type: `boolean`<br>
  optional: `true`<br>
  default: `true`<br>
  Replace the value of every visible input, textarea and select with asterisks. `<input type="hidden">` values
  are element attributes and are not masked; use `blockSelector` for those. Set to `false` only when no form on
  the page accepts sensitive data.
- **Mask Text Selector**<br>
  key: `sessionRecording.maskTextSelector`<br>
  type: `string`<br>
  optional: `true`<br>
  default: `undefined`<br>
  CSS selector for elements whose text content must be masked. Use `"*"` to mask all text on the page.
- **Mask Text Class**<br>
  key: `sessionRecording.maskTextClass`<br>
  type: `string | RegExp`<br>
  optional: `true`<br>
  default: `"dash0-mask"`<br>
  Elements with this class have their text content masked.
- **Mask Attributes**<br>
  key: `sessionRecording.maskAttributes`<br>
  type: `string[]`<br>
  optional: `true`<br>
  default: `["title", "placeholder", "alt"]`<br>
  Attributes whose values are masked on every element whose text is masked by `maskTextSelector` or
  `maskTextClass`, including elements inside a masked element. With `maskTextSelector: "*"`, they are masked on
  every element. The value of `<input type="submit">`, `<input type="button">` and `<input type="reset">` is masked
  on those elements too, because it is the button's label. Values are masked with `maskTextFn` when set; otherwise
  each non-whitespace character becomes `*`. Add attributes such as `aria-label` or `href` to mask them as well, or
  pass `[]` to record all attributes unmasked.
- **Block Class**<br>
  key: `sessionRecording.blockClass`<br>
  type: `string | RegExp`<br>
  optional: `true`<br>
  default: `"dash0-block"`<br>
  Elements with this class are not recorded. The replay shows a placeholder with the same dimensions.
- **Block Selector**<br>
  key: `sessionRecording.blockSelector`<br>
  type: `string`<br>
  optional: `true`<br>
  default: `undefined`<br>
  CSS selector for elements that are not recorded.
- **Mask Input Function**<br>
  key: `sessionRecording.maskInputFn`<br>
  type: `(text: string, element: HTMLElement | null) => string`<br>
  optional: `true`<br>
  default: `undefined`<br>
  Custom function to mask input values. Receives the raw value and the element and returns the masked value.
- **Mask Text Function**<br>
  key: `sessionRecording.maskTextFn`<br>
  type: `(text: string, element: HTMLElement | null) => string`<br>
  optional: `true`<br>
  default: `undefined`<br>
  Custom function to mask text nodes. Receives the raw text and the parent element and returns the masked text.
  Also masks the attributes listed in `maskAttributes`, receiving the attribute value and its element.
- **Record Canvas**<br>
  key: `sessionRecording.recordCanvas`<br>
  type: `boolean`<br>
  optional: `true`<br>
  default: `false`<br>
  Record the content of canvas elements. This is expensive.
- **Collect Fonts**<br>
  key: `sessionRecording.collectFonts`<br>
  type: `boolean`<br>
  optional: `true`<br>
  default: `false`<br>
  Collect fonts so the replay renders with the same typefaces. Adds payload size.
- **Chunk Max Bytes**<br>
  key: `sessionRecording.chunkMaxBytes`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `48000`<br>
  The maximum serialized size of one chunk. When buffered events reach this size, a chunk is transmitted. A single
  rrweb event larger than this, typically a full snapshot, is transmitted on its own.
- **Chunk Max Millis**<br>
  key: `sessionRecording.chunkMaxMillis`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `5000`<br>
  The maximum time buffered events wait before they are transmitted as a chunk.
- **Checkout Interval**<br>
  key: `sessionRecording.checkoutEveryNms`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `300000`<br>
  How often the recorder takes a new full snapshot of the DOM, in milliseconds. A replay can start from any chunk
  that contains a full snapshot.

Session replay can be disabled without removing the recorder bundle by leaving `@dash0/session-recording` out of
`enabledInstrumentations`.

#### Frustration signals

The `@dash0/frustration-signals` instrumentation watches user interaction for signs of frustration. It currently
detects rage clicks: a burst of clicks in the same place, which usually means a control did not respond the way the
user expected.

**Clicks are only observed while session replay is recording.** Detection starts and stops with the recording,
which itself follows document visibility, so a rage click always comes with the replay that shows it. This
instrumentation therefore does nothing unless `@dash0/session-recording` is enabled and a recorder is registered —
see [session replay](./setup.md#session-replay). A burst that is still open when a recording ends is reported at that point.

Each detected burst is emitted as a `browser.rage_click` event once the burst ends, carrying the number of clicks,
its duration, a CSS selector and the visible label of the clicked element, the click coordinates, and the
`dash0.session_recording.id` of the recording it happened in, which lets Dash0 open the replay at that moment. The
element label is omitted whenever it could carry user data — the element is masked or blocked by the session
replay configuration (`sessionRecording.maskTextClass`, `maskTextSelector`, `blockClass`, `blockSelector`), or it
is a field the user types into. Only trusted primary-button clicks are considered, so clicks synthesized by scripts
are ignored.

- **Minimum Clicks**<br>
  key: `frustrationSignals.rageClick.minClicks`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `3`<br>
  How many clicks in the same place constitute a rage click.
- **Click Window**<br>
  key: `frustrationSignals.rageClick.windowMillis`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `1000`<br>
  The maximum time allowed between two consecutive clicks for them to belong to the same burst. A burst is reported
  once this long has passed without another click.
- **Click Radius**<br>
  key: `frustrationSignals.rageClick.radiusPixels`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `30`<br>
  How far apart, in CSS pixels, two clicks may be and still count as the same spot. Only applies to clicks that did
  not land on the same element; clicks on one element always belong together.

#### Static asset instrumentation

The `@dash0/resource-timing` instrumentation captures the static assets the browser loads for a page — scripts,
stylesheets, images, fonts, media, iframes — and emits one span per asset, derived from the browser's
[Resource Timing](https://developer.mozilla.org/en-US/docs/Web/API/Performance_API/Resource_timing) entries. Each span
carries the asset's start time and duration, so a page's assets form a load waterfall in the order the browser
actually fetched them, with the network phases of each asset recorded as span events.

`fetch` and `XMLHttpRequest` calls are never captured here. They have their own instrumentations, which see request
and response detail that resource timing cannot.

**This instrumentation is opt-in.** Like `@dash0/profiling`, it is not enabled by an unset
`enabledInstrumentations`; it has to be listed explicitly. Remember that naming any instrumentation turns off every
one you leave out, so list everything you want — including `@dash0/session-recording`,
`@dash0/frustration-signals` and `@dash0/console` if you use them:

```js
init({
  serviceName: "my-website",
  endpoint: { url: "...", authToken: "..." },
  enabledInstrumentations: [
    "@dash0/navigation",
    "@dash0/web-vitals",
    "@dash0/error",
    "@dash0/fetch",
    "@dash0/xhr",
    "@dash0/session-recording",
    "@dash0/frustration-signals",
    "@dash0/console",
    "@dash0/resource-timing",
  ],
});
```

A content-heavy page can reference several hundred assets, all resolving within the first few seconds of the page
load, so this instrumentation can multiply the number of spans a site produces. `maxSpansPerPageLoad` bounds what any
one page view contributes, and defaults to 1000 — high enough that a page view normally reports its assets in full.
Lower it if you would rather trade completeness for volume. The budget is reset by each page view, including virtual
ones, so a single-page app keeps reporting assets as the user navigates. The SDK also charges these spans against a
transmission budget of their own, so a burst of assets cannot crowd out errors, HTTP spans or web vitals.

**This instrumentation raises `performance.setResourceTimingBufferSize()` to 1000** when it starts. The browser's
default of 250 entries is exhausted by an asset-heavy page before `init()` runs, which loses exactly the entries at
the beginning of the waterfall. This is a page-wide setting: if something else in your application sets a larger
buffer, enable this instrumentation before it, or raise the value again afterwards.

The buffer size and `maxSpansPerPageLoad` default to the same number, but they are not the same limit. The buffer
bounds how many entries the browser keeps for the replay of assets loaded before `init()`; the cap bounds how many
spans are emitted. Once the observer is attached it receives every further entry whether the buffer is full or not,
so the cap, not the buffer, is what limits a long-running single-page app.

`fetch` and `XMLHttpRequest` are not the only initiator types excluded — `beacon` and `ping` are too. Both are POSTs
rather than asset loads, and resource timing gives no way to record them as anything but a GET.

**Cross-origin assets need `Timing-Allow-Origin`.** Without that response header the browser exposes only the start
time, the duration and `fetchStart`/`responseEnd` for a cross-origin asset. The span is still emitted and still sits
correctly in the waterfall, but the DNS, connect and request phases are reported as `0` by the browser and are
omitted rather than recorded as instant, and the size attributes are absent. Add
`Timing-Allow-Origin: <your-origin>` on your CDN or third-party responses to get the full breakdown.

Assets matched by [`ignoreUrls`](#general), `data:` URLs, and the SDK's own requests to the configured telemetry
endpoints are never captured.

- **Initiator Types**<br>
  key: `resourceTiming.initiatorTypes`<br>
  type: `string[]`<br>
  optional: `true`<br>
  default: `undefined`<br>
  Restricts capture to these `initiatorType` values, for example `["script", "css", "img"]`. When unset every
  initiator type is captured except `fetch` and `xmlhttprequest`. Left unset by default on purpose: the set of
  initiator types browsers report is not fixed, so a default allow list would silently drop resource kinds added to
  the platform later.
- **Maximum Spans Per Page Load**<br>
  key: `resourceTiming.maxSpansPerPageLoad`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `1000`<br>
  The maximum number of static-asset spans to emit for a single page view. Defaults to the size of the resource
  timing buffer the SDK requests, so a page view reports every asset the browser recorded for it unless you lower
  this. The budget is reset by every page view, including the virtual ones a single-page app produces. Reaching the
  cap is reported through the SDK's debug log, so a truncated waterfall is not mistaken for a complete one.

#### Profiling

The `@dash0/profiling` instrumentation samples the JavaScript call stack with the
[JS Self-Profiling API](https://wicg.github.io/js-self-profiling/) and sends the samples as OTLP profiles to
`<endpoint>/v1development/profiles`. They appear in Dash0 under Telemetry > Profiling, with the same resource as
the website's other telemetry. The API exists in Chromium-based browsers only. Other browsers send nothing.

Profiling is off by default. It runs only when all of these hold:

- `@dash0/profiling` is listed in `enabledInstrumentations`.
- The session is sampled by `sessionSamplingRate`, and then by `profiling.sampleRate`.
- The page is served with the `Document-Policy: js-profiling` response header.

The profiler runs in chunks. Each chunk is sent when it ends, on every page view, when the tab is hidden, and when
the page is unloaded, so one chunk covers one page. Profiling pauses while the tab is hidden. Each profile carries
the same attributes as web events, such as `session.id` and `page.url.*` (after `urlAttributeScrubber`), and every
frame carries `profile.frame.type=v8js`. Every frame from a script also carries the script url as `url.full`, after
`urlAttributeScrubber`, so Dash0 can find the source map uploaded for that script.
Samples taken while no JavaScript ran are counted in `dash0.profiling.idle_sample_count` and not sent.
Chrome adds extra samples in bursts, for example during a page load. The SDK keeps at most one sample per half
sampling interval and counts the rest in `dash0.profiling.burst_sample_count`.

When the browser refuses to start the profiler, the SDK sends one `browser.profiling_unavailable` event per page
load. Its body holds a `reason`:

- `document_policy`: the page was served without `Document-Policy: js-profiling`.
- `start_failed`: the profiler failed to start for another reason.

Every public token can send profiles, so profiling needs no extra token setup.

Scripts from another origin only show up in profiles when they are loaded with CORS: add
`crossorigin="anonymous"` to the `<script>` tag and serve the script with an `Access-Control-Allow-Origin` header.
Without CORS the browser leaves their frames out of the samples.

Function names, files, lines and columns are sent as the browser reports them. Dash0 maps minified frames back to
your source code the same way it does for error stack traces: it downloads each script and the source map named in
its `//# sourceMappingURL` comment. The source map has to be reachable from Dash0, either public or behind the
credentials of a source map integration. Anonymous functions stay `(anonymous)`, with their original file and line.

- **Sampling Rate**<br>
  key: `profiling.sampleRate`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `10`<br>
  The percentage of sessions that are profiled, between 0 and 100. The decision is deterministic per session ID
  and uses the same hash as `sessionSamplingRate`, so profiled sessions are always a subset of the sessions for
  which telemetry is transmitted. `sessionRecording.samplingRate` uses the same hash too, so while this rate is not
  above it, every profiled session also has a session replay. Set it to `100` to profile every recorded session.
- **Sample Interval**<br>
  key: `profiling.sampleIntervalMs`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `10`<br>
  The requested time between two samples, in milliseconds. Browsers may sample less often; the profile records the
  interval the browser used.
- **Chunk Duration**<br>
  key: `profiling.chunkDurationMs`<br>
  type: `number`<br>
  optional: `true`<br>
  default: `15000`<br>
  How long one profile covers before it is sent and a new one starts.
