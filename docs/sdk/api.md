# API

The Dash0 Web SDK provides several API functions to help you customize telemetry collection and add contextual
information to your signals.

### Signal attributes

Functions for managing custom attributes that are included with all signals.

#### `addSignalAttribute(name, value)`

Adds a signal attribute to be transmitted with every signal.

**Parameters:**

- `name` (string): The attribute name
- `value` (AttributeValueType | AnyValue): The attribute value

**Example:**

```js
// Module
import { addSignalAttribute } from "@dash0/sdk-web";

addSignalAttribute("environment", "production");
addSignalAttribute("version", "1.2.3");

// Script
dash0("addSignalAttribute", "environment", "production");
```

**Note:** If you need to ensure attributes are included with signals transmitted on initial page load, use the
`additionalSignalAttributes` property in the `init()` call instead.

#### `removeSignalAttribute(name)`

Removes a previously added signal attribute.

**Parameters:**

- `name` (string): The attribute name to remove

**Example:**

```js
// Module
import { removeSignalAttribute } from "@dash0/sdk-web";

removeSignalAttribute("environment");

// Script
dash0("removeSignalAttribute", "environment");
```

### User identification

#### `identify(id, opts)`

Associates user information with telemetry signals.
See [OTEL User Attributes](https://opentelemetry.io/docs/specs/semconv/registry/attributes/user/) for the matching
attributes

**Parameters:**

- `id` (string, optional): User identifier
- `opts` (object, optional): Additional user information
  - `name` (string, optional): Short name or login/username of the user
  - `fullName` (string, optional): User's full name
  - `email` (string, optional): User email address
  - `hash` (string, optional): Unique user hash to correlate information for a user in anonymized form.
  - `roles` (string[], optional): User roles

**Example:**

```js
// Module
import { identify } from "@dash0/sdk-web";

identify("user123", {
  name: "johndoe",
  fullName: "John Doe",
  email: "john@example.com",
  roles: ["admin", "user"],
});

// Script
dash0("identify", "user123", { name: "johndoe" });
```

### Custom Events

#### `sendEvent(name, opts)`

Sends a custom event with optional data and attributes.
Event name cannot be one of the event names internally used by the Dash0 Web SDK.
See [Event Names](https://github.com/dash0hq/dash0-sdk-web/blob/main/src/semantic-conventions.ts#L50)

**Parameters:**

- `name` (string): Event name
- `opts` (object, optional): Event options
  - `title` (string, optional): Human readable title for the event. Should summarize the event in a single short
    sentence.
  - `timestamp` (number | Date, optional): Event timestamp
  - `data` (AttributeValueType | AnyValue, optional): Event data
  - `attributes` (Record<string, AttributeValueType | AnyValue>, optional): Event attributes
  - `severity` (LOG_SEVERITY_TEXT, optional): Log severity level

**Example:**

```js
// Module
import { sendEvent } from "@dash0/sdk-web";

sendEvent("user_action", {
  data: "button_clicked",
  attributes: {
    buttonId: "submit-form",
    page: "/checkout",
  },
  severity: "INFO",
});

// Script
dash0("sendEvent", "user_action", { data: "button_clicked", severity: "INFO" });
```

### Page Views

#### `startView(name, opts)`

Manually records a page view. Side-effect free: this never calls `history.pushState` /
`history.replaceState` and never mutates `location`. Use this for single-page applications that
own their own router and cannot let the SDK touch navigation state — for example, an Electron
app that serves the whole application from one root URL, where automatic page-view tracking
would report every screen as `/`.

The emitted page view is indistinguishable from an automatic virtual page view downstream (same
`browser.page_view` event, same `type` value), with two differences: it is never accompanied by
a `change_state` value, since no history mutation occurred, and the `pageViewInstrumentation`'s
`generateMetadata` callback is not invoked for manual views — supply title and attributes
directly via the options object instead.

**Parameters:**

- `name` (string): The name of the view, e.g. `/settings`. Transmitted as the page view's title.
- `opts` (object, optional): Additional page view details:
  - `url` (string, optional): Overrides the url reflected in `page.url.*` attributes for this
    view. Accepts an absolute or relative url; relative urls are resolved against the current
    `location.href`. Falls back to the real `location.href` if omitted or invalid. Display-only —
    never navigates or mutates history/location.
  - `attributes` (Record<string, AttributeValueType | AnyValue>, optional): Additional attributes
    to include with the page view. Added after the SDK-generated attributes, so they can
    override them.

**Example:**

```js
// Module
import { startView } from "@dash0/sdk-web";

startView("/settings", {
  attributes: {
    "app.screen": "settings",
  },
});

startView("/checkout");

// Script
dash0("startView", "/settings", { attributes: { "app.screen": "settings" } });
```

### Error Reporting

#### `reportError(error, opts)`

Manually reports an error to be tracked in telemetry.

**Parameters:**

- `error` (string | ErrorLike): Error message or error object
- `opts` (object, optional): Error reporting options
  - `componentStack` (string | null | undefined, optional): Component stack trace for React errors
  - `attributes` (Record<string, AttributeValueType | AnyValue>, optional): Additional attributes to include with the
    error report

**Example:**

```js
// Module
import { reportError } from "@dash0/sdk-web";

// Report a string error
reportError("Something went wrong in user flow");

// Report an Error object
try {
  // Some operation
} catch (error) {
  reportError(error);
}

reportError(error, {
  // Report with component stack (useful for React)
  componentStack: getComponentStack(),
  // Additional attributes
  attributes: {
    "user.id": "user123",
  },
});

// Script
dash0("reportError", "Something went wrong in user flow");
```

### Session Management

#### `terminateSession()`

Manually terminates the current user session. A new session starts on the next page load, or on the next user
activity in any open tab, whichever comes first.

**Example:**

```js
// Module
import { terminateSession } from "@dash0/sdk-web";

// Terminate session on user logout
function handleLogout() {
  terminateSession();
  // Additional logout logic
}

// Script
dash0("terminateSession");
```

**Note:** Sessions are automatically managed by the Dash0 Web SDK based on inactivity and termination timeouts
configured during initialization. Manual termination is typically only needed for explicit user logout scenarios.

### Session Replay

#### `startSessionRecording(recorder)`

Starts session replay, which records the session with [rrweb](https://github.com/rrweb-io/rrweb). The recording is transmitted as
`browser.session_recording` log records. All records of one recording share a trace ID that embeds the session ID.
See [Session replay configuration](./configuration.md#session-replay) for privacy and chunking options.

The recorder lives in the separate `@dash0/sdk-web/session-recording` bundle. Passing it to `init` through
`sessionRecording.recorder` is equivalent to calling this function. It is safe to call this before `init`; the
recorder is kept and recording starts once the SDK is initialized with a sampled session. If the page loads more than
one [copy of the SDK](./setup.md), a call made before any copy initializes is lost when a different copy initializes first.

**Parameters:**

- `recorder` (SessionRecorder, optional): `recorder` from `@dash0/sdk-web/session-recording`. When omitted, the
  SDK uses `window.dash0Recorder`, which the `dash0-session-recording.iife.js` script sets. Calls without a usable
  recorder are ignored.

**Example:**

```js
// Module
import { init, startSessionRecording } from "@dash0/sdk-web";
import { recorder } from "@dash0/sdk-web/session-recording";

init({ serviceName: "my-website", endpoint: { url: "...", authToken: "..." } });
startSessionRecording(recorder);

// Script: dash0-session-recording.iife.js calls this for you. Call it yourself only after stopSessionRecording.
dash0("startSessionRecording");
```

#### `stopSessionRecording()`

Stops the running recording and transmits buffered events. A no-op when no recording is running.

**Example:**

```js
// Module
import { stopSessionRecording } from "@dash0/sdk-web";

stopSessionRecording();

// Script
dash0("stopSessionRecording");
```

### Trace Context

#### `setParentTraceContext(traceparent)`

Makes every fetch and XHR span that starts afterwards join an outside trace, and every static asset span when
`@dash0/resource-timing` is enabled. Each span takes the trace id of the given
W3C `traceparent` and uses its span id as parent, until the context is cleared with `undefined` or `null`. The request's
own `traceparent` header then names the browser span, so backend spans join the same trace, when a configured propagator
matches the request URL. This API does not enable header propagation or override sampling and URL ignore rules. It can
connect a page in a native app's web view or another traced flow to its caller's trace.

An invalid `traceparent`, including an empty string or a value that is not a string, is ignored and leaves the current
parent unchanged. Only `undefined` and `null` clear the context. Accepted values use version `00`, lowercase hexadecimal
non-zero trace and span ids, and exactly two lowercase hexadecimal flag digits. Surrounding whitespace is accepted.
Incoming flags are not inherited: the SDK keeps its existing sampling behavior and emits `01` in outgoing `traceparent`
headers.

**Parameters:**

- `traceparent` (string | null | undefined): A W3C `traceparent` value, or `undefined` or `null` to clear it.

**Example:**

```js
import { setParentTraceContext } from "@dash0/sdk-web";

setParentTraceContext("00-4bf92f3577b34da6a3ce929d0e0e4736-a1b2c3d4e5f6a7b8-01");
await fetch("/api/cart");
setParentTraceContext(undefined);

dash0("setParentTraceContext", "00-4bf92f3577b34da6a3ce929d0e0e4736-a1b2c3d4e5f6a7b8-01");
```

**Note:** The parent is read when a span starts. A request still in flight when the context changes keeps the parent it
started with. Fetch reads it during `fetch()` and XHR during `send()`, not `open()`. The setting applies to subsequent
HTTP spans in this SDK instance until replaced or cleared. Each SDK instance holds its own parent: a full page load
starts without one, and so does an SDK running in an iframe. A client-side route change keeps it. It does not reparent
page views, web vitals, or other log events, and it does not provide async-local context isolation for concurrent
callers.

Spans in an adopted trace use that trace's id instead of one the SDK generates for the session, so backend spans under
these requests are not linked to the browser session.

#### `setTraceIdPrefix(prefix)`

Makes every fetch and XHR span that starts afterwards begin a trace whose id starts with the given prefix, and every
static asset span when `@dash0/resource-timing` is enabled, until the prefix is cleared with `undefined` or `null`. The
rest of the 16-byte trace id is random, so a longer prefix leaves fewer random bits and makes two traces with the same
id more likely. A caller can then recognize
its traces by the prefix without passing a parent. A parent set with `setParentTraceContext` takes precedence.

The prefix is 4 to 24 lowercase hexadecimal characters (2 to 12 bytes), must not be all zeros, and must not start with
`d042`, which marks the trace ids the SDK generates for the session. Surrounding whitespace is accepted. An invalid
value is ignored and leaves the current prefix unchanged.

**Parameters:**

- `prefix` (string | null | undefined): The trace id prefix, or `undefined` or `null` to clear it.

**Example:**

```js
import { setTraceIdPrefix } from "@dash0/sdk-web";

setTraceIdPrefix("0123456789ab");
await fetch("/api/cart");
setTraceIdPrefix(undefined);

dash0("setTraceIdPrefix", "0123456789ab");
```

**Note:** The prefix is read when a span starts, like the parent. Trace ids with a prefix do not carry the session id,
so backend spans under these requests are not linked to the browser session. Page views, web vitals, other log events
and session replay keep their trace ids.

### Internal Telemetry

#### `setActiveLogLevel(logLevel)`

Changes the active log level of this SDK. Defaults to `warn`.

**Example:**

```js
// Module
import { setActiveLogLevel } from "@dash0/sdk-web";

setActiveLogLevel("debug");

// Script
dash0("setActiveLogLevel", "debug");
```
