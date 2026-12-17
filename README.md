# Dash0 Web SDK

This SDK enables users of Dash0's web monitoring features to instrument a website or single-page-application to capture
and transmit telemetry to Dash0.

Features include:

- Page view instrumentation
- Navigation timing instrumentation
- HTTP request instrumentation (fetch and XMLHttpRequest)
- Error tracking
- Console log capture (`console.warn` and `console.error` by default)
- Session replay with [rrweb](https://github.com/rrweb-io/rrweb), shipped as an optional separate bundle (see [Setup](docs/sdk/setup.md#session-replay))

## Getting started

### Prerequisites

To setup the web sdk you'll need the following:

1. Log in to your desired Dash0 account. You can [sign up here](https://www.dash0.com/sign-up)

2. Retrieve the following information from your Dash0 account:

   - The OTLP via HTTP `endpoint` URL for your Dash0 region ([Dash0 link](https://app.dash0.com/settings/endpoints))

   - A public token for the `authToken` ([Dash0 link](https://app.dash0.com/settings/auth-tokens), [docs](https://www.dash0.com/docs/dash0/miscellaneous/glossary/auth-tokens))
     - Anyone who opens your website can read this token. A public token starts with `dash0_pk_` and can only send
       website telemetry, so it is safe to publish. The SDK refuses to start with a secret token (`dash0_sk_`) and
       warns about any other token. See [Switching to a public token](#switching-to-a-public-token).
     - Use a separate public token for each website, and restrict it to the dataset you want to send website
       monitoring data to.

### Installation steps

1. Add the SDK to your dependencies

```sh
# npm
npm install @dash0/sdk-web
# yarn
yarn add @dash0/sdk-web
# pnpm
pnpm install @dash0/sdk-web
```

2. Initialize the SDK in your code: you'll need to call the `init` function at a convenient time in your applications lifecycle.
   Ideally this should happen as early as possible in the web page initialization, as most instrumentations shipped by the SDK can only observe events after init has been called.

```ts
import { init } from "@dash0/sdk-web";

init({
  serviceName: "my-website",
  endpoint: {
    // Replace this with the endpoint URL for your Dash0 region, that you retrieved earlier in "prerequisites"
    url: "{OTLP via HTTP endpoint}",
    // Replace this with the public token (starts with "dash0_pk_") you retrieved earlier in "prerequisites"
    // Ideally, you will inject the value at build time in order not commit the token to git,
    // even if its effectively public in the HTML you ship to the end user's browser
    authToken: "{authToken}",
  },
});
```

> [!IMPORTANT]
> To correlate frontend requests with a backend on a **different origin**, you must configure **propagators** — see
> [Propagators Configuration](./docs/sdk/configuration.md#propagators-configuration-recommended) (recommended over the
> deprecated legacy `propagateTraceHeadersCorsURLs` option). Same-origin requests are propagated automatically.

#### Session Sampling

You can control the percentage of user sessions that produce telemetry by setting `sessionSamplingRate` (0–100, default 100):

```ts
init({
  serviceName: "my-website",
  endpoint: { url: "{OTLP via HTTP endpoint}", authToken: "{authToken}" },
  sessionSamplingRate: 50, // Only 50% of sessions will be recorded
});
```

For more detailed instructions, refer to [`INSTALL.md`](./INSTALL.md).

## Switching to a public token

A public token starts with `dash0_pk_` and can only send website telemetry (web events, session replays and profiles).
It never works for the Dash0 API, and nobody can give it more permissions later. Anyone who opens your website can
read the token the SDK uses, so only a public token belongs there.

How `init` handles the `authToken` of each endpoint:

- A public token (`dash0_pk_`): the SDK starts.
- A secret token (`dash0_sk_`): `init` logs an error to the browser console and the SDK does not start. It sends no
  telemetry and installs no instrumentation.
- Any other token, such as an older auth token (`auth_`): the SDK starts and logs a warning to the browser console.
  Version 1.0 of the SDK will refuse these tokens too, so switch to a public token before you upgrade to it.

To switch:

1. In Dash0, go to [Settings > Auth Tokens](https://app.dash0.com/settings/auth-tokens) and create a public token for
   your website. See [auth tokens](https://www.dash0.com/docs/dash0/miscellaneous/glossary/auth-tokens) for details.
   Restrict it to the dataset your website data goes to, and to your website's domains.
2. Replace the `authToken` of every endpoint in your `init` call with the new public token.
3. Once the new token is live, delete the old token in Dash0 if nothing else uses it. A token that was in your web
   pages has been public, so do not reuse it for anything else.

Nothing else in the configuration changes.

## Development

See [`DEVELOPMENT.md`](./DEVELOPMENT.md) for instructions on the development setup, testing and release process.
