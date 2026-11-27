# Publishing this package

For the maintainers. The package is `@pomentum/syrmos-hub-registry`; syrmos-hub finds it by its keyword `syrmos-hub-item`, checks it and lists it
under the namespace `pomentum` (the scope's name).

## What must be true first

1. **This repository is public.** npm records no provenance for a package built from a private repository, and syrmos-hub takes no version
   without provenance. A public repository also has GitHub-hosted runners free.
2. **syrmos-hub lists the scope as Pomentum's.** Its `publishers/policy.json` holds a decision for `pomentum` (`allow`, `mark`, `name`). Without it
   the hub refuses the reserved name. (Released with syrmos-hub's `main`.)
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

- **An item's own version** (the `version` inside its document) is the one Syrmos sees: `pomentum/github@1.1.0`. Raise it when that
  document changes, by what changed: patch for a fix, minor for something added, major for something that breaks. The hub refuses a number
  that understates its change.
- **The package version** is only a label of a release. Raise the patch number, one step, every release. The hub does not read it.

Three things follow, all from "a version never changes":

1. **Never edit an item version once it is published, and never go back.** The hub keeps the first content it reads of an item version and
   refuses every other. A mistake is fixed by a higher version of that item, never by reverting. `scripts/published-unchanged.mjs` stops a
   release that does either.
2. **Release in batches.** Publishing runs only on a tag. A release a month, or when something is ready, is enough: every release holds
   every item at its current version, so only the newest matters, and nobody reads the older ones for anything but history.
3. **To remove an item, delete its document and release.** It stays listed while an older release that holds it is among the newest 10 the hub
   reads; it leaves when they pass, or at once if you `npm deprecate` those releases (the hub skips deprecated ones). Never unpublish.

An older version of an item stays listed only while a release that holds it is among those 10. Installations that already took it keep it.

## Each release

1. Change the documents under `syrmos/`, and raise the `version` of each one you changed.
2. Raise the package `version` in `package.json` by one patch.
3. Check locally: `npx -p @pomentum/syrmos-hub-kit@0.3.0 syrmos-hub-check .` and `node scripts/published-unchanged.mjs`
4. Merge to `main` (the `check` workflow runs), then tag and push: `git tag v<version>` and `git push origin v<version>`.
5. The `publish` workflow publishes with provenance. syrmos-hub reads npm on every release (every push to its `main` and every night), and
   the package's page there says what it accepted and refused.

## Layout

| Path | What |
|---|---|
| `syrmos/service/<id>.json`, `syrmos/connector/<id>.json` | The documents, published (at most 300 files; each id is the file's name) |
| `fixtures/connector/<id>.json` | What each connector's conformance suite plays: kept here, never published (the hub reads only `syrmos/`) |
| `scripts/published-unchanged.mjs` | The guard of rule 1, run by both workflows: the newest published package against this folder |
| `package.json`, `README.md`, `LICENSE` | The package. The README is shown on every item's page |

The licence is the package's: Apache-2.0 for every document. A pack's own `licence` would have to equal it.
