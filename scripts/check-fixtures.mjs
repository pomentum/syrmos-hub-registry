// A connector's fixtures are published with it, at syrmos/connector/<id>.fixtures.json: cases of an operation, the exchanges with the service and the
// result. The kit's check and the hub play them with Syrmos's engine (a pass shows the connector agrees with them, nothing of the provider's API).
// This holds what can be held without the engine, so a change that breaks a fixture's shape or leaves it behind is found here: every connector has its file, every case names an operation the connector has and has its exchanges, and a file is not left
// for a connector that is gone. An operation with no case is only counted: the suite is where coverage is asked for.
//   node scripts/check-fixtures.mjs
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const problems = [];
let uncovered = 0;
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const plain = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const files = readdirSync(join("syrmos", "connector"));
const connectors = files.filter((n) => n.endsWith(".json") && !n.endsWith(".fixtures.json"));

for (const file of connectors) {
  const id = file.replace(/\.json$/, "");
  const connector = read(join("syrmos", "connector", file));
  const path = join("syrmos", "connector", `${id}.fixtures.json`);
  if (!existsSync(path)) {
    problems.push(`${id}: no fixtures file`);
    continue;
  }
  const { cases } = read(path);
  if (!Array.isArray(cases) || cases.length === 0) {
    problems.push(`${id}: no cases`);
    continue;
  }
  const operations = new Set((connector.operations ?? []).map((o) => o.id));
  const covered = new Set();
  cases.forEach((c, at) => {
    const label = `${id} case ${at + 1}`;
    if (typeof c?.name !== "string" || c.name === "") problems.push(`${label}: no name`);
    if (!operations.has(c?.operation)) problems.push(`${label}: the operation "${String(c?.operation)}" is not one of the connector's`);
    else covered.add(c.operation);
    if (c?.params !== undefined && !plain(c.params)) problems.push(`${label}: params is not an object`);
    if (!Array.isArray(c?.exchanges)) problems.push(`${label}: no exchanges`);
    else
      for (const [n, e] of c.exchanges.entries()) {
        if (typeof e?.request?.method !== "string" || typeof e?.request?.path !== "string") problems.push(`${label} exchange ${n + 1}: no request method and path`);
        if (!Number.isInteger(e?.answer?.status)) problems.push(`${label} exchange ${n + 1}: no answer status`);
      }
  });
  for (const operation of operations) if (!covered.has(operation)) uncovered += 1;
}
for (const file of files.filter((n) => n.endsWith(".fixtures.json"))) if (!connectors.includes(file.replace(/.fixtures.json$/, ".json"))) problems.push(`${file}: fixtures of a connector that is not here`);

for (const problem of problems.slice(0, 40)) console.error(`FAIL ${problem}`);
if (problems.length > 40) console.error(`... and ${problems.length - 40} more`);
if (problems.length > 0) process.exit(1);
console.log(`${connectors.length} connectors: every case names an operation of its connector (${uncovered} operations have no case)`);
