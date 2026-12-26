// Takes pictures of the running viewer, so changes can be checked without opening a browser by hand.
//   npm install playwright && npx playwright install chromium      (once)
//   python -m http.server 8008                                       (in another terminal, from the project folder)
//   node tools/render.mjs pictures "name frame u,v,height tu,tv" ...
// frame: world (metres east,north of 38.627 N 90.191 W), zoo (u = x+8640, v = y-900), loop (along Delmar, turned -7.3 degrees), campus (u = x+10200, v = y-2230)
// u,v,height is where the camera stands (height above the ground); tu,tv is what it looks at.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const [dir, ...jobs] = process.argv.slice(2); if (!jobs.length) { console.log('usage: node tools/render.mjs <folder> "name frame u,v,h tu,tv" ...'); process.exit(1); }
const FRAMES = { world: [0, 0, 0], zoo: [-8640, 900, 0], loop: [-9650, 3180, -7.3], campus: [-10200, 2230, 0] };
const at = (f, u, v) => { const [x, y, d] = FRAMES[f], c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return [x + u * c - v * s, -(y + u * s + v * c)]; };
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: process.env.SOFTWARE ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] : ['--use-angle=default', '--enable-gpu'] });
const page = await browser.newPage({ viewport: { width: +(process.env.W || 1400), height: +(process.env.H || 800) } });
page.on('pageerror', e => console.log('ERROR', e.message)); page.on('console', m => { if (/skipped|THREE/.test(m.text())) console.log(m.text().slice(0, 300)); });
await page.goto(process.env.URL || 'http://localhost:8008/viewer/'); await page.waitForFunction(() => window.openStl, null, { timeout: 120000 });
await page.evaluate(() => { openStl.renderer.setAnimationLoop(null); document.body.classList.add('clean'); document.querySelector('#hud').style.display = 'none'; window.clockT = 1e5; window.settle = async () => { const R = openStl.renderer, real = R.render; R.render = () => {}; for (let i = 0; i < 900; i++) { openStl.frame(clockT += 400); await new Promise(r => setTimeout(r, 15)); if (i > 8 && openStl.idle()) break; } R.render = real; }; });
for (const job of jobs) {
  const [name, frame, from, to] = job.trim().split(/\s+/), [u, v, h] = from.split(',').map(Number), [tu, tv] = to.split(',').map(Number), a = at(frame, tu, tv), b = at(frame, u, v);
  const info = await page.evaluate(async ([a, b, h]) => { openStl.look(a[0], a[1], b[0], h, b[1]); await settle(); openStl.frame(clockT += 400); openStl.frame(clockT += 16); const r = openStl.renderer.info.render; return [r.triangles, r.calls]; }, [a, b, h]);
  await page.screenshot({ path: `${dir}/${name}.jpg`, type: 'jpeg', quality: 90 }); console.log(name, (info[0] / 1e6).toFixed(1) + ' million triangles', info[1] + ' draws');
}
await browser.close();
