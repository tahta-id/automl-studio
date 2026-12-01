const fs = require("fs");
const path = require("path");
const { generatePdfReport } = require("../.tmp-gen/pdf/generate-pdf.js");

async function main() {
  const fixturePath = process.argv[2];
  const outPath = process.argv[3] || ".tmp-gen/report.pdf";
  if (!fixturePath) {
    console.error("Usage: node scripts/test_pdf_report.cjs <fixture.json> [out.pdf]");
    process.exit(1);
  }
  const fixture = JSON.parse(fs.readFileSync(fixturePath, "utf8"));
  const { dataset, config, report } = fixture;
  const history = [
    {
      id: "pred-1",
      createdAt: new Date().toISOString(),
      values: Object.fromEntries(report.features.map((feature, index) => [feature, String(index + 1)])),
      result:
        report.task === "classification"
          ? {
              task: report.task,
              value: report.datasetInfo.classes?.[0] ?? "kelas-a",
              confidence: 0.92,
              probabilities: [
                { label: report.datasetInfo.classes?.[0] ?? "kelas-a", probability: 0.92 },
                { label: report.datasetInfo.classes?.[1] ?? "kelas-b", probability: 0.08 },
              ],
            }
          : { task: report.task, value: 3.75 },
    },
  ];
  const output = generatePdfReport({
    dataset,
    config,
    report,
    history,
    manualValues: history[0].values,
  });
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const buffer = Buffer.from(await output.blob.arrayBuffer());
  fs.writeFileSync(outPath, buffer);
  if (buffer.subarray(0, 5).toString() !== "%PDF-") {
    throw new Error("Output bukan PDF valid");
  }
  console.log(`PDF: ${outPath}`);
  console.log(`Filename: ${output.filename}`);
  console.log(`Pages: ${output.pageCount}`);
  console.log(`Size: ${(buffer.length / 1024).toFixed(1)} KB`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
