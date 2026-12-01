/* Audit responsif: alur utama pada viewport mobile 390x844 + landing desktop. */
const fs = require("fs");
const path = require("path");
const { chromium } = require("../.tmp-playwright/node_modules/playwright-core");

const BASE = process.env.BASE_URL || "http://localhost:3100";
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, ".tmp-e2e", "responsive");
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch({
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    headless: true,
    args: ["--disable-gpu", "--no-sandbox"],
  });

  const overflow = async (page, label) => {
    const value = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    console.log(`Overflow horizontal ${label}: ${value}px`);
    return value;
  };

  try {
    const mobile = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      locale: "id-ID",
    });
    const page = await mobile.newPage();
    const errors = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(String(error)));

    console.log("\n--- Mobile: landing ---");
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await overflow(page, "landing");
    await page.screenshot({ path: path.join(OUT, "m01-landing.png"), fullPage: true });

    console.log("\n--- Mobile: buka studio via tombol ---");
    await page.getByRole("link", { name: /Mulai Sekarang/i }).first().click();
    await page.getByText("Mulai dari data Anda.").waitFor({ timeout: 30000 });
    await overflow(page, "upload");
    await page.screenshot({ path: path.join(OUT, "m02-upload.png"), fullPage: true });

    console.log("\n--- Mobile: konfigurasi sample iris ---");
    await page.goto(`${BASE}/studio/?sample=iris`, { waitUntil: "domcontentloaded" });
    const trainButton = page.getByRole("button", { name: /Latih \d+ model/ }).first();
    await trainButton.waitFor({ timeout: 60000 });
    await overflow(page, "config");
    await page.screenshot({ path: path.join(OUT, "m03-config.png"), fullPage: true });

    console.log("\n--- Mobile: latih 6 model ---");
    await trainButton.click();
    await page.getByText("PELATIHAN SELESAI").first().waitFor({ timeout: 300000 });
    await page.screenshot({ path: path.join(OUT, "m04-training-done.png"), fullPage: true });
    await page.getByRole("button", { name: /Lihat hasil/i }).first().click();
    await page.getByRole("heading", { name: "Model terbaik sudah dipilih." }).waitFor({ timeout: 60000 });
    await page.waitForTimeout(1800);
    await overflow(page, "results");
    await page.screenshot({ path: path.join(OUT, "m05-results.png"), fullPage: true });

    console.log("\n--- Mobile: prediksi manual ---");
    await page.getByRole("button", { name: /Prediksi manual/i }).first().click();
    await page.getByRole("button", { name: "Contoh acak" }).click();
    await page.waitForTimeout(400);
    await page.getByRole("button", { name: "Prediksi sekarang" }).click();
    await page.getByText("Kelas teratas").first().waitFor({ timeout: 60000 });
    await overflow(page, "predict");
    await page.screenshot({ path: path.join(OUT, "m06-predict.png"), fullPage: true });

    console.log("\n--- Mobile: ekspor ---");
    await page.getByRole("button", { name: /Lanjut ekspor/i }).first().click();
    await page.getByText("Bawa pulang hasilnya.").waitFor({ timeout: 30000 });
    await overflow(page, "export");
    await page.screenshot({ path: path.join(OUT, "m07-export.png"), fullPage: true });

    console.log("\n--- Desktop: landing penuh ---");
    const desktop = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      locale: "id-ID",
    });
    const desktopPage = await desktop.newPage();
    await desktopPage.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await overflow(desktopPage, "desktop landing");
    await desktopPage.screenshot({ path: path.join(OUT, "d01-landing.png"), fullPage: true });

    console.log("\nConsole/page errors:", errors.length ? errors.join("\n") : "(none)");
  } catch (error) {
    console.error("AUDIT RESPONSIF GAGAL:", error);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
