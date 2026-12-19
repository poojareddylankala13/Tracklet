// A separate loopback-only database keeps Tracklet independent of Windows services.
import { MongoClient } from "mongodb";
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { createServer } from "node:net";
import { createApp } from "../server/app.js";
const [binary, folder] = process.argv.slice(2);
const host = "127.0.0.1",
  port = 3000,
  dbPort = 27137;
const base = "mongodb://" + host + ":" + dbPort + "/";
const url = "http://" + host + ":" + port;
let db,
  client,
  server,
  ownsDatabase = false,
  closing = false;
async function ensureFree(number) {
  const probe = createServer().listen(number, host);
  await once(probe, "listening");
  await new Promise((resolve) => probe.close(resolve));
}
async function close() {
  if (closing) return;
  closing = true;
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
  if (ownsDatabase && client && db?.exitCode === null) {
    try {
      await client
        .db("admin")
        .command(
          { shutdown: 1, force: true, timeoutSecs: 2 },
          { timeoutMS: 4000 },
        );
    } catch {
      /* shutdown closes the socket */
    }
  }
  await client?.close();
  if (db?.pid && db.exitCode === null && db.signalCode === null) {
    await Promise.race([
      once(db, "exit"),
      delay(6000, undefined, { ref: false }),
    ]);
    if (db.exitCode === null && db.signalCode === null) db.kill();
  }
}
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"])
  process.once(signal, () => close().finally(() => process.exit(0)));
let step =
  "Close any earlier Tracklet window. Ports 3000 and 27137 must be free.";
try {
  await ensureFree(port);
  await ensureFree(dbPort);
  step = "MongoDB could not start. Check " + join(folder, "mongo.log");
  mkdirSync(folder, { recursive: true });
  console.log("Starting local MongoDB...");
  const args = [
    "--dbpath",
    resolve(folder),
    "--port",
    String(dbPort),
    "--bind_ip",
    host,
    "--logpath",
    resolve(folder, "mongo.log"),
    "--logappend",
    "--wiredTigerCacheSizeGB",
    "0.25",
  ];
  if (process.platform !== "win32")
    args.push(
      "--nounixsocket",
      "--setParameter",
      "diagnosticDataCollectionEnabled=false",
    );
  db = spawn(binary, args, { stdio: "inherit", windowsHide: true });
  await once(db, "spawn");
  client = new MongoClient(base + "tracklet", {
    serverSelectionTimeoutMS: 25000,
  });
  await client.connect();
  const status = await client.db("admin").command({ serverStatus: 1 });
  if (Number(status.pid) !== db.pid) {
    await client.close();
    client = null;
    throw Error("Unexpected server");
  }
  ownsDatabase = true;
  step = "Could not verify the project build and tests.";
  console.log("Building the interface and running the tests...");
  const run = (args) =>
    execFileSync(process.execPath, args, {
      stdio: "inherit",
      env: { ...process.env, TEST_MONGODB_URI: base + "tracklet_test" },
    });
  run(["node_modules/vite/bin/vite.js", "build"]);
  run(["scripts/verify.js"]);
  step = "The HTTP server or database did not pass its readiness check.";
  const collection = client.db().collection("applications");
  await collection.createIndex({ applied: -1, _id: -1 });
  server = createApp(collection).listen(port, host);
  await once(server, "listening");
  const api = await fetch(url + "/api/applications");
  if (!api.ok || !Array.isArray(await api.json()) || !(await fetch(url)).ok)
    throw Error("HTTP");
  console.log(
    "Tracklet ready at " +
      url +
      "   |   Keep this window open. Press Ctrl+C to stop.",
  );
  if (process.platform === "win32")
    spawn(join(process.env.SystemRoot, "explorer.exe"), [url], {
      stdio: "ignore",
    }).on("error", () => console.log("Open " + url));
  db.once("exit", () => {
    if (!closing) {
      console.error("Database stopped.");
      process.exitCode = 1;
      void close();
    }
  });
} catch (error) {
  console.error(step, error.name);
  process.exitCode = 1;
  await close();
}
