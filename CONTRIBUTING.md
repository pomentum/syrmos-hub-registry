# Contributing a connector or a service

This repository is the source of Pomentum's own connectors and services for Syrmos (Syrmos ADR-0201 part A). To publish items of your own, make a
package of your own: [the hub's guide](https://github.com/pomentum/syrmos-hub/blob/main/docs/guide/publishing.md) says how. To change one of
these, open a pull request here. How a release is made is in [docs/PUBLISHING.md](docs/PUBLISHING.md).

## Where things go

| What | Where |
|---|---|
| A service: the address of an API, how it signs in, what it may call | `syrmos/service/<id>.json` |
| A connector: the operations a pipeline calls on a service | `syrmos/connector/<id>.json` |
| The connector's fixtures | `syrmos/connector/<id>.fixtures.json`, beside it |
| An earlier version of an item | `syrmos/<kind>/<id>/<version>.json`, with `<version>.fixtures.json` beside it for a connector |

A connector names its service by id (`"service": "github"`), so a new connector for a new API is two files and its fixtures: the service, the
connector and `<id>.fixtures.json`.

## Fixtures

A connector's fixtures are cases the engine plays with no network and no clock. Each case names an operation, its `params`, the `exchanges` the
service would answer (the request the connector must make and the answer) and the `result` it must return. A request is matched with its query
and headers as a subset and its body exactly. The kit's check plays them with Syrmos's own engine, the same code a cell runs, and so does the hub
before it signs. A case that fails refuses the release.

- Give a case to every operation that uses a helper (S3, DAV, SOAP, mail) and to every list a connector pages through.
- A value that is random or comes from the clock must come from the engine's injected source, or the player refuses it with a reason.
- A pass shows that the connector agrees with the fixtures written here, and nothing of the provider's API. Write the answers from the provider's
  own documentation, never from a real account: no real names, hosts, tokens or addresses (use `acme` and `example.test`).

## Versions

A version never changes once published. To change an item, raise its `version` by what changed (patch for a fix, minor for something added, major
for something that breaks), move the document it had to `syrmos/<kind>/<id>/<version>.json` with its fixtures, and write the new one in its place.
`scripts/published-unchanged.mjs` stops a release that edits, loses or goes back from a published version.

## Check before you push

```bash
npx -p @pomentum/syrmos-hub-kit syrmos-hub-check .    # the rules the hub reads with, and the fixtures played
node scripts/published-unchanged.mjs                  # no published version changed, lost or went back
node scripts/check-fixtures.mjs                       # every connector has fixtures, every case names an operation
npx -p @pomentum/syrmos-hub-kit syrmos-hub-play syrmos/connector/<id>.json syrmos/connector/<id>.fixtures.json   # one connector's fixtures
```

The same checks run on every pull request (`.github/workflows/check.yml`). The player is the kit's: it runs the fixtures in a process with a time
and a memory limit, and a failing case fails the check.

## What is not accepted

No secret in a document or its fixtures: the check refuses the shapes of a key, a token or a credential, and a credential in a fixed header. The
rest of the rules are those the kit carries at the Syrmos commit it was built from; `syrmos-hub-check` names each refusal with its reason.
