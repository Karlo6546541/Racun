// Render <dir>/svg/*.svg to transparent PNG layers in <dir>/layers at 1x. usage: node render_layers.js <dir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const dir = path.resolve(process.argv[2]); const out = path.join(dir, 'layers'); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 3000, height: 1152 } });
  for (const f of fs.readdirSync(path.join(dir, 'svg')).filter(n => n.endsWith('.svg'))) {
    const svg = fs.readFileSync(path.join(dir, 'svg', f), 'utf8'); const w = +svg.match(/width="(\d+)"/)[1];
    await p.setViewportSize({ width: w, height: 1152 });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await p.screenshot({ path: path.join(out, f.replace('.svg', '.png')), omitBackground: true, clip: { x: 0, y: 0, width: w, height: 1152 } });
    console.log('rendered', f, w);
  }
  await b.close();
})();
