# Security rules

A React Native app (iOS and Android) that talks only to its own backend boundary. These are the project's rules, from `CLAUDE.md` → Hard Rules and `docs/tech-dna.md` §12, §13a, §22, §23 — report a change that breaks one.

## Network boundary

- Every request goes through the boundary fetcher. A `fetch`, `axios` or SDK call straight to any other host is a finding.
- Every request has a timeout and is authenticated by default; `skipAuth` only for public or auth calls.
- Errors and logs never carry a URL's query string — strip it with a string split, never `new URL`.

## Secrets and config

- Anything in the app is public: every `.env.*` value compiles into the binary. A secret, private API key or admin token in `.env.*`, `src/constants/`, `src/mocks/` or a remote-config default is a finding.
- Config is read only through `getConfig` / `useConfig`. A URL that comes from remote config is checked before use.
- Release signing reads only project-prefixed properties and never falls back to the debug key; keystores, `.p12` and provisioning profiles are never committed.

## Tokens and session

- The access token lives in memory only; the refresh credential only in the Keychain. A token or password in a persisted store, a log or an error report is a finding.
- A session ends only on a server rejection. A missing credential is not evidence.
- At logout, in-flight reads are cancelled and late responses ignored, so the previous user's data is never written back.
- Tokens, full deep-link URLs and push tokens are never logged outside `__DEV__`.

## Links and URLs

- `Linking.openURL` is called only through `openExternal` (scheme allow-list); the app never opens its own domain externally.
- Never use `new URL()` for a security check: on device it is a regex polyfill, and `https://attacker.example/x@yourdomain.com` reads as `yourdomain.com` (Jest runs Node's correct `URL`, so tests pass). Host checks match the exact host or a real subdomain and require `https`.
- Every link source goes through the one link parser.
- A WebView allows only trusted hosts, blocks `http`, file access and pop-ups, and checks its starting URL itself on Android; a payment WebView never has `injectedJavaScript` or `onMessage`.

## Money — delete if the app has no prices

- Prices and totals come from the API: no client-side totals, discounts or tax, and no `parseFloat` on money. Checkout URLs come only from the API.

## Builds

- `USE_MOCK` data or `src/mocks/` reaching a release build is a finding.
- iOS keeps `NSAllowsArbitraryLoads = false`; Android release builds block cleartext traffic.
- Release builds silence `console.log` / `info` / `debug` / `trace` at start-up. Silencing `warn` / `error`, or a Babel strip that reaches `node_modules`, is a finding.
- No app data leaves the phone in a backup or transfer: `allowBackup="false"` **and** `dataExtractionRules` excluding every domain from both sections on Android; the store's folder excluded from backup on iOS.
