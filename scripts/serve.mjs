#!/usr/bin/env node
// A small static file server for tests and local checks. No dependencies.
//
//   node scripts/serve.mjs [DIR] [--port 4173]
//
// It serves DIR (default: dist) like the production host does: `/about/`
// serves `about/index.html`, `/about` redirects to `/about/`, and unknown
// paths get `404.html` with status 404 when the site has one.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const args = process.argv.slice(2);
let dir = "dist";
let port = 4173;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--port") port = Number(args[++i]);
  else dir = args[i];
}
const root = path.resolve(dir);

const TYPES = {
  ".avif": "image/avif",
  ".css": "text/css; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

const isFile = (file) => fs.statSync(file, { throwIfNoEntry: false })?.isFile();

function send(res, status, file, headers = {}) {
  res.writeHead(status, {
    "Content-Type":
      TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream",
    "Cache-Control": "no-store",
    ...headers,
  });
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400).end("Bad request");
    return;
  }
  const file = path.join(root, path.normalize(pathname));
  if (file !== root && !file.startsWith(root + path.sep)) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  if (pathname.endsWith("/") && isFile(path.join(file, "index.html"))) {
    send(res, 200, path.join(file, "index.html"));
  } else if (!pathname.endsWith("/") && isFile(file)) {
    send(res, 200, file);
  } else if (!pathname.endsWith("/") && isFile(path.join(file, "index.html"))) {
    res.writeHead(301, { Location: `${url.pathname}/${url.search}` }).end();
  } else if (isFile(path.join(root, "404.html"))) {
    send(res, 404, path.join(root, "404.html"));
  } else {
    res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(
    `Serving ${path.relative(process.cwd(), root) || "."} at http://127.0.0.1:${port}/`,
  );
});
