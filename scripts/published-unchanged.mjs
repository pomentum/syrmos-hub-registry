// Before a release: no item version already published is changed or goes back. syrmos-hub takes the first content it reads of an item version
// and refuses every other, and npm keeps every release for good, so a mistake in a published version can only be fixed by a higher one.
//   node scripts/published-unchanged.mjs                 reads the newest published package from npm (nothing yet published is no problem)
//   node scripts/published-unchanged.mjs --against <dir>  reads an unpacked package (its package/ folder's parent) instead: for a test
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const NAME = JSON.parse(readFileSync("package.json", "utf8")).name;
const args = process.argv.slice(2);
const at = args.indexOf("--against");
const work = mkdtempSync(join(tmpdir(), "registry-published-"));
let published = at >= 0 ? args[at + 1] : null;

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
  const canonical = (value) => (Array.isArray(value) ? `[${value.map(canonical).join(",")}]` : value && typeof value === "object" ? `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(",")}}` : JSON.stringify(value));
  const newer = (a, b) => a.localeCompare(b, undefined, { numeric: true }) > 0;
  const problems = [];
  let compared = 0;
  for (const kind of ["connector", "service", "pack"]) {
    const dir = join(published, "package", "syrmos", kind);
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
      const before = JSON.parse(readFileSync(join(dir, file), "utf8"));
      const here = join("syrmos", kind, file);
      if (!existsSync(here)) continue; // removed: it leaves the hub as its releases leave the window
      const now = JSON.parse(readFileSync(here, "utf8"));
      compared += 1;
      if (newer(before.version, now.version)) problems.push(`${kind}/${file}: version ${now.version} is lower than the published ${before.version}`);
      else if (before.version === now.version && canonical(before) !== canonical(now)) problems.push(`${kind}/${file}: version ${now.version} is published with other content: raise its version`);
    }
  }
  for (const problem of problems) console.error(`FAIL ${problem}`);
  if (problems.length > 0) process.exit(1);
  console.log(`${compared} items compared with the published package: none changed under its version, none went back`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
