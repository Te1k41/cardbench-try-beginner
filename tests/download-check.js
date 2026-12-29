// Opens app/index.html from the folder, as a double-click does, in a throwaway browser profile:
// saves a backup, checks the file, reloads. Run: node tests/download-check.js
const { spawn } = require('child_process'),
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  { pathToFileURL } = require('url'),
  assert = require('assert');
const exe = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles]
  .flatMap((d) => [d + '/Microsoft/Edge/Application/msedge.exe', d + '/Google/Chrome/Application/chrome.exe'])
  .find((f) => fs.existsSync(f));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  assert(exe, 'Edge or Chrome is needed');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'card-check-')),
    downloads = path.join(dir, 'downloads'),
    browser = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--user-data-dir=' + dir, 'about:blank']);
  try {
    const portFile = path.join(dir, 'DevToolsActivePort');
    for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
    await sleep(300);
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0],
      page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'),
      ws = new WebSocket(page.webSocketDebuggerUrl),
      waiting = new Map();
    await new Promise((r) => (ws.onopen = r));
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data);
      waiting.get(d.id)?.(d);
    };
    let id = 0;
    const send = (method, params) =>
      new Promise((r) => {
        waiting.set(++id, r);
        ws.send(JSON.stringify({ id, method, params }));
      });
    const run = async (code) => (await send('Runtime.evaluate', { expression: code, returnByValue: true })).result.result.value;
    await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
    await send('Page.navigate', { url: pathToFileURL(path.join(__dirname, '../app/index.html')).href });
    await sleep(800);
    await run(`document.getElementById('name').value='Owl';document.getElementById('number').value='6';document.getElementById('save').click()`);
    await run(`document.getElementById('backup').click()`);
    const file = path.join(downloads, 'card-game-backup.json');
    for (let i = 0; i < 50 && !fs.existsSync(file); i++) await sleep(100);
    const saved = JSON.parse(fs.readFileSync(file, 'utf8')).cards.map((c) => [c.name, c.number]);
    assert.deepStrictEqual(saved, [['Owl', 6]]);
    await send('Page.reload');
    await sleep(800);
    assert.match(await run(`document.getElementById('cards').textContent`), /Owl, 6/);
    console.log('OK   opened from the folder: the backup file holds the card, and the card is there after reload');
    ws.close();
  } finally {
    const gone = new Promise((r) => browser.on('exit', r));
    browser.kill();
    await gone;
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
})().catch((e) => {
  console.log('FAIL ' + e.message);
  process.exitCode = 1;
});
