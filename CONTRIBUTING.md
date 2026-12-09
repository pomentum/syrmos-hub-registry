# Contributing a connector or a service

This repository is the source of Pomentum's own connectors and services for Syrmos (Syrmos ADR-0201 part A). To publish items of your own, make a
package of your own, checked with [the kit](https://www.npmjs.com/package/@pomentum/syrmos-hub-kit) and published from a CI that records npm's
provenance. To change one of these, open a pull request here. How a release is made is in [docs/PUBLISHING.md](docs/PUBLISHING.md).

## Where things go

| What | Where |
|---|---|
| A service: the address of an API, how it signs in, what it may call | `syrmos/service/<id>.json` |
| A connector: the operations a pipeline calls on a service | `syrmos/connector/<id>.json` |
| The connector's fixtures | `syrmos/connector/<id>.fixtures.json`, beside it |
| An earlier version of an item | `syrmos/<kind>/<id>/<version>.json`, with `<version>.fixtures.json` beside it for a connector |

A connector here names its service by id alone (`"service": "github"`), which Syrmos reads as of the same namespace, `syrmos`. A connector of your own
package writes `<namespace>/<id>`, since core refuses an id alone from an upload or a bundle. A new connector for a new API is two files and its
fixtures: the service, the connector and `<id>.fixtures.json`.

## Fixtures

A connector's fixtures are cases the engine plays with no network and no clock. Each case names an operation, its `params`, the `exchanges` the
service would answer (the request the connector must make and the answer) and the `result` it must return. A request is matched with its query
and headers as a subset and its body exactly. From kit 0.5.0, the kit's check plays them with Syrmos's own engine, the same code a cell runs. The hub
does the same before it signs. A case that fails refuses the release. Kit 0.4.0, the one published now, plays none.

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
npx -p @pomentum/syrmos-hub-kit syrmos-hub-check .    # the rules the hub reads with, and from kit 0.5.0 the fixtures played
node scripts/published-unchanged.mjs                  # no published version changed, lost or went back
node scripts/check-fixtures.mjs                       # every connector has fixtures, every case names an operation
npx -p @pomentum/syrmos-hub-kit syrmos-hub-play syrmos/connector/<id>.json syrmos/connector/<id>.fixtures.json   # kit 0.5.0 or later: one connector's fixtures
```

The same checks run on every pull request (`.github/workflows/check.yml`), with the kit's version the workflow pins. The player is the kit's, from
0.5.0: it runs the fixtures in a process with a time and a memory limit, and a failing case fails the check.

## What is not accepted

No secret in a document or its fixtures: from kit 0.5.0, the check refuses the shapes of a key, a token or a credential, and a credential in a fixed
header. The rest of the rules are those the kit carries at the Syrmos commit it was built from. `syrmos-hub-check` names each refusal with its reason.
