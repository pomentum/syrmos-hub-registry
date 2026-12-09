// Before a release: no published item version is changed, goes back or is lost. syrmos-hub keeps the content an item version was published with, and
// npm keeps every release for good, so a mistake in a published version can only be fixed by a higher one. Earlier versions of an item stay in the
// package beside its current document (syrmos/<kind>/<id>/<version>.json), so that the history does not fade as older releases leave the ten the hub reads.
//   node scripts/published-unchanged.mjs                 reads the newest published package from npm (nothing yet published is no problem)
//   node scripts/published-unchanged.mjs --against <dir>  reads an unpacked package (its package/ folder's parent) instead: for a test
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const KINDS = ["connector", "service", "pack"];
const NAME = JSON.parse(readFileSync("package.json", "utf8")).name;
const args = process.argv.slice(2);
const at = args.indexOf("--against");
const work = mkdtempSync(join(tmpdir(), "registry-published-"));
let published = at >= 0 ? args[at + 1] : null;

const canonical = (value) => (Array.isArray(value) ? `[${value.map(canonical).join(",")}]` : value && typeof value === "object" ? `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(",")}}` : JSON.stringify(value));
const newer = (a, b) => a.localeCompare(b, undefined, { numeric: true }) > 0;

/** Every item version a package holds: `kind/id@version` to its content, and each item's current version. */
function versionsIn(root) {
  const versions = new Map();
  const current = new Map();
  for (const kind of KINDS) {
    const dir = join(root, "syrmos", kind);
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith(".json") && !entry.name.endsWith(".fixtures.json")) {
        const id = entry.name.replace(/\.json$/, "");
        const doc = JSON.parse(readFileSync(join(dir, entry.name), "utf8"));
        versions.set(`${kind}/${id}@${doc.version}`, canonical(doc));
        current.set(`${kind}/${id}`, doc.version);
      } else if (entry.isDirectory()) {
        for (const file of readdirSync(join(dir, entry.name)).filter((f) => f.endsWith(".json") && !f.endsWith(".fixtures.json"))) {
          const doc = JSON.parse(readFileSync(join(dir, entry.name, file), "utf8"));
          versions.set(`${kind}/${entry.name}@${doc.version}`, canonical(doc));
        }
      }
    }
  }
  return { versions, current };
}

try {
  if (!published) {
    const pack = spawnSync("npm", ["pack", `${NAME}@latest`, "--pack-destination", work, "--silent"], { encoding: "utf8", shell: process.platform === "win32" });
    const tarball = pack.status === 0 ? pack.stdout.trim().split("\n").at(-1) : null;
    if (!tarball) {
      console.log(`nothing is published as ${NAME}@latest yet: no item version can have changed`);
      process.exit(0);
    }
    const unpack = spawnSync("tar", ["-xzf", join(work, tarball), "-C", work], { encoding: "utf8" });
    if (unpack.status !== 0) throw new Error(`the published package could not be unpacked: ${unpack.stderr}`);
    published = work;
  }
  const before = versionsIn(join(published, "package"));
  const now = versionsIn(".");
  const problems = [];
  for (const [key, content] of before.versions) {
    const item = key.slice(0, key.indexOf("@"));
    if (!now.current.has(item)) continue; // the item is removed on purpose: it leaves the hub as its releases leave the window
    const label = `${key.slice(0, key.indexOf("@"))} version ${key.slice(key.indexOf("@") + 1)}`;
    if (!now.versions.has(key)) problems.push(`${label} is published and no longer here: keep it at syrmos/${item.replace("/", "/")}/${key.slice(key.indexOf("@") + 1)}.json`);
    else if (now.versions.get(key) !== content) problems.push(`${label} is published with other content: raise the item's version`);
  }
  for (const [item, was] of before.current) if (now.current.has(item) && newer(was, now.current.get(item))) problems.push(`${item}: version ${now.current.get(item)} is lower than the published ${was}`);
  for (const problem of problems) console.error(`FAIL ${problem}`);
  if (problems.length > 0) process.exit(1);
  console.log(`${before.versions.size} published item versions compared: none changed, none lost, none went back`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
