const { chromium } = require("../.tmp-playwright/node_modules/playwright-core");
const fs = require("fs");
const path = require("path");
const BASE = process.env.BASE_URL || "http://localhost:3100";
const OUT = path.resolve(__dirname, "..", ".tmp-e2e", "nav");
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch({
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    headless: true,
    args: ["--disable-gpu", "--no-sandbox"],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const failures = [];
  page.on("response", (response) => {
    if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
  });
  try {
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    const documents = [];
    page.on("request", (request) => {
      if (request.resourceType() === "document") documents.push(request.url());
    });
    const hero = page.getByRole("link", { name: /Mulai Sekarang/i }).first();
    await hero.click();
    await page.getByText("Mulai dari data Anda.").waitFor({ timeout: 30000 });
    console.log("Navigasi Link berhasil ke:", page.url());
    await page.waitForTimeout(1500);
    console.log("HTTP errors:", failures.length ? failures.join("\n") : "(none)");
    console.log("Permintaan dokumen setelah klik:", documents.length ? documents.join(", ") : "(tidak ada — client-side)");
    const navType = await page.evaluate(() => performance.getEntriesByType("navigation")[0]?.type);
    console.log("Navigation type:", navType);
    await page.screenshot({ path: path.join(OUT, "studio-after-link.png"), fullPage: true });
  } catch (error) {
    console.error("GAGAL:", error);
    await page.screenshot({ path: path.join(OUT, "fail.png"), fullPage: true }).catch(() => {});
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
