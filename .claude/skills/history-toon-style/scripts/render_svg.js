// Render every SVG in <dir>/svg to PNG in <dir>/shots at 1080x1920.
// usage: node render_svg.js <dir>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const dir = path.resolve(process.argv[2] || 'output/demo');
  const svgDir = path.join(dir, 'svg');
  const outDir = path.join(dir, 'shots');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  for (const f of fs.readdirSync(svgDir).filter((n) => n.endsWith('.svg')).sort()) {
    const svg = fs.readFileSync(path.join(svgDir, f), 'utf8');
    await page.setContent(`<html><body style="margin:0;background:#000">${svg}</body></html>`);
    await page.screenshot({ path: path.join(outDir, f.replace('.svg', '.png')), clip: { x: 0, y: 0, width: 720, height: 1280 } });
    console.log('rendered', f);
  }
  await browser.close();
})();
