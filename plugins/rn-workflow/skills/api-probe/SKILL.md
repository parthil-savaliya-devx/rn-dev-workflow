---
name: api-probe
description: Validate API fields and pages against the live backend before relying on them. Use when adding or changing a query, a Zod schema field, an endpoint or a CMS section type, or when the live path returns nothing while mocks work.
---

# Probing the live API

A GraphQL field the live schema lacks rejects the **whole** operation while the mock path passes, and many REST APIs silently ignore a parameter they don't know. Prove every field before a schema declares it, and record the result (date + environment) in the feature's spec.

## Before you start

- Take the endpoint and headers from the project: `CLAUDE.md` → Architecture and the boundary fetcher in `src/services/`. If they aren't clear, ask — never guess a host.
- **Read-only by default.** Send queries and GETs. Ask the developer before any call that creates, changes or deletes data, and before probing production.
- Never paste a base URL, token or customer data into a committed file.

## GraphQL

1. Try introspection. If it is disabled, validate by sending the candidate fields.
2. The error usually names one unknown field per reply (`Cannot query field "x" on type "Y"`). Loop: drop the rejected field, resend, until the query validates.
3. Validation runs before the data lookup, so a "not found" answer can still mean the query is valid. Nested fields are checked even when the data is `null`.
4. **Validate the whole query text before shipping** — take it from `src/graphql/`, substitute its fragments and send it with every set of variables the app uses.
5. Check for limits on query size, depth and aliases: one alias too many can reject the whole query.

## REST

1. Call the endpoint and compare the real body with the schema: names, types, nulls, and the `{ success, data, error }` envelope if there is one.
2. **A 2xx doesn't prove a parameter worked.** Send two values that must give different results and compare.
3. Probe the failure shapes too: unknown id, empty result, expired session.

## Before debugging "no live request"

Check `USE_MOCK` first. A value published in remote config sends every fetcher down the mock branch, whatever `.env` says.

Drive loops from a script with list arguments (Python `subprocess.run(['curl', …])`), not shell word-splitting — zsh doesn't split unquoted variables.
