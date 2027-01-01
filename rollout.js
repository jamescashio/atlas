/* Rollout: a small ground crew for the wait. It stands by the title card when that card is up for more than a moment, on
 * a sheet's loading screen while the model is built, and answers when a visitor sends for a sheet and the line is slow.
 * It moves by transform and opacity only, so the crew keeps waving while the browser is busy building. tools/boot.py
 * puts it on every page of the Pages build. */
(() => {
  'use strict';
  const D = document, W = window;
  if (W.__rollout) return;
  W.__rollout = 1;
  const SHEET = /^\/atlas\/([a-z]{1,2}-\d\d)\/$/;
  const css = `
.ro{--ro-ink:#eaf4ff;--ro-dim:#a9c0d8;display:grid;grid-template-columns:84px minmax(0,1fr);gap:4px 16px;align-items:center;box-sizing:border-box;width:min(470px,calc(100% - 24px));padding:12px 18px 12px 12px;text-align:left;color:var(--ro-ink);background:rgba(5,12,24,.93);border:1px solid rgba(120,200,255,.3);border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.45);font:500 15px/1.4 Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:0;text-transform:none;text-shadow:none;opacity:0;animation:ro-in .35s .45s ease-out forwards;pointer-events:none}
#v3dLoading .ro{position:absolute;left:50%;bottom:58px;translate:-50% 0;z-index:2}
.ro-way{position:fixed;left:50%;bottom:max(24px,env(safe-area-inset-bottom));translate:-50% 0;z-index:2147483000}
.ro-title{position:fixed;left:50%;bottom:max(7vh,20px);translate:-50% 0;z-index:2147483001;border-color:transparent;background:none;box-shadow:none}
@media (min-width:900px){.ro-title{bottom:11vh;scale:1.25}}
@media (max-height:520px){.ro-title{display:none}}
.ro-m{position:relative;width:84px;height:104px}
.ro-m svg{position:absolute;inset:0;width:84px;height:104px;overflow:visible;will-change:transform}
.ro-l{transform-origin:31px 42px;animation:ro-l .95s ease-in-out infinite alternate}
.ro-r{transform-origin:53px 42px;animation:ro-r .95s ease-in-out infinite alternate}
.ro-b{transform-origin:42px 104px;animation:ro-b .95s ease-in-out infinite alternate}
.ro b{display:block;font-weight:650;font-size:16px;color:#fff}
.ro-t{display:grid;margin:2px 0 6px;color:#ffd98a}
.ro-t span{grid-area:1/1;opacity:0;animation:ro-t 15s linear infinite}
.ro-t span:nth-child(2){animation-delay:3s}.ro-t span:nth-child(3){animation-delay:6s}.ro-t span:nth-child(4){animation-delay:9s}.ro-t span:nth-child(5){animation-delay:12s}
.ro small{display:block;font-size:13px;line-height:1.4;color:var(--ro-dim)}
.ro-w{display:flex;gap:9px;margin:9px 0 1px}
.ro-w i{width:7px;height:7px;border-radius:50%;background:#ffb43c;box-shadow:0 0 9px #ff9d1e;opacity:.18;animation:ro-w 1.5s linear infinite}
.ro-w i:nth-child(2){animation-delay:.15s}.ro-w i:nth-child(3){animation-delay:.3s}.ro-w i:nth-child(4){animation-delay:.45s}.ro-w i:nth-child(5){animation-delay:.6s}.ro-w i:nth-child(6){animation-delay:.75s}.ro-w i:nth-child(7){animation-delay:.9s}
@keyframes ro-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes ro-l{from{transform:rotate(-20deg)}to{transform:rotate(24deg)}}
@keyframes ro-r{from{transform:rotate(20deg)}to{transform:rotate(-24deg)}}
@keyframes ro-b{from{transform:rotate(-1.2deg)}to{transform:rotate(1.2deg)}}
@keyframes ro-t{0%{opacity:0}2%,18%{opacity:1}20%,100%{opacity:0}}
@keyframes ro-w{0%,60%,100%{opacity:.18}15%{opacity:1}}
html.w108 #v3dLoading.w70:has(.ro) .w70c{bottom:20px}
@media (max-width:520px){.ro{grid-template-columns:64px minmax(0,1fr);gap:2px 12px;padding:10px 12px;font-size:14px}.ro-m{width:64px;height:80px}.ro-m svg{width:64px;height:80px}.ro-l{transform-origin:23.6px 32.3px}.ro-r{transform-origin:40.4px 32.3px}#v3dLoading .ro{bottom:46px}}
@media (prefers-reduced-motion:reduce){.ro,.ro *{animation:none!important}.ro{opacity:1}.ro-t span:first-child{opacity:1}.ro-w{display:none}}`;
  const say = ['Rolling it out of the hangar.', 'Counting the rivets. Twice.', 'Kicking the tires, where there are tires.', 'Asking the mechanic to stand still.', 'Reading one more error message.'];
  const svg = (cls, art) => `<svg class="${cls}" viewBox="0 0 84 104" aria-hidden="true">${art}</svg>`;
  // One arm, raised with a lit wand; the other is its mirror.
  const arm = '<path d="M31 42 17 31" stroke="#28466f" stroke-width="8" stroke-linecap="round"/><path d="M17 31 13 20" stroke="#28466f" stroke-width="6.5" stroke-linecap="round"/><circle cx="12.4" cy="17" r="3.6" fill="#f0c49a"/><path d="M12 15 7 -7" stroke="#ff9d1e" stroke-opacity=".28" stroke-width="10" stroke-linecap="round"/><path d="M12 15 7 -7" stroke="#ffc65c" stroke-width="4.4" stroke-linecap="round"/>';
  const crew = svg('ro-b', '<path d="M37 68v28M47 68v28" stroke="#28466f" stroke-width="9" stroke-linecap="round"/><path d="M32 99h9M43 99h9" stroke="#0b1424" stroke-width="7" stroke-linecap="round"/><rect x="30" y="37" width="24" height="34" rx="7" fill="#28466f"/><path d="M31 41q0-4 5-4h2l4 9 4-9h2q5 0 5 4v26H31z" fill="#ff8328"/><path d="M31 55h22M31 62h22" stroke="#f2ffc4" stroke-width="3"/><rect x="38" y="30" width="8" height="8" fill="#e0b188"/><circle cx="42" cy="24" r="9.4" fill="#f0c49a"/><path d="M34 23h16v3.4q-4 2.6-8 0-4 2.6-8 0z" fill="#101a2b"/><path d="M39 30.4q3 1.8 6 0" stroke="#9a6440" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M31 20q0-12 11-12t11 12z" fill="#ffd23f"/><path d="M29 20.4h26" stroke="#f0b81e" stroke-width="3" stroke-linecap="round"/><path d="M42 8v11" stroke="#fff1b0" stroke-width="2.4"/>') + svg('ro-l', arm) + svg('ro-r', `<g transform="matrix(-1 0 0 1 84 0)">${arm}</g>`);
  const card = (title, note) => {
    if (!D.getElementById('rolloutCss')) {
      const s = D.createElement('style');
      s.id = 'rolloutCss';
      s.textContent = css;
      D.head.appendChild(s);
    }
    const n = D.createElement('div');
    n.className = 'ro';
    n.innerHTML = `<div class="ro-m" aria-hidden="true">${crew}</div><div><b></b><div class="ro-t" aria-hidden="true">${say.map((x) => `<span>${x}</span>`).join('')}</div><small></small><div class="ro-w" aria-hidden="true">${'<i></i>'.repeat(7)}</div></div>`;
    n.querySelector('b').textContent = title;
    n.querySelector('small').textContent = note;
    return n;
  };

  const root = D.documentElement, sheet = SHEET.test(location.pathname), framed = W.top !== W;
  const wait = 'A few seconds on a recent computer, up to half a minute on an older phone or a slow line.';

  // On a sheet: the crew stands on the loading screen and leaves with it. The screen can arrive after this file does.
  let staged = !sheet;
  const stand = () => {
    const stage = D.getElementById('v3dLoading');
    if (!stage || (!stage.querySelector('.w70c') && D.readyState === 'loading')) return;
    staged = true;
    if (!stage.hidden && !stage.classList.contains('done')) stage.appendChild(card('Building the model', 'It is built on your own device. ' + wait));
  };

  // Before that: the title card covers the page until it has settled. The crew stands on it, under the name, and leaves with
  // it. Its entrance waits half a second, so a quick page never shows it.
  const title = () => D.getElementById('atBoot');
  if (!framed && title() && root.classList.contains('at-boot')) {
    const first = card(sheet ? 'A big 3D page, on its way' : 'Opening the Atlas', wait);
    first.classList.add('ro-title');
    title().appendChild(first);
  }
  const began = performance.now();
  const watch = setInterval(() => {
    if (!staged) stand();
    if (staged || performance.now() - began > 30000) clearInterval(watch);
  }, 60);

  // On the way to a sheet: the page a visitor is leaving says that the next one is coming.
  let timer = 0, way = null;
  const clear = () => {
    clearTimeout(timer);
    way?.remove();
    way = null;
  };
  const send = (href) => {
    let u;
    try { u = new URL(href, location.href); } catch { return; }
    const m = u.origin === location.origin && u.pathname !== location.pathname && u.pathname.match(SHEET);
    if (!m) return;
    clear();
    timer = setTimeout(() => {
      way = card(`Sheet ${m[1].toUpperCase()} is on its way`, 'About 1 MB, then your own device builds the model.');
      way.classList.add('ro-way');
      way.setAttribute('role', 'status');
      D.body.appendChild(way);
      timer = setTimeout(clear, 30000);
    }, 350);
  };
  if (W.navigation?.addEventListener)
    W.navigation.addEventListener('navigate', (e) => { if (!e.hashChange && !e.downloadRequest && e.destination) send(e.destination.url); });
  else
    D.addEventListener('click', (e) => {
      const a = e.target.closest?.('a[href]');
      if (a && !e.defaultPrevented && !e.button && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && (!a.target || a.target === '_self')) send(a.href);
    });
  W.addEventListener('pageshow', clear);
  W.addEventListener('pagehide', clear);
})();
