// Puts the packages the voice bundle is built from into ./node_modules, at exactly the versions the workspace's
// own frontends use: each one is read from the workspace's npm lock (system/package-lock.json), downloaded from
// the registry it names, checked against the lock's hash, and unpacked where npm would put it.
//
// Why not `npm install`: the speech runtime's package depends on the server-side ONNX runtime and an image
// library the browser bundle never touches, and resolving that whole tree takes more memory than a busy workspace
// has spare. Only the browser's part is fetched here, and nothing in it is run.
//
// Usage: node fetch_packages.mjs <path to system/package-lock.json>

import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
// The speech runtime's browser build also imports onnxruntime-common, which it does not declare (it comes in with
// the server-side runtime): it resolves to the copy at the top, as in the workspace's own install.
const ROOTS = ["@huggingface/transformers", "onnxruntime-common", "@ricky0123/vad-web", "@tanstack/query-core", "esbuild"];
// Node-only dependencies of the speech runtime's package: its browser build imports neither.
const SKIPPED = new Set(["onnxruntime-node", "sharp"]);

const lockPath = process.argv[2];
if (!lockPath) {
  console.error("usage: node fetch_packages.mjs <system/package-lock.json>");
  process.exit(2);
}
const packages = JSON.parse(readFileSync(lockPath, "utf8")).packages;

/** Where npm put the package `name` that the package at `from` (a lock key, "" for the root) depends on. */
function resolveKey(name, from) {
  let at = from;
  for (;;) {
    const key = `${at ? `${at}/` : ""}node_modules/${name}`;
    if (packages[key]) return key;
    if (!at) return null;
    const cut = at.lastIndexOf("/node_modules/");
    at = cut === -1 ? "" : at.slice(0, cut);
  }
}

const wanted = new Set();
const queue = ROOTS.map((name) => resolveKey(name, ""));
// esbuild's binary comes in a package for each platform.
const platformBinary = resolveKey(`@esbuild/${process.platform}-${process.arch}`, "");
if (platformBinary === null) throw new Error(`No esbuild build for ${process.platform}-${process.arch} in the lock`);
queue.push(platformBinary);
while (queue.length > 0) {
  const key = queue.pop();
  if (key === null) throw new Error("A package the voice bundle needs is missing from the lock");
  if (wanted.has(key)) continue;
  wanted.add(key);
  for (const dep of Object.keys(packages[key].dependencies ?? {})) {
    if (!SKIPPED.has(dep)) queue.push(resolveKey(dep, key));
  }
}

let fetched = 0;
for (const key of [...wanted].sort()) {
  const { version, resolved, integrity } = packages[key];
  const dest = path.join(HERE, key);
  const marker = path.join(dest, ".fetched-version");
  if (existsSync(marker) && readFileSync(marker, "utf8") === `${version} ${integrity}`) continue;
  const response = await fetch(resolved);
  if (!response.ok) throw new Error(`Could not download ${key}@${version}: ${response.status}`);
  const body = Buffer.from(await response.arrayBuffer());
  const [algorithm, expected] = integrity.split("-", 2);
  const actual = createHash(algorithm).update(body).digest("base64");
  if (actual !== expected) throw new Error(`${key}@${version} does not match the lock's hash`);
  mkdirSync(dest, { recursive: true });
  const untar = spawnSync("tar", ["-xzf", "-", "--strip-components=1", "-C", dest], { input: body });
  if (untar.status !== 0) throw new Error(`Could not unpack ${key}: ${untar.stderr}`);
  writeFileSync(marker, `${version} ${integrity}`);
  fetched += 1;
}
console.log(`voice packages: ${wanted.size} in place (${fetched} downloaded)`);
