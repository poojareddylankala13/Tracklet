// Require real database coverage in the full verification command.
// Never infer a test database from an Atlas or personal connection string.
import { spawnSync } from "node:child_process";
const env = { ...process.env };
env.TEST_MONGODB_URI ||= "mongodb://127.0.0.1:27017/tracklet_test";
const run = spawnSync(process.execPath, ["--test", "tests/*.test.js"], {
  env,
  stdio: "inherit",
});
process.exitCode = run.status ?? 1;
