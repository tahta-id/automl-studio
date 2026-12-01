const fs = require("fs");
const path = require("path");
const { chromium } = require("../.tmp-playwright/node_modules/playwright-core");

const BASE = process.env.BASE_URL || "http://localhost:3000";

const ROOT = __dirname ? path.resolve(__dirname, "..") : process.cwd();
const OUT = path.join(ROOT, ".tmp-e2e");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];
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

  try {
    await step("Buka studio dengan sample iris", async () => {
      await page.goto(`${BASE}/studio/?sample=iris`, { waitUntil: "networkidle" });
      await page.getByText(/Latih \d+ model/).first().waitFor({ timeout: 60000 });
      await page.screenshot({ path: path.join(OUT, "01-config-auto.png"), fullPage: true });
      console.log("Dataset contoh termuat dan konfigurasi otomatis terbuka.");
    });

    await step("Verifikasi konfigurasi target", async () => {
      await page.screenshot({ path: path.join(OUT, "02-config.png"), fullPage: true });
      const targetText = await page.locator("body").innerText();
      console.log("Target species terlihat:", targetText.includes("species"));
      console.log("Jenis tugas klasifikasi:", targetText.includes("Klasifikasi"));
    });

    await step("Mulai pelatihan Pyodide", async () => {
      const trainButton = page.getByRole("button", { name: /Latih \d+ model|Latih ulang model/i }).first();
      await trainButton.waitFor({ timeout: 30000 });
      console.log("Tombol:", (await trainButton.innerText()).replace(/\s+/g, " "));
      await trainButton.click();
      await page.waitForTimeout(3000);
      await page.screenshot({ path: path.join(OUT, "03-training-start.png"), fullPage: true });

      // Tunggu sampai pelatihan selesai (Pyodide + 6 model), lalu buka halaman hasil.
      await page.getByText("PELATIHAN SELESAI").first().waitFor({ timeout: 300000 });
      await page.screenshot({ path: path.join(OUT, "04-training-done.png"), fullPage: true });
      await page.getByRole("button", { name: /Lihat hasil/i }).first().click();
      await page.getByRole("heading", { name: "Model terbaik sudah dipilih." }).waitFor({ timeout: 30000 });
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(OUT, "04-results.png"), fullPage: true });
      const body = await page.locator("body").innerText();
      const bestMatch = body.match(/MODEL TERBAIK[\s\S]{0,120}/i);
      console.log("Hasil terlihat. Cuplikan:", bestMatch ? bestMatch[0].replace(/\s+/g, " ") : "-");
    });

    await step("Buka prediksi manual", async () => {
      await page.getByRole("button", { name: /Prediksi manual/i }).first().click();
      await page.getByRole("button", { name: "Prediksi sekarang" }).waitFor({ timeout: 30000 });
      await page.getByRole("button", { name: /Contoh acak/i }).first().click();
      await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(OUT, "05-predict-form.png"), fullPage: true });
    });

    await step("Jalankan prediksi", async () => {
      await page.getByRole("button", { name: "Prediksi sekarang" }).click();
      await page.waitForTimeout(1200);
      await page.getByText(/Kelas teratas:|Nilai prediksi/i).first().waitFor({ timeout: 60000 });
      await page.screenshot({ path: path.join(OUT, "06-prediction.png"), fullPage: true });
      const text = await page.locator("body").innerText();
      console.log("Prediksi:", text.includes("Kelas teratas") || text.includes("Nilai prediksi"));
    });

    await step("Buka ekspor", async () => {
      await page.getByRole("button", { name: /Lanjut ekspor/i }).first().click();
      await page.getByText("Bawa pulang hasilnya").waitFor({ timeout: 30000 });
      await page.screenshot({ path: path.join(OUT, "07-export.png"), fullPage: true });
    });

    await step("Unduh PDF", async () => {
      const downloadPromise = page.waitForEvent("download", { timeout: 60000 });
      await page.getByRole("button", { name: /Unduh PDF/i }).click();
      const download = await downloadPromise;
      const file = path.join(OUT, download.suggestedFilename());
      await download.saveAs(file);
      console.log("PDF:", download.suggestedFilename(), fs.statSync(file).size, "bytes");
    });

    await step("Unduh ZIP kode", async () => {
      const downloadPromise = page.waitForEvent("download", { timeout: 60000 });
      await page.getByRole("button", { name: /Unduh ZIP/i }).click();
      const download = await downloadPromise;
      const file = path.join(OUT, download.suggestedFilename());
      await download.saveAs(file);
      console.log("ZIP:", download.suggestedFilename(), fs.statSync(file).size, "bytes");
    });

    await step("Unduh paket lengkap", async () => {
      const downloadPromise = page.waitForEvent("download", { timeout: 120000 });
      await page.getByRole("button", { name: /Unduh paket lengkap/i }).click();
      const download = await downloadPromise;
      const file = path.join(OUT, download.suggestedFilename());
      await download.saveAs(file);
      console.log("BUNDLE:", download.suggestedFilename(), fs.statSync(file).size, "bytes");
      await page.screenshot({ path: path.join(OUT, "08-export-done.png"), fullPage: true });
    });

    console.log("\n=== Console errors ===");
    console.log(consoleErrors.length ? consoleErrors.join("\n") : "(none)");
    console.log("=== Page errors ===");
    console.log(pageErrors.length ? pageErrors.join("\n") : "(none)");
    console.log("=== Failed requests ===");
    console.log(failedRequests.length ? failedRequests.join("\n") : "(none)");
  } catch (error) {
    console.error("\nE2E GAGAL:", error);
    await page.screenshot({ path: path.join(OUT, "99-failure.png"), fullPage: true }).catch(() => {});
    console.log("Console errors:", consoleErrors);
    console.log("Page errors:", pageErrors);
    console.log("Failed requests:", failedRequests);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
