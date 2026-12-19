import test from "node:test";
import assert from "node:assert/strict";
import { MongoClient, ObjectId } from "mongodb";
import { once } from "node:events";
import { validate } from "../schema.js";
import { createApp } from "../server/app.js";
const sample = {
  company: " Atlas ",
  role: "Engineer",
  applied: "2024-02-29",
  stage: "Applied",
  followUp: "2024-03-01",
};
test("trim fields and discard untrusted properties", () => {
  const row = validate({ ...sample, _id: 1, $set: {} });
  assert.equal(row.company, "Atlas");
  assert.equal(row._id, undefined);
  assert.equal(row.$set, undefined);
});
for (const bad of [
  { company: " " },
  { role: {} },
  { stage: "Other" },
  { applied: "2025-02-29" },
  { followUp: "2024-02-28" },
  { notes: "x".repeat(1501) },
]) {
  test("reject invalid " + Object.keys(bad)[0], () =>
    assert.throws(() => validate({ ...sample, ...bad })),
  );
}
async function serve(t, collection) {
  const server = createApp(collection).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return (method = "GET", path = "", body) =>
    fetch(
      "http://127.0.0.1:" + server.address().port + "/api/applications" + path,
      {
        method,
        headers: { "Content-Type": "application/json" },
        body: typeof body === "string" ? body : JSON.stringify(body),
      },
    );
}
test("malformed requests and database errors return safe JSON", async (t) => {
  const call = await serve(t, {
    find() {
      throw Error("private");
    },
  });
  assert.equal((await call("POST", "", "{")).status, 400);
  assert.equal(
    (await call("POST", "", { ...sample, notes: "x".repeat(26000) })).status,
    413,
  );
  assert.equal((await call("DELETE", "/bad")).status, 400);
  const response = await call();
  assert.equal(response.status, 503);
  assert.doesNotMatch(await response.text(), /private/);
});
test(
  "MongoDB HTTP lifecycle and persistence",
  { skip: !process.env.TEST_MONGODB_URI },
  async (t) => {
    const client = new MongoClient(process.env.TEST_MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    await client.connect();
    const collection = client.db().collection("test_" + new ObjectId());
    t.after(async () => {
      try {
        await collection.drop();
      } finally {
        await client.close();
      }
    });
    const call = await serve(t, collection);
    assert.equal(
      (await call("POST", "", { ...sample, stage: "bad" })).status,
      400,
    );
    assert.equal(await collection.countDocuments(), 0);
    const created = await call("POST", "", sample);
    assert.equal(created.status, 201);
    const item = await created.json();
    const path = "/" + item._id;
    assert.deepEqual(await (await call()).json(), [item]);
    assert.equal(
      (await call("PUT", path, { ...sample, stage: "Interview" })).status,
      200,
    );
    assert.equal(
      (await collection.findOne({ _id: new ObjectId(item._id) })).stage,
      "Interview",
    );
    assert.equal((await call("DELETE", path)).status, 204);
    assert.equal((await call("DELETE", path)).status, 404);
    assert.equal((await call("PUT", path, sample)).status, 404);
    assert.deepEqual(await (await call()).json(), []);
  },
);
