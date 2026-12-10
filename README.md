# Pomentum's connectors and services for Syrmos

The connectors and services Pomentum publishes for [Syrmos](https://www.pomentum.dev), as documents of one npm package, listed by
syrmos-hub with each version checked and dated.

- A **service** says how a connection reaches an API: its address, how it signs in, what it may call.
- A **connector** says what a pipeline can call on a service: its operations, as data and never code.

Nothing here runs. An installation adds the hub as a source of its registry, proposes a version, and its operators approve it.

## Where each item is

| Folder | What |
|---|---|
| `syrmos/service/<id>.json` | A service |
| `syrmos/connector/<id>.json` | A connector |

Each document holds its own `id` and `version`. A version never changes: a fix is a new version of the package.

## Licence

MIT, Copyright (c) 2026 Pomentum (https://pomentum.dev). See `LICENSE`.
