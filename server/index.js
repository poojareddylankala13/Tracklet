import { MongoClient } from "mongodb";
import { createApp } from "./app.js";
import { once } from "node:events";
import { existsSync } from "node:fs";

const port = Number(process.env.PORT || 3000);
let client;
let step = "Check PORT and run npm run build.";
try {
  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    !existsSync("dist/index.html")
  )
    throw new Error();
  step = "Check MongoDB and MONGODB_URI.";
  client = new MongoClient(
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/tracklet",
    { serverSelectionTimeoutMS: 5000 },
  );
  await client.connect();
  const collection = client.db().collection("applications");
  await collection.createIndex({ applied: -1, _id: -1 });
  step = "Check that port " + port + " is available.";
  const server = createApp(collection).listen(port, "127.0.0.1");
  await once(server, "listening");
  console.log("Tracklet at http://127.0.0.1:" + port);
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => server.close(() => client.close()));
} catch {
  // Driver parsing errors can contain connection information.
  console.error("Cannot start Tracklet. " + step);
  await client?.close();
  process.exitCode = 1;
}
