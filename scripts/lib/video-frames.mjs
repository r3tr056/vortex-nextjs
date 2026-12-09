// Reads the frames of a local video with ffmpeg, or with the installed Edge or Chrome when ffmpeg
// is not there (no download is necessary).
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const browsers = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function browserFrames(video, out, fps) {
  const exe = browsers.find((b) => b && existsSync(b));
  if (!exe) throw new Error('No ffmpeg, Edge or Chrome found. Set BROWSER_PATH or FFMPEG.');
  const work = mkdtempSync(path.join(os.tmpdir(), 'player-'));
  const page = path.join(work, 'player.html');
  writeFileSync(page, `<!doctype html><body style="margin:0;background:#000"><video id="v" muted preload="auto" src="${pathToFileURL(video)}" style="display:block;width:100vw;height:100vh;object-fit:contain"></video>`);
  const browser = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${path.join(work, 'profile')}`, '--hide-scrollbars', 'about:blank']);
  try {
    // The browser prints the debug address that it selected.
    const port = await new Promise((resolve, reject) => {
      let text = '';
      const timer = setTimeout(() => reject(new Error('The browser did not start.')), 30000);
      browser.stderr.on('data', (chunk) => {
        text += chunk;
        const match = text.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
        if (match) {
          clearTimeout(timer);
          resolve(match[1]);
        }
      });
    });
    const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
    let id = 0;
    const pending = new Map();
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id) pending.get(message.id)?.(message);
    });
    const send = (method, params = {}) =>
      new Promise((resolve) => {
        pending.set(++id, resolve);
        ws.send(JSON.stringify({ id, method, params }));
      });
    const run = async (expression) =>
      (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;

    await send('Page.enable');
    await send('Page.navigate', { url: pathToFileURL(page).href });
    await sleep(1500);
    const info = await run(`new Promise((done) => { const v = document.getElementById('v'); const go = () => done({ width: v.videoWidth, height: v.videoHeight, duration: v.duration }); if (v.readyState >= 2) go(); else { v.onloadeddata = go; v.onerror = () => done(null); } })`);
    if (!info?.duration) throw new Error(`The browser cannot read ${video}`);
    await send('Emulation.setDeviceMetricsOverride', { width: info.width, height: info.height, deviceScaleFactor: 1, mobile: false });
    const count = Math.max(2, Math.round(info.duration * fps));
    for (let k = 0; k < count; k++) {
      const time = (k / (count - 1)) * (info.duration - 0.04);
      await run(`new Promise((done) => { const v = document.getElementById('v'); v.onseeked = () => requestAnimationFrame(() => requestAnimationFrame(done)); v.currentTime = ${time}; })`);
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(path.join(out, `${String(k).padStart(5, '0')}.png`), Buffer.from(shot.result.data, 'base64'));
    }
    ws.close();
  } finally {
    browser.kill();
  }
}

export async function videoFrames(video, out, fps) {
  try {
    execFileSync(process.env.FFMPEG ?? 'ffmpeg', ['-v', 'error', '-i', video, '-vf', `fps=${fps}`, path.join(out, '%05d.png')]);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await browserFrames(video, out, fps);
  }
}
