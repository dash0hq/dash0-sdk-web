# Changelog

## [0.40.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.40.0...0.40.1) (2026-12-23)

### Bug Fixes

- **init:** run the SDK once per window across bundles ([#159](https://github.com/dash0hq/dash0-sdk-web/issues/159)) ([b0fabd9](https://github.com/dash0hq/dash0-sdk-web/commit/b0fabd99a02abebda829aff8bd2ff1ccd2ed2d08))

## [0.40.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.39.0...0.40.0) (2026-12-21)

### Features

- **session:** an open tab starts a new session after 30 minutes without user activity ([#158](https://github.com/dash0hq/dash0-sdk-web/issues/158)) ([a859741](https://github.com/dash0hq/dash0-sdk-web/commit/a8597414ffbeece79c818cddf3364fd3e147c05f))

## [0.39.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.38.0...0.39.0) (2026-12-17)

### Features

- **init:** refuse secret dash0*sk* tokens, warn about others (BPE-1009) ([#157](https://github.com/dash0hq/dash0-sdk-web/issues/157)) ([1a68149](https://github.com/dash0hq/dash0-sdk-web/commit/1a6814924df703da2cf8eb612ffac25576d7df96))

## [0.38.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.37.0...0.38.0) (2026-12-15)

### Features

- **session-recording:** mask attributes where text is masked, and scrub urls with urlAttributeScrubber ([#156](https://github.com/dash0hq/dash0-sdk-web/issues/156)) ([63cff4b](https://github.com/dash0hq/dash0-sdk-web/commit/63cff4b7ae8efcbbea3316c82485e6c4a359f9e9))

## [0.37.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.36.0...0.37.0) (2026-12-07)

### Features

- **tracing:** fetch and XHR spans can start traces with a caller's prefix, instead of the SDK's own ([#155](https://github.com/dash0hq/dash0-sdk-web/issues/155)) ([e7fa7c5](https://github.com/dash0hq/dash0-sdk-web/commit/e7fa7c59f73d7506ebc76bdd1409cefdb9fdfd4d))

### Bug Fixes

- **frustration-signals:** report the clicked control's label in rage clicks ([#118](https://github.com/dash0hq/dash0-sdk-web/issues/118)) ([11e03e2](https://github.com/dash0hq/dash0-sdk-web/commit/11e03e2b60441857e69c1923b4f96e5cf9cc99ee))

## [0.36.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.35.2...0.36.0) (2026-11-23)

### Features

- **resource-timing:** capture static assets as spans ([#119](https://github.com/dash0hq/dash0-sdk-web/issues/119)) ([b365db1](https://github.com/dash0hq/dash0-sdk-web/commit/b365db144d542b8efe853a5d7b72128f079cbb29))

## [0.35.2](https://github.com/dash0hq/dash0-sdk-web/compare/0.35.1...0.35.2) (2026-11-20)

### Bug Fixes

- **errors:** unhandled rejections the page prevents are no longer reported ([#152](https://github.com/dash0hq/dash0-sdk-web/issues/152)) ([d269294](https://github.com/dash0hq/dash0-sdk-web/commit/d2692943057d45f8e4f16f6901012a2b79a0a673))

## [0.35.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.35.0...0.35.1) (2026-11-16)

### Performance Improvements

- ignore and propagator patterns stay fast on long URLs ([#149](https://github.com/dash0hq/dash0-sdk-web/issues/149)) ([49e97ab](https://github.com/dash0hq/dash0-sdk-web/commit/49e97abef4b768cb8961b94a3a5799ba6e52d9bd))

## [0.35.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.34.0...0.35.0) (2026-11-16)

### Features

- ignoreUrls, ignoreErrorMessages and propagator match lists accept strings that match anywhere in the value ([#148](https://github.com/dash0hq/dash0-sdk-web/issues/148)) ([7c83ff3](https://github.com/dash0hq/dash0-sdk-web/commit/7c83ff30685807bdf624ffb01c49550060e04a55))

## [0.34.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.33.0...0.34.0) (2026-11-16)

### Features

- **console:** send console messages to Dash0 as browser.console events ([#144](https://github.com/dash0hq/dash0-sdk-web/issues/144)) ([ea5edb4](https://github.com/dash0hq/dash0-sdk-web/commit/ea5edb42795e28c8472b25c4e14724a89eb150c7))

## [0.33.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.32.0...0.33.0) (2026-11-12)

### Features

- **session:** apps on one origin keep separate sessions with storageNamespace ([#141](https://github.com/dash0hq/dash0-sdk-web/issues/141)) ([811ffea](https://github.com/dash0hq/dash0-sdk-web/commit/811ffeab42bb6a2385591d944b8535a5bfb926c1))

## [0.32.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.31.1...0.32.0) (2026-11-11)

### Features

- **errors:** drop cross-origin "Script error." and browser extension errors by default ([#145](https://github.com/dash0hq/dash0-sdk-web/issues/145)) ([5f390f3](https://github.com/dash0hq/dash0-sdk-web/commit/5f390f3aaf651bd3a88654cca1a496d015f84d49))

## [0.31.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.31.0...0.31.1) (2026-11-10)

### Bug Fixes

- **http:** preserve completed XHR responses when aborted ([#143](https://github.com/dash0hq/dash0-sdk-web/issues/143)) ([f59ccf6](https://github.com/dash0hq/dash0-sdk-web/commit/f59ccf6d08ab426ce6035c163bf92b934ad10b23))

## [0.31.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.30.1...0.31.0) (2026-11-10)

### Features

- **tracing:** fetch and XHR spans can join a test runner's trace, instead of starting their own ([#133](https://github.com/dash0hq/dash0-sdk-web/issues/133)) ([67f7b90](https://github.com/dash0hq/dash0-sdk-web/commit/67f7b90e6361c4a92a68a89ac1946e84774aa83b))

## [0.30.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.30.0...0.30.1) (2026-11-09)

### Bug Fixes

- **session-recording:** start the recorder once the document is parsed ([#139](https://github.com/dash0hq/dash0-sdk-web/issues/139)) ([8d1829a](https://github.com/dash0hq/dash0-sdk-web/commit/8d1829a0e0f00b34394d54b76fadb5c1eea64526))

## [0.30.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.29.0...0.30.0) (2026-11-04)

### Features

- **profiling:** profile frames carry their script url, so the backend can find their source map ([#140](https://github.com/dash0hq/dash0-sdk-web/issues/140)) ([327172e](https://github.com/dash0hq/dash0-sdk-web/commit/327172e225446f0aae2f48c31617a3a2c85a5aeb))

## [0.29.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.28.3...0.29.0) (2026-11-03)

### Features

- **profiling:** send JS Self-Profiling samples as OTLP profiles ([#137](https://github.com/dash0hq/dash0-sdk-web/issues/137)) ([d8f4d67](https://github.com/dash0hq/dash0-sdk-web/commit/d8f4d6703160add801e9f09747d4ca89a3aa17e4))

## [0.28.3](https://github.com/dash0hq/dash0-sdk-web/compare/0.28.2...0.28.3) (2026-10-26)

### Bug Fixes

- **ignore-urls:** do not send the url of an ignored page with other signals ([9e929a0](https://github.com/dash0hq/dash0-sdk-web/commit/9e929a08983c880771283534e2cbd77d49dc1d21))

## [0.28.2](https://github.com/dash0hq/dash0-sdk-web/compare/0.28.1...0.28.2) (2026-10-23)

### Bug Fixes

- **errors:** send errors and rage clicks captured just before a page unload ([11a422e](https://github.com/dash0hq/dash0-sdk-web/commit/11a422ed6e79ada8c9e9116d2d7e67ba2f6fbde1))

## [0.28.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.28.0...0.28.1) (2026-10-23)

### Bug Fixes

- **http:** keep url, redirected and type on instrumented fetch responses ([ec3e975](https://github.com/dash0hq/dash0-sdk-web/commit/ec3e97582e061bc056bfbf14223bbf67e5d66aa0))

## [0.28.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.27.4...0.28.0) (2026-10-22)

### Features

- **session-recording:** resume the same run when a tab is shown again ([#128](https://github.com/dash0hq/dash0-sdk-web/issues/128)) ([581ad9d](https://github.com/dash0hq/dash0-sdk-web/commit/581ad9d805b25f757da1188ab6e8d2bdd8e22d57)), closes [#115](https://github.com/dash0hq/dash0-sdk-web/issues/115) [#115](https://github.com/dash0hq/dash0-sdk-web/issues/115)

## [0.27.4](https://github.com/dash0hq/dash0-sdk-web/compare/0.27.3...0.27.4) (2026-10-22)

### Bug Fixes

- stop listener wrapping and session recording from leaking ([#126](https://github.com/dash0hq/dash0-sdk-web/issues/126)) ([629ce8f](https://github.com/dash0hq/dash0-sdk-web/commit/629ce8f396fee06562b1d583946b0db9aa9db762))

## [0.27.3](https://github.com/dash0hq/dash0-sdk-web/compare/0.27.2...0.27.3) (2026-10-22)

### Bug Fixes

- **ignore-urls:** check rage clicks against the page they happened on ([d796af8](https://github.com/dash0hq/dash0-sdk-web/commit/d796af82735c35271e0531286407d16b46bea19d))
- **ignore-urls:** skip page-level signals while the page url is ignored ([0bbbbb6](https://github.com/dash0hq/dash0-sdk-web/commit/0bbbbb67aaab59f6c44cbaaf70aa3d0392ba67ee))

## [0.27.2](https://github.com/dash0hq/dash0-sdk-web/compare/0.27.1...0.27.2) (2026-10-21)

### Bug Fixes

- **http:** record exception events for string exceptions ([2bc8767](https://github.com/dash0hq/dash0-sdk-web/commit/2bc876762996984337f7687dd89e20c20833e049))

## [0.27.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.27.0...0.27.1) (2026-10-21)

### Bug Fixes

- **url-scrubbing:** apply urlAttributeScrubber to urls reported as plain text ([6c8d55d](https://github.com/dash0hq/dash0-sdk-web/commit/6c8d55d27335251c540f5d1c9d8862baf93f54cc))

## [0.27.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.26.0...0.27.0) (2026-09-24)

### Features

- **frustration-signals:** detect rage clicks during session recordings ([#116](https://github.com/dash0hq/dash0-sdk-web/issues/116)) ([dc99c07](https://github.com/dash0hq/dash0-sdk-web/commit/dc99c07ca5e2a1561609ee617c36be1e461dbc2e))

## [0.26.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.25.0...0.26.0) (2026-09-18)

### Features

- **session-recording:** record only the visible document ([#115](https://github.com/dash0hq/dash0-sdk-web/issues/115)) ([cb7a94b](https://github.com/dash0hq/dash0-sdk-web/commit/cb7a94b808d3afe0ce93e890eafd53ba15dc65e6))

## [0.25.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.24.0...0.25.0) (2026-09-09)

### Features

- session recording ([#112](https://github.com/dash0hq/dash0-sdk-web/issues/112)) ([220ad79](https://github.com/dash0hq/dash0-sdk-web/commit/220ad7961380cb978e5d6266a3982e9494013098))

## [0.24.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.23.0...0.24.0) (2026-07-27)

### Features

- add side-effect-free startView API for manual page views ([#101](https://github.com/dash0hq/dash0-sdk-web/issues/101)) ([b0ccbb1](https://github.com/dash0hq/dash0-sdk-web/commit/b0ccbb17d5591e026641fce46bfe9cd4fcebe889))

## [0.23.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.22.1...0.23.0) (2026-07-24)

### Features

- add XMLHttpRequest instrumentation with trace-context propagation ([#99](https://github.com/dash0hq/dash0-sdk-web/issues/99)) ([56b3dde](https://github.com/dash0hq/dash0-sdk-web/commit/56b3dde13fe0f3d02231ae2550b17f254736608d)), closes [#93](https://github.com/dash0hq/dash0-sdk-web/issues/93) [#96](https://github.com/dash0hq/dash0-sdk-web/issues/96) [#98](https://github.com/dash0hq/dash0-sdk-web/issues/98)

## [0.22.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.22.0...0.22.1) (2026-06-25)

### Bug Fixes

- replace ts-deepmerge with inline implementation (CVE-2026-12644) ([#91](https://github.com/dash0hq/dash0-sdk-web/issues/91)) ([648e643](https://github.com/dash0hq/dash0-sdk-web/commit/648e643bef51aad1b10f00eacb92771a2e2271f1))

## [0.22.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.21.0...0.22.0) (2026-06-22)

### Features

- extend framework-prefix detection to environment + deployment attributes ([#89](https://github.com/dash0hq/dash0-sdk-web/issues/89)) ([e9822c2](https://github.com/dash0hq/dash0-sdk-web/commit/e9822c2b95c6e4d0a3442c2cb245b119010cd954)), closes [#88](https://github.com/dash0hq/dash0-sdk-web/issues/88) [#88](https://github.com/dash0hq/dash0-sdk-web/issues/88)

## [0.21.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.20.0...0.21.0) (2026-06-12)

### Features

- auto-detect vcs.\* resource attributes from build env ([#88](https://github.com/dash0hq/dash0-sdk-web/issues/88)) ([0fd38e6](https://github.com/dash0hq/dash0-sdk-web/commit/0fd38e6cb18a97d9791123bd8e2b3dfcf038de0d))

## [0.20.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.19.0...0.20.0) (2026-05-08)

### Features

- **fetch:** dont mark aborted requests as failed ([#86](https://github.com/dash0hq/dash0-sdk-web/issues/86)) ([5139654](https://github.com/dash0hq/dash0-sdk-web/commit/5139654902fb322d95b8dd1481a25e61536d553c))

## [0.19.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.18.5...0.19.0) (2026-04-15)

### Features

- validate service names ([#84](https://github.com/dash0hq/dash0-sdk-web/issues/84)) ([d2ad1dc](https://github.com/dash0hq/dash0-sdk-web/commit/d2ad1dc49e14b6e72e6d607aac4acc0a28526148))

## [0.18.5](https://github.com/dash0hq/dash0-sdk-web/compare/0.18.4...0.18.5) (2026-04-07)

### Bug Fixes

- adds service.namespace as an optional resource attribute ([#78](https://github.com/dash0hq/dash0-sdk-web/issues/78)) ([e51340a](https://github.com/dash0hq/dash0-sdk-web/commit/e51340a76c20dcdecab12c416748ca14a7db858d))

## [0.18.4](https://github.com/dash0hq/dash0-sdk-web/compare/0.18.3...0.18.4) (2026-01-29)

### Bug Fixes

- fall back to Date time if performance time has drifted ([#76](https://github.com/dash0hq/dash0-sdk-web/issues/76)) ([9406e88](https://github.com/dash0hq/dash0-sdk-web/commit/9406e88b6f868db94c69a50fb6253ea0a878616e))

## [0.18.3](https://github.com/dash0hq/dash0-sdk-web/compare/0.18.2...0.18.3) (2026-01-28)

### Bug Fixes

- **transport:** properly handle beacon size limits ([#75](https://github.com/dash0hq/dash0-sdk-web/issues/75)) ([6f9c5bb](https://github.com/dash0hq/dash0-sdk-web/commit/6f9c5bb58c426b43f14fd9287c7e2aac6d371136))

## [0.18.2](https://github.com/dash0hq/dash0-sdk-web/compare/0.18.1...0.18.2) (2025-12-18)

### Bug Fixes

- move development related dependencies to "devDependencies” ([#74](https://github.com/dash0hq/dash0-sdk-web/issues/74)) ([ed744f5](https://github.com/dash0hq/dash0-sdk-web/commit/ed744f53858ce6b9428ad5d09fee84db11facf70))

## [0.18.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.18.0...0.18.1) (2025-11-28)

### Bug Fixes

- add fallback to location.hostname if serviceName is not provided ([#69](https://github.com/dash0hq/dash0-sdk-web/issues/69)) ([2088a75](https://github.com/dash0hq/dash0-sdk-web/commit/2088a7531c88245d11d86b47a17e2d7b4707ca66))

## [0.18.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.17.0...0.18.0) (2025-11-17)

### Features

- Added support for attributes for the `reportError` function ([#66](https://github.com/dash0hq/dash0-sdk-web/issues/66)) ([19c41a3](https://github.com/dash0hq/dash0-sdk-web/commit/19c41a38f95ca9ee0f056b8695ff8f7baba6c017))

## [0.17.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.16.3...0.17.0) (2025-11-12)

### Features

- **unhandled-error:** you can now pass additional attributes ([#64](https://github.com/dash0hq/dash0-sdk-web/issues/64)) ([088873b](https://github.com/dash0hq/dash0-sdk-web/commit/088873b25d75669c3f20014e71df7b654b013259))

## [0.16.3](https://github.com/dash0hq/dash0-sdk-web/compare/0.16.2...0.16.3) (2025-10-28)

### Bug Fixes

- disable transport compression ([#63](https://github.com/dash0hq/dash0-sdk-web/issues/63)) ([3c8c87a](https://github.com/dash0hq/dash0-sdk-web/commit/3c8c87af7ac1af1c226869efede0aa5a0ae7011f))

## [0.16.2](https://github.com/dash0hq/dash0-sdk-web/compare/0.16.1...0.16.2) (2025-10-14)

### Bug Fixes

- **fetch:** do not wrap body for responses that cant have a body ([#59](https://github.com/dash0hq/dash0-sdk-web/issues/59)) ([9b6b601](https://github.com/dash0hq/dash0-sdk-web/commit/9b6b6017c9166f081e8d372225cb80edef44b8d7))

## [0.16.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.16.0...0.16.1) (2025-10-10)

### Bug Fixes

- **fetch:** stop cloning responses and eagerly reading ([#58](https://github.com/dash0hq/dash0-sdk-web/issues/58)) ([1ab7bd3](https://github.com/dash0hq/dash0-sdk-web/commit/1ab7bd300bc60c0fe6aeffe8cec7536dd5d26647))

## [0.16.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.15.0...0.16.0) (2025-09-23)

### Features

- Add xray propagator and introduce propagator config ([#54](https://github.com/dash0hq/dash0-sdk-web/issues/54)) ([2012e7e](https://github.com/dash0hq/dash0-sdk-web/commit/2012e7ec5f3def1c2aabe0ce9b3836eab3152e1e))

## [0.15.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.14.1...0.15.0) (2025-09-05)

### Features

- remove rate limit on total event count ([#53](https://github.com/dash0hq/dash0-sdk-web/issues/53)) ([a0a24bf](https://github.com/dash0hq/dash0-sdk-web/commit/a0a24bf05b3474e965a378e2f3e7b3668d80c493))

## [0.14.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.14.0...0.14.1) (2025-08-26)

### Bug Fixes

- add missing exports for utility types ([#51](https://github.com/dash0hq/dash0-sdk-web/issues/51)) ([7449306](https://github.com/dash0hq/dash0-sdk-web/commit/744930681e2f928410b5c736a70639dbbc6f4121))

## [0.14.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.13.5...0.14.0) (2025-08-26)

### Features

- allow instrumentation selection and url scrubbing ([#50](https://github.com/dash0hq/dash0-sdk-web/issues/50)) ([17ccd4a](https://github.com/dash0hq/dash0-sdk-web/commit/17ccd4a678112bb9afbc2263aa84c316d7a8f1cb))

## [0.13.5](https://github.com/dash0hq/dash0-sdk-web/compare/0.13.4...0.13.5) (2025-08-25)

### Bug Fixes

- properly include missing type definitions ([#49](https://github.com/dash0hq/dash0-sdk-web/issues/49)) ([1eee7a2](https://github.com/dash0hq/dash0-sdk-web/commit/1eee7a2df78bbab705ef2d582b0a1ffaeddbc105))

## [0.13.4](https://github.com/dash0hq/dash0-sdk-web/compare/0.13.3...0.13.4) (2025-08-25)

### Bug Fixes

- prefix url attributes for current page ([#47](https://github.com/dash0hq/dash0-sdk-web/issues/47)) ([6a36700](https://github.com/dash0hq/dash0-sdk-web/commit/6a367008b26614bfe02a666c66975241e5800648))

## [0.13.3](https://github.com/dash0hq/dash0-sdk-web/compare/0.13.2...0.13.3) (2025-08-12)

## [0.13.2](https://github.com/dash0hq/dash0-sdk-web/compare/0.13.1...0.13.2) (2025-07-29)

### Bug Fixes

- fetch instrumentation timing issues ([#46](https://github.com/dash0hq/dash0-sdk-web/issues/46)) ([0f06e09](https://github.com/dash0hq/dash0-sdk-web/commit/0f06e09de22852b0a3a6b3471f6f8ee7cf92a3b9))

## [0.13.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.13.0...0.13.1) (2025-07-29)

## [0.13.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.12.1...0.13.0) (2025-07-24)

### Features

- send the "dash0.web.event.id" attribute ([#44](https://github.com/dash0hq/dash0-sdk-web/issues/44)) ([70e9b8e](https://github.com/dash0hq/dash0-sdk-web/commit/70e9b8e19c5fc84dbb8b24c37979e94ded4324bd))

## [0.12.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.12.0...0.12.1) (2025-07-23)

## [0.12.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.11.2...0.12.0) (2025-07-18)

### Features

- update span-id generation ([#42](https://github.com/dash0hq/dash0-sdk-web/issues/42)) ([6c0bcb6](https://github.com/dash0hq/dash0-sdk-web/commit/6c0bcb69817b6a1f1852d0f26c15d2815c9a4e1c))

## [0.11.2](https://github.com/dash0hq/dash0-sdk-web/compare/0.11.1...0.11.2) (2025-07-18)

### Bug Fixes

- ignore attributes with empty keys ([#41](https://github.com/dash0hq/dash0-sdk-web/issues/41)) ([6e4f688](https://github.com/dash0hq/dash0-sdk-web/commit/6e4f68803d6648e51b01a6899b50da1a0709def5))

## [0.11.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.11.0...0.11.1) (2025-07-17)

### Bug Fixes

- rename event title attribute to avoid conflicts ([#40](https://github.com/dash0hq/dash0-sdk-web/issues/40)) ([b2e219e](https://github.com/dash0hq/dash0-sdk-web/commit/b2e219e076cd64d8f0e73ccf866c1de3d5dd403b))

## [0.11.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.10.1...0.11.0) (2025-07-16)

### Features

- adapt session-id, trace-id and traceparent header ([#39](https://github.com/dash0hq/dash0-sdk-web/issues/39)) ([c8479b0](https://github.com/dash0hq/dash0-sdk-web/commit/c8479b035582bd3cdbbf4d1a6acc72973fff3efa))

## [0.10.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.10.0...0.10.1) (2025-07-08)

### Bug Fixes

- report all web-vital updates ([#38](https://github.com/dash0hq/dash0-sdk-web/issues/38)) ([fe47c89](https://github.com/dash0hq/dash0-sdk-web/commit/fe47c8934473287ca54b4a85361576dfe059578c))

## [0.10.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.6.1...0.10.0) (2025-07-04)

### Features

- skip version 0.6.2 ([#34](https://github.com/dash0hq/dash0-sdk-web/issues/34)) ([cf35c9a](https://github.com/dash0hq/dash0-sdk-web/commit/cf35c9a529b469e0a3ce90ad8f55befcb18c535e))

## [0.6.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.6.0...0.6.1) (2025-06-26)

### Bug Fixes

- set sampled bit in traceparent header ([ec78007](https://github.com/dash0hq/dash0-sdk-web/commit/ec78007def816dacc2d330abebacb03ada388830))

## [0.6.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.5.5...0.6.0) (2025-06-26)

### Features

- small improvements ([#29](https://github.com/dash0hq/dash0-sdk-web/issues/29)) ([34e8b0e](https://github.com/dash0hq/dash0-sdk-web/commit/34e8b0ef40f11073de2c213a390cfba66c87b795))

## [0.5.5](https://github.com/dash0hq/dash0-sdk-web/compare/0.5.4...0.5.5) (2025-06-26)

### Bug Fixes

- use correct parentid in traceparent header ([775842d](https://github.com/dash0hq/dash0-sdk-web/commit/775842d043368c674dece23850ec693255306e65))

## [0.5.4](https://github.com/dash0hq/dash0-sdk-web/compare/0.5.3...0.5.4) (2025-06-25)

## [0.5.3](https://github.com/dash0hq/dash0-sdk-web/compare/0.5.2...0.5.3) (2025-06-13)

### Bug Fixes

- use session storage for tab tracking ([#27](https://github.com/dash0hq/dash0-sdk-web/issues/27)) ([86ec6d4](https://github.com/dash0hq/dash0-sdk-web/commit/86ec6d4d7adfe134bc9a9ada579cd061b93bbc88))

## [0.5.2](https://github.com/dash0hq/dash0-sdk-web/compare/0.5.1...0.5.2) (2025-06-13)

### Bug Fixes

- include event name attribute in error events ([#26](https://github.com/dash0hq/dash0-sdk-web/issues/26)) ([d6b9c07](https://github.com/dash0hq/dash0-sdk-web/commit/d6b9c07f72eb184adf6e5af0966c108d68354d57))

## [0.5.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.5.0...0.5.1) (2025-06-10)

### Bug Fixes

- page load timestamps ([#25](https://github.com/dash0hq/dash0-sdk-web/issues/25)) ([ce220ae](https://github.com/dash0hq/dash0-sdk-web/commit/ce220aec15f3af7d97a718699c7a88724aba6012))

## [0.5.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.4.6...0.5.0) (2025-06-06)

### Features

- virtual page change support ([#23](https://github.com/dash0hq/dash0-sdk-web/issues/23)) ([e151832](https://github.com/dash0hq/dash0-sdk-web/commit/e15183298d7f0dcd06f76af72d27dbfee6b23830))

## [0.4.6](https://github.com/dash0hq/dash0-sdk-web/compare/0.4.5...0.4.6) (2025-06-06)

## [0.4.5](https://github.com/dash0hq/dash0-sdk-web/compare/0.4.4...0.4.5) (2025-06-05)

## [0.4.4](https://github.com/dash0hq/dash0-sdk-web/compare/0.4.3...0.4.4) (2025-06-04)

### Bug Fixes

- dont attempt to call global timer functions if undefined ([#21](https://github.com/dash0hq/dash0-sdk-web/issues/21)) ([b643683](https://github.com/dash0hq/dash0-sdk-web/commit/b643683844c077da32a9987b457e4386cfeb494b))

## [0.4.3](https://github.com/dash0hq/dash0-sdk-web/compare/0.4.2...0.4.3) (2025-05-30)

### Bug Fixes

- remove duplicated event name ([#20](https://github.com/dash0hq/dash0-sdk-web/issues/20)) ([52bec7f](https://github.com/dash0hq/dash0-sdk-web/commit/52bec7f7e7b2da04f06198a4ee69397440cd0139))

## [0.4.2](https://github.com/dash0hq/dash0-sdk-web/compare/0.4.1...0.4.2) (2025-05-30)

### Bug Fixes

- dont make users create otel type objects for events ([#19](https://github.com/dash0hq/dash0-sdk-web/issues/19)) ([5d3b8c0](https://github.com/dash0hq/dash0-sdk-web/commit/5d3b8c0cc2c687475dd50465b986e94ae796f870))

## [0.4.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.4.0...0.4.1) (2025-05-30)

### Bug Fixes

- expose send event api for module build ([#18](https://github.com/dash0hq/dash0-sdk-web/issues/18)) ([20a7c23](https://github.com/dash0hq/dash0-sdk-web/commit/20a7c23540497451abffcc5b3c7c771c19bba2da))

## [0.4.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.3.4...0.4.0) (2025-05-30)

### Features

- add support for custom events ([#17](https://github.com/dash0hq/dash0-sdk-web/issues/17)) ([51fa4d2](https://github.com/dash0hq/dash0-sdk-web/commit/51fa4d287cab9ecbadec99a3f69bed1735e4f41a))

## [0.3.4](https://github.com/dash0hq/dash0-sdk-web/compare/0.3.3...0.3.4) (2025-05-27)

### Bug Fixes

- support all user attributes on identify ([#16](https://github.com/dash0hq/dash0-sdk-web/issues/16)) ([e8e8e7d](https://github.com/dash0hq/dash0-sdk-web/commit/e8e8e7deec7fe61b8d01deda5561b5c44c577fb2))

## [0.3.3](https://github.com/dash0hq/dash0-sdk-web/compare/0.3.2...0.3.3) (2025-05-27)

### Bug Fixes

- **sdk:** Added compat helper to detect support for stacktraces in exceptions ([770c8e7](https://github.com/dash0hq/dash0-sdk-web/commit/770c8e722292afd94804f1b123a7a482d0626e05))
- **sdk:** Removed fragment assertion from tests ([db71703](https://github.com/dash0hq/dash0-sdk-web/commit/db717037491db46af752bfd57f79d9faa5d89c33))

## [0.3.2](https://github.com/dash0hq/dash0-sdk-web/compare/0.3.1...0.3.2) (2025-05-22)

## [0.3.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.3.0...0.3.1) (2025-05-21)

### Bug Fixes

- properly support array attributes ([#14](https://github.com/dash0hq/dash0-sdk-web/issues/14)) ([61cf57b](https://github.com/dash0hq/dash0-sdk-web/commit/61cf57b5cbf4e503393d0c3af9b746002b38a81f))

## [0.3.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.2.0...0.3.0) (2025-05-20)

### Features

- custom attributes ([#12](https://github.com/dash0hq/dash0-sdk-web/issues/12)) ([3f45cdd](https://github.com/dash0hq/dash0-sdk-web/commit/3f45cddfaaf787ab60654655a958a35d281c745c))

## [0.2.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.1.3...0.2.0) (2025-05-20)

### Features

- url attributes on events ([#11](https://github.com/dash0hq/dash0-sdk-web/issues/11)) ([abca409](https://github.com/dash0hq/dash0-sdk-web/commit/abca4091f1f06b09fa99226e0c94dbb22ca55afa))

## [0.1.3](https://github.com/dash0hq/dash0-sdk-web/compare/0.1.2...0.1.3) (2025-05-20)

### Bug Fixes

- run e2e tests with lambdatest ([#10](https://github.com/dash0hq/dash0-sdk-web/issues/10)) ([d400810](https://github.com/dash0hq/dash0-sdk-web/commit/d400810e3822c7d0098f579e71d53ad8b0939975))

## [0.1.2](https://github.com/dash0hq/dash0-sdk-web/compare/0.1.1...0.1.2) (2025-05-13)

### Bug Fixes

- types export to point to the correct file ([#9](https://github.com/dash0hq/dash0-sdk-web/issues/9)) ([faa766b](https://github.com/dash0hq/dash0-sdk-web/commit/faa766ba976deff017ca017a39003ae8b54b2ea8))

## [0.1.1](https://github.com/dash0hq/dash0-sdk-web/compare/0.1.0...0.1.1) (2025-05-06)

### Bug Fixes

- clarify traceparent header value and set right trace flags ([#8](https://github.com/dash0hq/dash0-sdk-web/issues/8)) ([c5ef4da](https://github.com/dash0hq/dash0-sdk-web/commit/c5ef4da2175a2c7ff29366d9a32c507d1959a30a))

## [0.1.0](https://github.com/dash0hq/dash0-sdk-web/compare/0.0.8...0.1.0) (2025-05-05)

### Features

- fetch instrumentation ([#5](https://github.com/dash0hq/dash0-sdk-web/issues/5)) ([06dc689](https://github.com/dash0hq/dash0-sdk-web/commit/06dc6896461c7578a798d1ea3c8b1b8d6685bd6f))

## [0.0.8](https://github.com/dash0hq/dash0-sdk-web/compare/0.0.7...0.0.8) (2025-04-30)

### Bug Fixes

- small attribute improvements ([#6](https://github.com/dash0hq/dash0-sdk-web/issues/6)) ([21061b4](https://github.com/dash0hq/dash0-sdk-web/commit/21061b4db41931de1b8cfa5083fc6b28b033402f))

## [0.0.7](https://github.com/dash0hq/dash0-sdk-web/compare/0.0.6...0.0.7) (2025-04-29)

### Bug Fixes

- **semantic-conventions:** update attribute key to align with the network semantic conventions ([c368b38](https://github.com/dash0hq/dash0-sdk-web/commit/c368b382ef402e917b2913c36ff6db6cec26d381))

## [0.0.6](https://github.com/dash0hq/dash0-sdk-web/compare/0.0.5...0.0.6) (2025-04-24)

### Bug Fixes

- include build version ([8ead7fb](https://github.com/dash0hq/dash0-sdk-web/commit/8ead7fb800814d1f77bea3a0de8ebc29eb96267c))

## [0.0.5](https://github.com/dash0hq/dash0-sdk-web/compare/0.0.4...0.0.5) (2025-04-23)

### Bug Fixes

- avoid double init calls and dont explode on unexpected event handler conditions ([97c2fff](https://github.com/dash0hq/dash0-sdk-web/commit/97c2fff9c80d2a2cb76afd384e8a73ab8126762d))
- lazy init rate limiter ([0425068](https://github.com/dash0hq/dash0-sdk-web/commit/0425068993af6648a94d96ab9ae284cdeeff806d))

## [0.0.4](https://github.com/dash0hq/dash0-sdk-web/compare/0.0.2...0.0.4) (2025-04-23)

### Bug Fixes

- caught another unprotected use of window ([7a73416](https://github.com/dash0hq/dash0-sdk-web/commit/7a73416cce27883e831869ba134b1f702e93e697))
- gracefully handle being imported in ssr context ([048785e](https://github.com/dash0hq/dash0-sdk-web/commit/048785ed946d800f7ebb8b1c95774abe1a66ddb8))

## [0.0.2](https://github.com/dash0hq/dash0-sdk-web/compare/0.0.1...0.0.2) (2025-04-23)
