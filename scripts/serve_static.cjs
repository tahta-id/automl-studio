/* Server statis sederhana untuk menguji hasil `next build` (folder out/). */
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "out");
const PORT = Number(process.env.PORT || 3100);
const PREFIX = (process.env.MOUNT_PREFIX || "").replace(/\/+$/, "");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".pdf": "application/pdf",
};

function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  let filePath = path.normalize(path.join(ROOT, clean));
  if (!filePath.startsWith(ROOT)) return null;
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    const index = path.join(filePath, "index.html");
    if (fs.existsSync(index)) return index;
    return null;
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) return filePath;
  // trailingSlash: /studio -> /studio/index.html
  const html = `${filePath}.html`;
  if (fs.existsSync(html)) return html;
  const dirIndex = path.join(filePath, "index.html");
  if (fs.existsSync(dirIndex)) return dirIndex;
  return null;
}

const server = http.createServer((request, response) => {
  let urlPath = (request.url || "/").split("?")[0];
  if (PREFIX) {
    if (urlPath === PREFIX || urlPath === `${PREFIX}/`) {
      urlPath = "/";
    } else if (urlPath.startsWith(`${PREFIX}/`)) {
      urlPath = urlPath.slice(PREFIX.length) || "/";
    } else {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Not found");
      return;
    }
  }
  const filePath = resolveFile(urlPath);
  if (!filePath) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  response.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  fs.createReadStream(filePath).pipe(response);
});

server.listen(PORT, () => {
  console.log(`Static server: http://localhost:${PORT} (root: ${ROOT})`);
});
