import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const toolingRoot = path.join(repositoryRoot, "tooling", "firestore-emulator");
const packagePath = path.join(toolingRoot, "package.json");
const lockPath = path.join(toolingRoot, "package-lock.json");
const installMarkerPath = path.join(toolingRoot, "node_modules", ".lockfile-sha256");
const packageJson = JSON.parse(readFileSync(packagePath, "utf8"));
const packageLock = readFileSync(lockPath);
const lockHash = createHash("sha256").update(packageLock).digest("hex");
const firebasePackagePath = path.join(
  toolingRoot,
  "node_modules",
  "firebase-tools",
  "package.json",
);
const firebaseCliPath = path.join(
  toolingRoot,
  "node_modules",
  "firebase-tools",
  "lib",
  "bin",
  "firebase.js",
);

let installedVersion;
if (existsSync(firebasePackagePath)) {
  installedVersion = JSON.parse(readFileSync(firebasePackagePath, "utf8")).version;
}

const installIsCurrent =
  installedVersion === packageJson.devDependencies["firebase-tools"] &&
  existsSync(firebaseCliPath) &&
  existsSync(installMarkerPath) &&
  readFileSync(installMarkerPath, "utf8") === lockHash;

if (!installIsCurrent) {
  const install = spawnSync("npm", ["ci"], {
    cwd: toolingRoot,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  if (install.error) throw install.error;
  if (install.status !== 0) process.exit(install.status ?? 1);
  writeFileSync(installMarkerPath, lockHash);
}

const testCommand = [
  "node",
  "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
  "--experimental-strip-types",
  "--test",
  "test/firestore-rules.test.mjs",
].join(" ");

const test = spawnSync(
  process.execPath,
  [
    firebaseCliPath,
    "emulators:exec",
    "--only",
    "firestore",
    "--project",
    "demo-workoutplan-rules",
    testCommand,
  ],
  { cwd: repositoryRoot, stdio: "inherit" },
);

if (test.error) throw test.error;
process.exit(test.status ?? 1);
