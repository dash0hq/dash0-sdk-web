# Installation

The SDK is currently distributed as an NPM package.
We are considering adding more distribution formats in the future.
Should you need a currently unavailable format, let us know
by [creating a GitHub issue](https://github.com/dash0hq/dash0-sdk-web/issues) or
via [support@dash0.com](mailto:support@dash0.com).

## Before you begin

You'll need the following before you can start with the Dash0 Web SDK:

- An active Dash0 account. [Sign Up](https://www.dash0.com/sign-up)
- A public [auth token](https://www.dash0.com/docs/dash0/miscellaneous/glossary/auth-tokens), created in Dash0 under `Settings > Auth Tokens`. A public token starts with
  `dash0_pk_` and can only send website telemetry, so it is safe to publish in your website. The Dash0 Web SDK refuses
  to start with a secret token (`dash0_sk_`). With any other token, such as an older `auth_` token, it starts and logs a
  warning; version 1.0 will refuse those too. Please make sure to:
  - Use a dedicated public token for each website
  - Restrict the token to the dataset you want to ingest Website Monitoring data with, and to your website's domains
- The [Endpoint](https://www.dash0.com/documentation/dash0/key-concepts/endpoints) url for your dash0 region. You can
  find it via `Organization Settings > Endpoints > OTLP via HTTP`.

## Documentation

Once you have the prerequisites above, follow these guides:

- **[Setup](docs/sdk/setup.md)** — add the SDK via modules or script tags and initialize it, including Content Security
  Policy configuration.
- **[Configuration](docs/sdk/configuration.md)** — all `init` options: backend correlation and propagators,
  configuration auto-detection (Vercel, VCS context), website attributes, telemetry transmission, session tracking,
  error tracking, HTTP request and page-view instrumentation.
- **[API](docs/sdk/api.md)** — runtime API functions: `addSignalAttribute`, `removeSignalAttribute`, `identify`,
  `sendEvent`, `reportError`, `terminateSession`, `setParentTraceContext`, `setTraceIdPrefix`, and `setActiveLogLevel`.
