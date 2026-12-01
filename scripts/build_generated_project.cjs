const fs = require("fs");
const path = require("path");
const { buildProjectFiles, projectBaseName } = require("../.tmp-gen/cjs/generate-code.js");

const fixturePath = process.argv[2];
const outDir = process.argv[3];
if (!fixturePath || !outDir) {
  console.error("Usage: node scripts/build_generated_project.cjs <fixture.json> <out-dir>");
  process.exit(1);
}

const fixture = JSON.parse(fs.readFileSync(fixturePath, "utf8"));
const files = buildProjectFiles(fixture);
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
for (const file of files) {
  fs.writeFileSync(path.join(outDir, file.name), file.content, "utf8");
}
console.log(`Project: ${projectBaseName(fixture)}`);
console.log(`Files (${files.length}):`);
for (const file of files) {
  console.log(`  ${file.name.padEnd(26)} ${Buffer.byteLength(file.content, "utf8")} bytes`);
}
console.log(`Out: ${outDir}`);
