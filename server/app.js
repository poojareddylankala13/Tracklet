import express from "express";
import { ObjectId } from "mongodb";
import { validate } from "../schema.js";

export function createApp(collection) {
  const app = express();
  app.disable("x-powered-by");
  // This is a loopback-only tool. Reject foreign hosts and browser origins.
  app.use((req, res, next) => {
    res.set({
      "Content-Security-Policy":
        "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cross-Origin-Resource-Policy": "same-origin",
    });
    const host = req.get("host");
    const origin = req.get("origin");
    if (
      !/^(127\.0\.0\.1|localhost)(:\d{1,5})?$/i.test(host || "") ||
      (origin && origin !== "http://" + host)
    ) {
      return res.status(403).json({ error: "Local requests only." });
    }
    next();
  });
  app.use(express.json({ limit: "24kb" }));
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.param("id", (req, res, next, id) => {
    if (!/^[a-f0-9]{24}$/i.test(id))
      return res.status(400).json({ error: "Invalid application ID." });
    req.filter = { _id: new ObjectId(id) };
    next();
  });
  function parse(req, res, next) {
    try {
      req.application = validate(req.body);
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }
    next();
  }
  const missing = (res) =>
    res
      .status(404)
      .json({ error: "Application no longer exists. Refresh the page." });
  app.get("/api/applications", async (req, res) => {
    res.json(await collection.find().sort({ applied: -1, _id: -1 }).toArray());
  });
  app.post("/api/applications", parse, async (req, res) => {
    const item = req.application;
    const { insertedId } = await collection.insertOne(item);
    res.status(201).json({ ...item, _id: insertedId });
  });
  app.put("/api/applications/:id", parse, async (req, res) => {
    const item = await collection.findOneAndUpdate(
      req.filter,
      { $set: req.application },
      { returnDocument: "after" },
    );
    if (!item) return missing(res);
    res.json(item);
  });
  app.delete("/api/applications/:id", async (req, res) => {
    const result = await collection.deleteOne(req.filter);
    if (!result.deletedCount) return missing(res);
    res.status(204).end();
  });
  app.use("/api", (req, res) =>
    res.status(404).json({ error: "Unknown endpoint." }),
  );
  app.use(express.static("dist"));
  app.use((err, req, res, next) => {
    if (err.status === 413)
      return res.status(413).json({ error: "Request too large." });
    if (err.status >= 400 && err.status < 500)
      return res.status(400).json({ error: "Invalid request body." });
    console.error("Database operation failed", err.name);
    res.status(503).json({ error: "Database unavailable. Please try again." });
  });
  return app;
}
