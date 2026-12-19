// Bootstrap with the existing Node 20 installation. Keep portable tools out of Git.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { execFileSync, spawnSync } = require("node:child_process");
const { join } = path;
const home = join(process.env.LOCALAPPDATA || ".", "Tracklet", "tools");
const nodeName = "node-v24.24.0-win-x64";
const mongoName = "mongodb-win32-x86_64-windows-8.0.40";
const nodeDir = join(home, nodeName);
const mongoDir = join(home, mongoName);
const node = join(nodeDir, "node.exe");
const npm = join(nodeDir, "node_modules", "npm", "bin", "npm-cli.js");
const mongo = join(mongoDir, "bin", "mongod.exe");
const system = join(process.env.SystemRoot || "C:\\Windows", "System32");
function execute(exe, args) {
  execFileSync(exe, args, { stdio: "inherit" });
}
function hash(file) {
  const fd = fs.openSync(file, "r");
  try {
    const h = createHash("sha256"),
      block = Buffer.alloc(1024 * 1024);
    let n;
    while ((n = fs.readSync(fd, block, 0, block.length, null)))
      h.update(block.subarray(0, n));
    return h.digest("hex");
  } finally {
    fs.closeSync(fd);
  }
}
function install(name, url, checksum, files) {
  const ready = () =>
    Object.entries(files).every(([file, expected]) => {
      const location = join(home, name, file);
      return fs.existsSync(location) && hash(location) === expected;
    });
  if (ready()) return;
  const temp = fs.mkdtempSync(join(home, "setup-"));
  const archive = join(temp, "download.zip");
  try {
    console.log("Downloading " + name + " ...");
    execute(join(system, "curl.exe"), [
      "--fail",
      "--location",
      "--proto",
      "=https",
      "--retry",
      "2",
      "--progress-bar",
      "--output",
      archive,
      url,
    ]);
    if (hash(archive) !== checksum)
      throw Error("Archive checksum mismatch for " + name);
    execute(join(system, "tar.exe"), ["-xf", archive, "-C", temp]);
    const dest = join(home, name);
    if (fs.existsSync(dest)) fs.renameSync(dest, dest + "-old-" + Date.now());
    fs.renameSync(join(temp, name), dest);
    if (!ready())
      throw Error("Extracted files failed verification for " + name);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
function main() {
  if (process.platform !== "win32" || process.arch !== "x64")
    throw Error("Use 64-bit Windows and x64 Node for this launcher.");
  process.chdir(join(__dirname, ".."));
  fs.mkdirSync(home, { recursive: true });
  install(
    nodeName,
    "https://nodejs.org/dist/v24.24.0/" + nodeName + ".zip",
    "97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc",
    {
      "node.exe":
        "48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e",
      "node_modules/npm/bin/npm-cli.js":
        "3ce7cba6f5128dd5f54c98b6a5036b0f850496878cc2e21044b675fe3c594e3e",
    },
  );
  process.env.PATH = nodeDir + ";" + process.env.PATH;
  const marker = "node_modules/.tracklet-installed";
  const lock = hash("package-lock.json");
  if (
    !fs.existsSync(marker) ||
    fs.readFileSync(marker, "utf8") !== lock ||
    !fs.existsSync("node_modules/vite/bin/vite.js")
  ) {
    console.log("Installing project dependencies...");
    execute(node, [npm, "ci", "--include=dev", "--no-fund", "--no-audit"]);
    fs.writeFileSync(marker, lock);
  }
  install(
    mongoName,
    "https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-8.0.40.zip",
    "24f564e8287ffde78bf7504452ca077f81e3f9f80412fac52b278691da9b2720",
    {
      "bin/mongod.exe":
        "5dbbe39532f8b6d7b97159b918c283ab0ddb86f09a2c836b10bab2b01fff7da0",
      "bin/vc_redist.x64.exe":
        "37ed59a66699c0e5a7ebeef7352d7c1c2ed5ede7212950a1b0a8ee289af4a95b",
    },
  );
  if (spawnSync(mongo, ["--version"], { stdio: "ignore" }).status !== 0) {
    console.log(
      "MongoDB needs the Microsoft Visual C++ runtime. Complete the Microsoft installer if prompted.",
    );
    execute(join(mongoDir, "bin", "vc_redist.x64.exe"), []);
  }
  execute(node, [
    "scripts/portable.js",
    mongo,
    join(process.env.LOCALAPPDATA, "Tracklet", "database"),
  ]);
}
if (require.main === module)
  try {
    main();
  } catch (error) {
    console.error(
      error.status != null
        ? "Startup stopped. See the message above."
        : error.message,
    );
    process.exitCode = 1;
  }
module.exports = { hash };
