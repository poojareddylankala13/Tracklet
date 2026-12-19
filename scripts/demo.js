import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const read = (file) => readFileSync(join("dist", file), "utf8");
const html = read("index.html")
  .replace(
    /<link[^>]*href="([^"]+\.css)"[^>]*>/g,
    (_, file) => "<style>" + read(file) + "</style>",
  )
  .replace(
    /<script[^>]*src="([^"]+\.js)"[^>]*><\/script>/g,
    (_, file) =>
      '<script type="module">' +
      read(file).replace(/<\/script/gi, "<\\/script") +
      "</script>",
  );
if (html.includes("/assets/index-") || !html.includes("Offline demo"))
  throw Error("Unexpected build output");
writeFileSync("DEMO.html", html);
