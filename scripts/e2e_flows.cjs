/*
 * E2E alur unggah CSV/XLSX + regresi Tips pada build statis (out/).
 * Jalankan static server lebih dulu: node scripts/serve_static.cjs
 * Lalu: node scripts/e2e_flows.cjs
 */
const fs = require("fs");
const path = require("path");
const JSZip = require("jszip");
const { chromium } = require("../.tmp-playwright/node_modules/playwright-core");

const BASE = process.env.BASE_URL || "http://localhost:3100";
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, ".tmp-e2e", "flows");
fs.mkdirSync(OUT, { recursive: true });

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];

(async () => {
  const browser = await chromium.launch({
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    headless: true,
    args: ["--disable-gpu", "--no-sandbox"],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    acceptDownloads: true,
    locale: "id-ID",
  });
  const page = await context.newPage();
  let tipsPage = null;
  const logHttpErrors = (target) => {
    target.on("response", (response) => {
      if (response.status() >= 400) console.log("HTTP", response.status(), response.url());
    });
  };
  logHttpErrors(page);
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(String(error)));
  page.on("requestfailed", (request) => {
    failedRequests.push(`${request.url()} :: ${request.failure()?.errorText}`);
  });

  const step = async (name, fn) => {
    console.log(`\n--- ${name} ---`);
    await fn();
  };

  const waitTrainingDone = async () => {
    await page.getByText("PELATIHAN SELESAI").first().waitFor({ timeout: 300000 });
    await page.getByRole("button", { name: /Lihat hasil/i }).first().click();
    await page.getByRole("heading", { name: "Model terbaik sudah dipilih." }).waitFor({ timeout: 60000 });
    await page.waitForTimeout(500);
  };

  const download = async (buttonName, timeout = 120000) => {
    const downloadPromise = page.waitForEvent("download", { timeout });
    await page.getByRole("button", { name: buttonName }).click();
    const item = await downloadPromise;
    const file = path.join(OUT, item.suggestedFilename());
    await item.saveAs(file);
    console.log(`${buttonName}: ${item.suggestedFilename()} (${fs.statSync(file).size} bytes)`);
    return file;
  };

  try {
    await step("Landing page statis", async () => {
      await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
      const heading = await page.locator("h1").first().innerText();
      console.log("H1:", heading.replace(/\s+/g, " ").slice(0, 120));
      await page.screenshot({ path: path.join(OUT, "00-landing.png"), fullPage: false });
    });

    await step("Unggah CSV", async () => {
      await page.goto(`${BASE}/studio/`, { waitUntil: "networkidle" });
      await page.getByText("Mulai dari data Anda.").waitFor({ timeout: 30000 });
      await page.locator('input[type="file"]').setInputFiles(path.join(ROOT, ".tmp-gen", "upload-test.csv"));
      await page.getByText("upload-test.csv").first().waitFor({ timeout: 60000 });
      await page.getByRole("heading", { name: "Apa yang ingin diprediksi?" }).waitFor({ timeout: 30000 });
      const body = await page.locator("body").innerText();
      console.log("Target membeli:", body.includes("Target: membeli"));
      console.log("Klasifikasi:", body.includes("Klasifikasi"));
      console.log("Missing value terdeteksi:", body.includes("2 kolom dengan missing value"));
      console.log("Koma dalam kutip aman:", body.includes("suka, sering"));
      await page.screenshot({ path: path.join(OUT, "01-csv-config.png"), fullPage: true });
    });

    await step("Latih model dari CSV", async () => {
      const trainButton = page.getByRole("button", { name: /Latih \d+ model/ }).first();
      console.log("Tombol:", (await trainButton.innerText()).replace(/\s+/g, " "));
      await trainButton.click();
      await waitTrainingDone();
      const body = await page.locator("body").innerText();
      console.log("Halaman hasil terbuka:", body.includes("Model terbaik sudah dipilih."));
      console.log("Label kelas asli (tidak/ya):", /PREDIKSI[\s\S]{0,80}tidak/.test(body) && /\bya\b/.test(body));
      await page.screenshot({ path: path.join(OUT, "02-csv-results.png"), fullPage: true });
    });

    await step("Prediksi manual dari CSV", async () => {
      await page.getByRole("button", { name: /Prediksi manual/i }).first().click();
      await page.getByRole("button", { name: "Contoh acak" }).click();
      await page.waitForTimeout(400);
      await page.getByRole("button", { name: "Prediksi sekarang" }).click();
      await page.getByText("Kelas teratas").first().waitFor({ timeout: 60000 });
      const prediction = await page.locator("body").innerText();
      console.log("Prediksi kelas tampil:", prediction.includes("Kelas teratas"));
      await page.screenshot({ path: path.join(OUT, "03-csv-prediction.png"), fullPage: true });
    });

    await step("Ekspor PDF dari CSV", async () => {
      await page.getByRole("button", { name: /Lanjut ekspor/i }).first().click();
      await page.getByText("Bawa pulang hasilnya.").waitFor({ timeout: 30000 });
      const file = await download(/Unduh PDF/i, 60000);
      const head = fs.readFileSync(file).subarray(0, 5).toString();
      console.log("PDF valid:", head === "%PDF-");
      const treeText = await page.locator("body").innerText();
      console.log("Daftar 13 file:", treeText.includes("13 file dalam paket lengkap"));
    });

    await step("Unggah XLSX (ganti dataset)", async () => {
      await page.locator('nav[aria-label="Langkah studio"] button').first().click();
      await page.getByText("Mulai dari data Anda.").waitFor({ timeout: 30000 });
      await page.locator('input[type="file"]').setInputFiles(path.join(ROOT, ".tmp-gen", "upload-test.xlsx"));
      await page.getByText("upload-test.xlsx").first().waitFor({ timeout: 60000 });
      await page.getByRole("heading", { name: "Apa yang ingin diprediksi?" }).waitFor({ timeout: 30000 });
      const body = await page.locator("body").innerText();
      console.log("Baris xlsx:", body.includes("64 baris · 7 kolom"));
      console.log("Target auto:", body.includes("Target: membeli"));
      console.log("Peringatan sheet pertama:", body.includes("sheet pertama"));
      await page.screenshot({ path: path.join(OUT, "04-xlsx-config.png"), fullPage: true });
    });

    await step("Regresi Tips (static build)", async () => {
      await page.close();
      const page2 = await context.newPage();
      tipsPage = page2;
      logHttpErrors(page2);
      page2.on("console", (message) => {
        if (message.type() === "error") consoleErrors.push(message.text());
      });
      page2.on("pageerror", (error) => pageErrors.push(String(error)));
      await page2.goto(`${BASE}/studio/?sample=tips`, { waitUntil: "networkidle" });
      const trainButton = page2.getByRole("button", { name: /Latih \d+ model/ }).first();
      await trainButton.waitFor({ timeout: 60000 });
      const configBody = await page2.locator("body").innerText();
      console.log("Target tip:", configBody.includes("Target: tip"));
      console.log("Regresi:", configBody.includes("Regresi"));
      await page2.screenshot({ path: path.join(OUT, "05-tips-config.png"), fullPage: true });
      await trainButton.click();
      await page2.getByText("PELATIHAN SELESAI").first().waitFor({ timeout: 300000 });
      await page2.getByRole("button", { name: /Lihat hasil/i }).first().click();
      await page2.getByRole("heading", { name: "Model terbaik sudah dipilih." }).waitFor({ timeout: 60000 });
      const body = await page2.locator("body").innerText();
      console.log("Metrik R² terlihat:", /R²/.test(body));
      await page2.screenshot({ path: path.join(OUT, "06-tips-results.png"), fullPage: true });

      await page2.getByRole("button", { name: /Prediksi manual/i }).first().click();
      await page2.getByRole("button", { name: "Contoh acak" }).click();
      await page2.waitForTimeout(400);
      await page2.getByRole("button", { name: "Prediksi sekarang" }).click();
      await page2.getByText("Nilai prediksi").first().waitFor({ timeout: 60000 });
      console.log("Nilai prediksi regresi tampil:", /NILAI PREDIKSI/i.test(await page2.locator("body").innerText()));
      await page2.screenshot({ path: path.join(OUT, "07-tips-prediction.png"), fullPage: true });

      await page2.getByRole("button", { name: /Lanjut ekspor/i }).first().click();
      await page2.getByText("Bawa pulang hasilnya.").waitFor({ timeout: 30000 });
      const downloadPromise = page2.waitForEvent("download", { timeout: 180000 });
      await page2.getByRole("button", { name: /Unduh paket lengkap/i }).click();
      const item = await downloadPromise;
      const bundle = path.join(OUT, item.suggestedFilename());
      await item.saveAs(bundle);
      const zip = await JSZip.loadAsync(fs.readFileSync(bundle));
      const names = Object.keys(zip.files).sort();
      console.log("Bundle:", item.suggestedFilename(), fs.statSync(bundle).size, "bytes");
      console.log("Jumlah file:", names.length);
      console.log("Berisi model.joblib:", names.includes("model.joblib"));
      console.log("Berisi laporan PDF:", names.includes("laporan_model.pdf"));
      console.log("Berisi riwayat prediksi:", names.includes("riwayat_prediksi.csv"));
      await page2.screenshot({ path: path.join(OUT, "08-tips-export.png"), fullPage: true });
      tipsPage = null;
      await page2.close();
    });

    console.log("\n=== Console errors ===");
    console.log(consoleErrors.length ? consoleErrors.join("\n") : "(none)");
    console.log("=== Page errors ===");
    console.log(pageErrors.length ? pageErrors.join("\n") : "(none)");
    console.log("=== Failed requests ===");
    console.log(failedRequests.length ? failedRequests.join("\n") : "(none)");
  } catch (error) {
    console.error("\nE2E FLOWS GAGAL:", error);
    await page.screenshot({ path: path.join(OUT, "99-failure.png"), fullPage: true }).catch(() => {});
    if (tipsPage) {
      await tipsPage.screenshot({ path: path.join(OUT, "99-failure-tips.png"), fullPage: true }).catch(() => {});
    }
    console.log("Console errors:", consoleErrors);
    console.log("Page errors:", pageErrors);
    console.log("Failed requests:", failedRequests);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
