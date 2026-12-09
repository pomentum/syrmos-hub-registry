# Publishing this package

For the maintainers. The package is `@pomentum/syrmos-hub-registry`; syrmos-hub finds it by its keyword `syrmos-hub-item`, checks it and lists it
under the namespace `syrmos`, which the hub's policy gives this scope (the npm scope itself is `@pomentum`).

## What must be true first

1. **This repository is public.** npm records no provenance for a package built from a private repository, and syrmos-hub takes no version
   without provenance. A public repository also has GitHub-hosted runners free.
2. **syrmos-hub lists the scope as Pomentum's.** The hub's own policy holds a decision for the scope `pomentum`: it lifts the reserved-name refusal, gives the
   Pomentum mark and pins this repository as the only one the package may be built from. Without it the hub refuses the package. (Released.)
3. **npm trusts this workflow.** With the repository public, from a machine logged in to npm as `pomentum` (the command asks for the security key):

   ```
   npm trust github @pomentum/syrmos-hub-registry --file publish.yml --repo pomentum/syrmos-hub-registry --allow-publish
   ```

   If npm says the package does not exist yet, publish a placeholder once by hand, as the kit's was (a copy of `package.json` alone, version
   `0.0.0-stage`, `npm publish --access public --tag stage`), and run the command again. The placeholder is only so that the first real
   version comes from the workflow: one published from a machine has no provenance, and the hub refuses it.

Then tag `v1.0.0`: the workflow publishes with provenance.

## The rules

Two numbers, and only one of them matters.

- **An item's own version** (the `version` inside its document) is the one Syrmos sees. Raise it when that document changes, by what changed: patch
  for a fix, minor for something added, major for something that breaks. The hub refuses a number that understates its change.
- **The package version** is only a label of a release. Raise the patch number, one step, every release. The hub does not read it.

What follows from "a version never changes":

1. **Keep every earlier version of an item beside its current one.** When you raise an item's version, move the document it had to
   `syrmos/<kind>/<id>/<version>.json` and keep it for good. The newest release then holds the item's whole history, and the history does not fade as
   older releases leave the ten the hub reads. `scripts/published-unchanged.mjs` stops a release that loses one.
2. **Never edit a published version, and never go back.** The hub keeps the content an item version was published with and refuses every other. A
   mistake is fixed by a higher version of that item, never by reverting. The same script stops a release that does either.
3. **Release in batches.** Publishing runs only on a tag. A release a month, or when something is ready, is enough.
4. **To remove an item, delete its documents, history included, and release.** It stays listed while an older release that holds it is among the newest
   10 the hub reads; it leaves when they pass, or at once if you `npm deprecate` those releases (the hub skips deprecated ones). Never unpublish.

`scripts/check-fixtures.mjs` keeps the connectors' fixtures from drifting: every connector has its file and every case names an operation the
connector has. The kit's check plays them with Syrmos's own engine, and so does the hub before it signs: a connector whose fixtures fail is refused. A pass shows the connector agrees with the fixtures written here, nothing of the provider's API.

## Each release

1. Change the documents under `syrmos/`. For each one you changed, raise its `version` and keep the previous document at `syrmos/<kind>/<id>/<version>.json`.
2. Raise the package `version` in `package.json` by one patch.
3. Check locally: `npx -p @pomentum/syrmos-hub-kit@0.4.0 syrmos-hub-check .`, `node scripts/published-unchanged.mjs` and `node scripts/check-fixtures.mjs`
   (Earlier versions beside the current one need the kit 0.3.1 or later (0.4.0 is the one on npm now), which the workflows pin.)
   Fixtures beside the documents need the kit 0.5.0 or later, and the hub that reads them (hub ADR-0014): raise the workflows' pin to the kit's version once it is on npm, and merge this layout only then.
4. Merge to `main` (the `check` workflow runs), then tag and push: `git tag v<version>` and `git push origin v<version>`.
5. The `publish` workflow publishes with provenance. syrmos-hub reads npm on every release (every push to its `main` and every night), and
   the package's page there says what it accepted and refused.

## Layout

| Path | What |
|---|---|
| `syrmos/service/<id>.json`, `syrmos/connector/<id>.json` | The documents, published (at most 300 files; each id is the file's name) |
| `syrmos/connector/<id>.fixtures.json` | What each connector's fixtures play: published with the connector, and never changed once its version is published |
| `syrmos/<kind>/<id>/<version>.json` | An item's earlier versions, kept beside its current document (`github` 1.0.0, which a Syrmos pack pins) |
| `scripts/published-unchanged.mjs` | The guard of rules 1 and 2, run by both workflows: the newest published package against this folder |
| `scripts/check-fixtures.mjs` | The shape of the fixtures against the connectors, run by both workflows (the engine plays them in the kit's check) |
| `package.json`, `README.md`, `LICENSE` | The package. The README is shown on every item's page |

The licence is the package's: Apache-2.0 for every document. A pack's own `licence` would have to equal it.
