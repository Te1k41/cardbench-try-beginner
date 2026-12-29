// A game in the middle is still there after the browser is closed and opened again.
// Uses a throwaway browser profile and made-up players. Run: node tests/reopen-check.js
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
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'card-reopen-'));

// opens the game, hands `play` the page, then closes the whole browser
async function visit(play) {
  const portFile = path.join(dir, 'DevToolsActivePort');
  fs.rmSync(portFile, { force: true });
  const browser = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--user-data-dir=' + dir, 'about:blank']),
    gone = new Promise((r) => browser.on('exit', r));
  try {
    for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
    await sleep(300);
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0],
      page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'),
      ws = new WebSocket(page.webSocketDebuggerUrl),
      waiting = new Map();
    await new Promise((r) => (ws.onopen = r));
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data);
      if (d.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true });
      waiting.get(d.id)?.(d);
    };
    let id = 0;
    const send = (method, params) =>
      new Promise((r) => {
        waiting.set(++id, r);
        ws.send(JSON.stringify({ id, method, params }));
      });
    const run = async (code) => (await send('Runtime.evaluate', { expression: code, returnByValue: true })).result.result.value;
    await send('Page.enable');
    await send('Page.navigate', { url: pathToFileURL(path.join(__dirname, '../app/index.html')).href });
    await sleep(800);
    await play({
      click: (i) => run(`document.getElementById('${i}').click()`),
      type: (i, v) => run(`document.getElementById('${i}').value='${v}'`),
      text: (i) => run(`document.getElementById('${i}').textContent`),
      run,
    });
    await sleep(500);
    send('Browser.close');
    await gone;
  } finally {
    browser.kill();
    await gone;
  }
}

const table = async ({ text, run }) => ({
  whose: await text('whose'),
  scores: await text('scores'),
  card: await text('card'),
  result: await text('result'),
  canDraw: await run(`!document.getElementById('draw').disabled`),
  canRoll: await run(`!document.getElementById('roll').disabled`),
});

(async () => {
  assert(exe, 'Edge or Chrome is needed');
  try {
    let before;
    await visit(async (p) => {
      await p.type('name', 'Pebble');
      await p.type('number', '2');
      await p.click('save');
      for (const n of ['Ann', 'Ben']) {
        await p.type('nickname', n);
        await p.run(`document.querySelector('#join button').click()`);
      }
      await p.click('start');
      await p.click('draw');
      await p.click('roll');
      before = await table(p);
      assert.match(before.scores, /Ann: 2 of 30/);
    });

    // closed after a turn: points, whose turn and the last roll are back
    await visit(async (p) => {
      const now = await table(p);
      assert.deepStrictEqual(now, before, 'after reopening: ' + JSON.stringify(now));
      assert.strictEqual(await p.run(`document.querySelectorAll('.die').length`), 2);
      await p.click('draw');
      before = await table(p);
    });

    // closed between draw and roll: the same card waits, nobody may draw another
    await visit(async (p) => {
      assert.deepStrictEqual(await table(p), before);
      await p.click('roll');
      assert.match(await p.text('scores'), /Ben: 2 of 30/);
      await p.click('end');
    });

    // a game that was ended stays ended
    await visit(async (p) => {
      assert.strictEqual(await p.text('whose'), 'Try a card');
      assert.match(await p.text('cards'), /Pebble, 2/);
    });
    console.log('OK   a game in the middle is still there after closing the browser');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
})().catch((e) => {
  console.log('FAIL ' + e.message);
  process.exitCode = 1;
});
