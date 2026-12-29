// Prints like a person: make a card, open Print, check what each button puts on paper.
// Run: node tests/try-print.js [folder for pictures and print files]
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { open, stopAll } = require('./browser.js');
const samplePng = require('./sample.js');

const app = pathToFileURL(path.join(__dirname, '..', 'app', 'index.html')).href;
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'card-print-'));
const out = path.resolve(process.argv[2] || path.join(os.tmpdir(), 'card-try-pictures'));
fs.mkdirSync(out, { recursive: true });
const mm = 96 / 25.4;

// a choice button has the value on it; line breaks in typed words must not end up in a selector
const CSS_VALUE = (value) => value.replace(/["\\\n]/g, '');
const put = (id, value) => `(() => { const choice = document.querySelector(${JSON.stringify(`[data-key="${id}"][data-value="${CSS_VALUE(value)}"]`)}); if (choice) return choice.click(); const e = document.getElementById('${id}'); e.value = ${JSON.stringify(value)}; e.dispatchEvent(new Event('input', { bubbles: true })); })()`;
const shown = `[...document.querySelectorAll('.sheet')].filter((s) => getComputedStyle(s).display !== 'none').map((s) => s.dataset.sheet)`;
const places = `[...document.querySelectorAll('.sheet')].filter((s) => getComputedStyle(s).display !== 'none').flatMap((s) => [...s.querySelector('.grid').children].map((c) => { const r = c.getBoundingClientRect(), p = s.getBoundingClientRect(); return [r.x - p.x, r.y - p.y, r.width, r.height]; }))`;
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.6, a + ' is not ' + b);

(async () => {
  const picture = path.join(work, 'sun.png');
  fs.writeFileSync(picture, samplePng(800, 600));
  const page = await open(app, path.join(work, 'profile'));
  await page.until(`!document.getElementById('form').disabled`);
  await page.run(put('name', 'Sun Dragon'));
  await page.run(put('number', '7'));
  await page.run(put('text', 'Flies at noon.'));
  await page.attach('#picture', picture);
  await page.until(`!document.querySelector('#card img').hidden`);
  await page.picture(path.join(out, 'print-0-card-and-back.png'));
  await page.run(`window.printed = []; window.print = () => printed.push(document.body.dataset.print); document.getElementById('to-print').click()`);
  await page.picture(path.join(out, 'print-1-screen.png'));
  for (const kind of ['fronts', 'backs', 'test1', 'test2']) await page.run(`document.querySelector('button[data-print="${kind}"]').click()`);
  assert.deepStrictEqual(await page.run('printed'), ['fronts', 'backs', 'test1', 'test2']);

  // Ctrl+P from the editing screen, after a change, prints the cards as they are now
  await page.run(`document.getElementById('to-editor').click()`);
  await page.run(put('name', 'Moon Dragon'));
  await page.run(`window.dispatchEvent(new Event('beforeprint'))`);
  assert.strictEqual(await page.run(`document.querySelector('.sheet[data-sheet="fronts"] .card-name')?.textContent`), 'Moon Dragon');
  console.log('OK   printing from the browser menu prints the cards as they are now');
  await page.run(`document.getElementById('to-print').click()`);

  await page.send('Emulation.setEmulatedMedia', { media: 'print' });
  await page.send('Emulation.setDeviceMetricsOverride', { width: 794, height: 1123, deviceScaleFactor: 1, mobile: false });
  for (const kind of ['fronts', 'backs', 'test1', 'test2']) {
    await page.run(`document.body.dataset.print = '${kind}'`);
    assert.deepStrictEqual(await page.run(shown), [kind]);
    const boxes = await page.run(places);
    assert.strictEqual(boxes.length, kind === 'fronts' ? 1 : 9);
    boxes.forEach(([x, y, w, h], i) => {
      near(w, 63 * mm);
      near(h, 88 * mm);
      near(x, (10.5 + (i % 3) * 63) * mm);
      near(y, (16.5 + Math.floor(i / 3) * 88) * mm);
    });
    await page.picture(path.join(out, 'print-' + kind + '.png'));
    const { data } = await page.send('Page.printToPDF', { preferCSSPageSize: true, printBackground: false });
    const pdf = Buffer.from(data, 'base64');
    fs.writeFileSync(path.join(out, kind + '.pdf'), pdf);
    const text = pdf.toString('latin1');
    assert.strictEqual((text.match(/\/Type\s*\/Page\b/g) || []).length, 1, kind + ' must be one page');
    const [, w, h] = text.match(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/);
    near(Number(w), 595.3);
    near(Number(h), 841.9);
    console.log('OK   ' + kind + ': one A4 page, ' + boxes.length + ' place(s) of 63 x 88 mm');
  }
  // fancy corners: the same clean shape on all nine cards of a sheet
  await page.send('Emulation.setEmulatedMedia', { media: '' });
  await page.send('Emulation.clearDeviceMetricsOverride');
  await page.run(`delete document.body.dataset.print; document.getElementById('to-editor').click()`);
  await page.run(`document.querySelector('[data-key="border"][data-value="corners"]').click()`);
  await page.run(put('copies', '9'));
  await page.run(`document.getElementById('to-print').click(); document.body.dataset.print = 'fronts'`);
  await page.send('Emulation.setEmulatedMedia', { media: 'print' });
  await page.send('Emulation.setDeviceMetricsOverride', { width: 794, height: 1123, deviceScaleFactor: 4, mobile: false });
  const faces = await page.run(`[...document.querySelectorAll('.sheet[data-sheet="fronts"] .face')].map((f) => { const r = f.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })`);
  assert.strictEqual(faces.length, 9);
  const bad = [];
  for (const [i, [left, top, right, bottom]] of faces.entries())
    for (const [x, y] of [[left - 2, top - 2], [right - 8, top - 2], [left - 2, bottom - 8], [right - 8, bottom - 8]]) {
      const { data } = await page.send('Page.captureScreenshot', { clip: { x, y, width: 10, height: 10, scale: 4 } });
      // every dot of this little square lies in the frame or the corner shape, so all have the frame's colour
      const off = await page.run(`new Promise((done) => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const b = c.getContext('2d'); b.drawImage(img, 0, 0);
        const d = b.getImageData(0, 0, img.width, img.height).data; let n = 0; for (let p = 0; p < d.length; p += 4) if (Math.abs(d[p] - 47) + Math.abs(d[p + 1] - 111) + Math.abs(d[p + 2] - 143) > 6) n++; done(n); }; img.src = 'data:image/png;base64,${data}'; })`);
      if (off) bad.push('card ' + (i + 1) + ': ' + off);
    }
  assert.deepStrictEqual(bad, [], 'a line shows at these corners');
  console.log('OK   fancy corners are clean and alike on all nine cards');
  assert.deepStrictEqual(page.faults, []);
  await page.close();
  console.log('files: ' + out);
})()
  .catch((error) => {
    console.log('FAIL ' + error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await stopAll();
    fs.rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  });
