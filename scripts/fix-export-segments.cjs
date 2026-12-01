/*
 * Workaround bug static export Next.js 16 di Windows:
 * file RSC segmen ditulis sebagai folder bersarang (mis. out/studio/__next.studio/__PAGE__.txt)
 * padahal browser meminta nama datar (out/studio/__next.studio.__PAGE__.txt).
 * Lihat: https://github.com/vercel/next.js/issues/92339
 *
 * Skrip ini meratakan folder segmen `__next.*` menjadi file dengan nama bertitik.
 */
const fs = require("fs");
const path = require("path");

const OUT = path.resolve(__dirname, "..", "out");
let moved = 0;

function flattenSegments(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (!entry.isDirectory()) continue;

    if (entry.name.startsWith("__next")) {
      const files = fs.readdirSync(full, { withFileTypes: true });
      for (const file of files) {
        if (!file.isFile()) continue;
        const target = path.join(dir, `${entry.name}.${file.name}`);
        fs.renameSync(path.join(full, file.name), target);
        moved += 1;
      }
      const rest = fs.readdirSync(full);
      if (rest.length === 0) {
        fs.rmdirSync(full);
        continue;
      }
    }

    flattenSegments(full);
  }
}

if (!fs.existsSync(OUT)) {
  console.error("Folder out/ tidak ditemukan. Jalankan next build terlebih dahulu.");
  process.exit(1);
}

flattenSegments(OUT);
console.log(`RSC segment paths dirapikan: ${moved} file.`);
