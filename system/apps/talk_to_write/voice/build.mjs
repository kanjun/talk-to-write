// Builds ../src/talk_to_write/static/voice/ from voice.ts and the workspace's voice library:
//   voice.js          the page's module (app.js imports it on a computer's first Talk)
//   engine-worker.js  the worker the speech model runs in
// The packages come from ./node_modules (fetch_packages.mjs puts them there); run through ./build.sh.

import { existsSync, rmSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as esbuild from "esbuild";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LIBRARY = path.resolve(HERE, "../../../libs/workspace_voice/src");
const OUT = path.resolve(HERE, "../src/talk_to_write/static/voice");
const WORKER_FILE = "engine-worker.js";

// The library's files import their packages by name; they resolve from here, not from the library's own folder
// (which has no packages of its own outside a workspace build).
const packagesFromHere = {
  name: "packages-from-here",
  setup(build) {
    build.onResolve({ filter: /^[@a-z]/ }, async (args) => {
      if (!args.importer.startsWith(LIBRARY)) return undefined;
      return build.resolve(args.path, { kind: args.kind, resolveDir: HERE });
    });
  },
};

// The library starts its worker the way vite bundles one (``new URL("./engineWorker.ts", import.meta.url)``);
// here the worker is built on its own, beside the page's module.
const workerBesideModule = {
  name: "worker-beside-module",
  setup(build) {
    build.onLoad({ filter: /workerClient\.ts$/ }, (args) => {
      const source = readFileSync(args.path, "utf8");
      const pattern = /new URL\("\.\/engineWorker\.ts", import\.meta\.url\)/g;
      const count = source.match(pattern)?.length ?? 0;
      if (count === 0) throw new Error("workerClient.ts no longer starts its worker the way this build expects");
      return { contents: source.replace(pattern, `new URL("./${WORKER_FILE}", import.meta.url)`), loader: "ts" };
    });
  },
};

const common = {
  bundle: true,
  minify: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  legalComments: "none",
  logLevel: "warning",
  plugins: [packagesFromHere, workerBesideModule],
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
await esbuild.build({ ...common, entryPoints: [path.join(HERE, "voice.ts")], outfile: path.join(OUT, "voice.js") });
await esbuild.build({
  ...common,
  entryPoints: [path.join(LIBRARY, "engineWorker.ts")],
  outfile: path.join(OUT, WORKER_FILE),
});

// The runtime's own files (its WebAssembly, the detector's worklet and model) are not copied here: the app serves
// them from the workspace chat's build (runner.py, VOICE_RUNTIME_DIR). The bundle's ONNX Runtime code must match
// those files exactly, so run the library's own list of them (the vite plugin the chat's build uses) over the
// packages fetched here and check each against the chat's copy, byte for byte.
// CHAT_STATIC points elsewhere (another checkout's chat build) when this checkout has none.
const CHAT_RUNTIME = process.env.CHAT_STATIC ?? path.resolve(HERE, "../../chat/imbue/chat/static");
const plugin = path.join(HERE, ".runtime-assets.mjs");
await esbuild.build({
  entryPoints: [path.join(LIBRARY, "runtimeAssets.ts")],
  outfile: plugin,
  bundle: true,
  format: "esm",
  platform: "node",
  external: ["vite"],
  logLevel: "warning",
  plugins: [packagesFromHere],
  // The plugin finds the packages relative to itself: from here, ./node_modules.
  define: { "import.meta.url": JSON.stringify(pathToFileURL(plugin).href) },
});
const { voiceRuntimeAssets } = await import(pathToFileURL(plugin).href);
rmSync(plugin);
const mismatched = [];
let checked = 0;
voiceRuntimeAssets().generateBundle.call({
  emitFile({ fileName, source }) {
    const chatCopy = path.join(CHAT_RUNTIME, fileName);
    if (!existsSync(chatCopy)) return;
    checked += 1;
    if (!readFileSync(chatCopy).equals(Buffer.from(source))) mismatched.push(fileName);
  },
});
if (mismatched.length > 0) {
  throw new Error(`The chat's speech runtime differs from the one this bundle was built for: ${mismatched.join(", ")}. ` +
    "Rebuild the chat (cd system && npm run build), or check system/package-lock.json.");
}
console.log(checked > 0
  ? `voice: the chat's ${checked} speech runtime files match this bundle`
  : "voice: the chat isn't built here, so its speech runtime files weren't compared");
console.log(`voice: built into ${path.relative(process.cwd(), OUT)}`);
