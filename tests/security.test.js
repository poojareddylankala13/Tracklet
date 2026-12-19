import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../server/app.js";
import { get } from "node:http";
test("accept local requests and reject foreign host or origin before data access", async (t) => {
  const server = createApp({}).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port + "/api/unknown";
  function probe(headers) {
    return new Promise((resolve, reject) =>
      get(url, { headers }, (res) => {
        res.resume();
        resolve(res);
      }).on("error", reject),
    );
  }
  const local = await probe({ Origin: new URL(url).origin });
  assert.equal(local.statusCode, 404);
  assert.match(
    local.headers["content-security-policy"],
    /frame-ancestors 'none'/,
  );
  assert.equal((await probe({ Host: "outside.example" })).statusCode, 403);
  assert.equal(
    (await probe({ Origin: "https://outside.example" })).statusCode,
    403,
  );
});
