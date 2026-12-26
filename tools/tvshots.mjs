// Captures fidèles de tv.html (Chrome headless + protocole DevTools, sans dépendance) : une image par type de diapo.
// Usage : node tvshots.mjs <url> <dossier> <largeur> <hauteur>
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const [url, out, W, H] = [process.argv[2], process.argv[3], +process.argv[4], +process.argv[5]];
mkdirSync(out, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`,
  `--user-data-dir=${out}/profil`, `--window-size=${W},${H}`, '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 50; i++) {
  try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const p = list.find((t) => t.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {}
  await sleep(200);
}
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await sleep(6000);
// on arrête le diaporama et les animations, puis on affiche chaque type de diapo à la main
const kinds = await evalJs(`(async () => {
  for (let i = 1; i < 5000; i++) { clearInterval(i); clearTimeout(i); }
  const st = document.createElement('style'); st.textContent = '*{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}'; document.head.appendChild(st);
  window.__deck = buildDeck().map((s) => (typeof s === 'function' ? s() : s));
  const seen = new Set(); window.__pick = [];
  window.__deck.forEach((s, i) => { const k = s.kind.split(' ')[0] + (s.kind.includes(' ') ? '-' + s.kind.split(' ')[1] : ''); if (!seen.has(k) || (k === 'stage' && window.__pick.filter((j) => window.__deck[j].kind === 'stage').length < 3)) { seen.add(k); window.__pick.push(i); } });
  return window.__pick.map((i) => window.__deck[i].kind);
})()`);
console.log('diapos :', kinds.join(' | '));
for (let n = 0; n < kinds.length; n++) {
  await evalJs(`(async () => {
    const s = window.__deck[window.__pick[${n}]];
    if (s.img) await preload(s.img);
    const host = document.querySelector('#slides'); host.innerHTML = '';
    const el = document.createElement('div'); el.className = 's ' + s.kind + ' in'; el.innerHTML = s.html; host.appendChild(el); fitTitle(el);
    document.querySelector('#card').classList.toggle('hide', !!s.hideCard);
    const im = el.querySelector('img'); if (im && !im.complete) await new Promise((r) => (im.onload = im.onerror = r));
  })()`);
  await sleep(400);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${out}/${String(n).padStart(2, '0')}-${kinds[n].replace(/\s+/g, '-')}.png`, Buffer.from(shot.result.data, 'base64'));
}
// chevauchements logo / textes, mesurés
const over = await evalJs(`(() => {
  const L = document.querySelector('.logo').getBoundingClientRect(); const res = [];
  for (let n = 0; n < window.__pick.length; n++) {
    const s = window.__deck[window.__pick[n]]; const host = document.querySelector('#slides'); host.innerHTML = '';
    const el = document.createElement('div'); el.className = 's ' + s.kind + ' in'; el.innerHTML = s.html; host.appendChild(el); fitTitle(el);
    el.querySelectorAll('h1,h2,h3,p,span,b,em').forEach((t) => { if (!t.textContent.trim() || t.children.length > 3) return; const r = t.getBoundingClientRect();
      if (r.width && r.left < L.right && r.right > L.left && r.top < L.bottom && r.bottom > L.top) res.push(s.kind + ' : « ' + t.textContent.trim().slice(0, 40) + ' » ' + Math.round(r.top) + '-' + Math.round(r.bottom) + ' / logo ' + Math.round(L.top) + '-' + Math.round(L.bottom)); });
  }
  return res;
})()`);
console.log('chevauchements :', JSON.stringify([...new Set(over)], null, 1));
ws.close(); chrome.kill();
process.exit(0);
