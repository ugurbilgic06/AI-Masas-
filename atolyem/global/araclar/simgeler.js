const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const site = process.argv[2];
  const svg = fs.readFileSync(site + '/icon.svg', 'utf8');
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const s of [180, 192, 512]) {
    await page.setViewportSize({ width: s, height: s });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${s}" height="${s}" `)}</body></html>`);
    await page.screenshot({ path: `${site}/icon-${s}.png`, omitBackground: true, clip: { x: 0, y: 0, width: s, height: s } });
  }
  await browser.close();
})();
