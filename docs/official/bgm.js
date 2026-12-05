/* 小站背景音乐 v2 · 纯 WebAudio 程序化生成，无音频文件，断网可响
   v2：6 套曲目（书卷 / 夜航 / 雨窗 / 星港 / 晨雾 / 铁皮），音量可调、默认更响，可自动轮播 */
(function () {
  'use strict';
  var KEY = 'wing.bgm.v1';        /* 开关 */
  var TKEY = 'wing.bgm.track';    /* 曲目 */
  var VKEY = 'wing.bgm.vol';      /* 音量 0.3 ~ 1.6 */
  var RKEY = 'wing.bgm.rotate';   /* 自动轮播 */

  var on = true, tidx = 0, vol = 1, rotate = true;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) {}
  try { if (localStorage.getItem('wing.music') === '0') on = false; } catch (e) {}
  try { tidx = Math.max(0, Math.min(5, parseInt(localStorage.getItem(TKEY) || '0', 10) || 0)); } catch (e) {}
  try { vol = parseFloat(localStorage.getItem(VKEY) || '1'); if (!isFinite(vol)) vol = 1; } catch (e) { vol = 1; }
  try { rotate = localStorage.getItem(RKEY) !== '0'; } catch (e) {}

  var top = false, shell = false;
  try { top = (window.top === window.self); } catch (e) { top = true; }
  try { if (window.top && window.top.__singleshell) shell = true; } catch (e) {}

  /* ---------- 曲目 ---------- */
  var TRACKS = [
    { k: 'scroll', n: '书 卷', e: 'SCROLL',
      ch: [[220.00, 277.18, 329.63], [196.00, 246.94, 293.66], [174.61, 220.00, 261.63], [164.81, 207.65, 246.94]],
      bar: 9.5, padType: 'triangle', cut: 760, bells: [523.25, 587.33, 659.25, 783.99, 880.00, 987.77], bell: 1, gap: 6 },
    { k: 'night', n: '夜 航', e: 'NIGHT FLIGHT',
      ch: [[174.61, 220.00, 261.63, 329.63], [146.83, 174.61, 220.00, 277.18], [130.81, 164.81, 196.00, 246.94], [155.56, 196.00, 233.08, 293.66]],
      bar: 11.5, padType: 'sine', cut: 520, bells: [392.00, 440.00, 523.25, 587.33, 659.25], bell: 1, gap: 7 },
    { k: 'rain', n: '雨 窗', e: 'RAIN WINDOW',
      ch: [[261.63, 311.13, 392.00], [233.08, 293.66, 349.23], [207.65, 261.63, 311.13], [196.00, 246.94, 293.66]],
      bar: 8.0, padType: 'sine', cut: 900, bells: [659.25, 783.99, 880.00, 1046.50], bell: 2, gap: 4 },
    { k: 'harbor', n: '星 港', e: 'STAR HARBOR',
      ch: [[130.81, 196.00, 261.63, 392.00], [116.54, 174.61, 233.08, 349.23], [98.00, 146.83, 196.00, 293.66], [110.00, 164.81, 220.00, 329.63]],
      bar: 10.5, padType: 'triangle', cut: 620, bells: [523.25, 659.25, 783.99, 1046.50, 1318.51], bell: 1, gap: 5 },
    { k: 'dawn', n: '晨 雾', e: 'MORNING MIST',
      ch: [[293.66, 369.99, 440.00], [261.63, 329.63, 392.00], [220.00, 277.18, 329.63], [246.94, 311.13, 369.99]],
      bar: 7.5, padType: 'sine', cut: 1100, bells: [587.33, 739.99, 880.00, 1174.66], bell: 1, gap: 5 },
    { k: 'iron', n: '铁 皮', e: 'IRON & WIRE',
      ch: [[110.00, 164.81, 220.00], [98.00, 146.83, 196.00], [87.31, 130.81, 174.61], [103.83, 155.56, 207.65]],
      bar: 8.5, padType: 'sawtooth', cut: 420, bells: [440.00, 523.25, 587.33, 698.46], bell: 1, gap: 4 }
  ];

  var ctx = null, master = null, pad = null, timer = null, started = false;
  var ci = 0;

  function track() { return TRACKS[tidx] || TRACKS[0]; }

  function ensure() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.15 * vol;          /* v1 是 0.055，这里明显更响 */
      master.connect(ctx.destination);

      var comp = ctx.createDynamicsCompressor ? ctx.createDynamicsCompressor() : null;
      if (comp) {
        comp.threshold.value = -18; comp.knee.value = 24; comp.ratio.value = 3;
        comp.attack.value = 0.02; comp.release.value = 0.3;
        master.disconnect(); master.connect(comp); comp.connect(ctx.destination);
      }

      pad = ctx.createBiquadFilter();
      pad.type = 'lowpass';
      pad.frequency.value = track().cut;
      pad.Q.value = 0.6;
      pad.connect(master);
      return true;
    } catch (e) { ctx = null; return false; }
  }

  function setVolume(v) {
    vol = Math.max(0.3, Math.min(1.6, +v || 1));
    try { localStorage.setItem(VKEY, String(vol)); } catch (e) {}
    if (master && ctx) {
      try { master.gain.setTargetAtTime(0.15 * vol, ctx.currentTime, 0.15); } catch (e) { master.gain.value = 0.15 * vol; }
    }
    paintPanel();
  }

  function chord(freqs, t0, dur) {
    var t = track();
    freqs.forEach(function (f, i) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = i === 0 ? 'triangle' : t.padType;
      o.frequency.value = f;
      o.detune.value = (i - 1) * 4;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.5, t0 + 2.2);
      g.gain.linearRampToValueAtTime(0.24, t0 + dur - 1.6);
      g.gain.linearRampToValueAtTime(0, t0 + dur);
      o.connect(g); g.connect(pad);
      o.start(t0); o.stop(t0 + dur + 0.2);
    });
    /* 低音铺底：让"响度"落在低频上，不开大音量也听得见 */
    if (freqs[0] / 2 >= 45) {
      var b = ctx.createOscillator(), bg = ctx.createGain();
      b.type = 'sine'; b.frequency.value = freqs[0] / 2;
      bg.gain.setValueAtTime(0, t0);
      bg.gain.linearRampToValueAtTime(0.30, t0 + 2.4);
      bg.gain.linearRampToValueAtTime(0.10, t0 + dur - 1.8);
      bg.gain.linearRampToValueAtTime(0, t0 + dur);
      b.connect(bg); bg.connect(master);
      b.start(t0); b.stop(t0 + dur + 0.2);
    }
  }

  function bell(t0) {
    var t = track();
    var f = t.bells[Math.floor(Math.random() * t.bells.length)];
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.20, t0 + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 2.6);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + 2.7);
  }

  function loop() {
    if (!ctx || !on) return;
    var t = track(), now = ctx.currentTime;
    chord(t.ch[ci % t.ch.length], now + 0.05, t.bar);
    ci++;
    var bells = t.bell + Math.floor(Math.random() * 2);
    for (var i = 0; i < bells; i++) bell(now + 2 + Math.random() * t.gap);
    if (rotate && ci % (t.ch.length * 2) === 0) nextTrack(true);
  }

  function restart(keep) {
    if (timer) { clearInterval(timer); timer = null; }
    started = false;
    if (pad && ctx) { try { pad.frequency.setTargetAtTime(track().cut, ctx.currentTime, 0.2); } catch (e) { pad.frequency.value = track().cut; } }
    ci = 0;
    if (!keep) start();
  }

  function nextTrack(silent) {
    tidx = (tidx + 1) % TRACKS.length;
    try { localStorage.setItem(TKEY, String(tidx)); } catch (e) {}
    if (started) restart(silent);
    paintPanel(); paint();
    if (!silent) toast('曲目：' + track().n);
  }

  function start() {
    if (!on || started) return;
    if (!ensure()) return;
    try { ctx.resume(); } catch (e) {}
    started = true;
    loop();
    timer = setInterval(function () {
      if (!on) return;
      if (document.hidden) return;
      try { if (ctx.state === 'suspended') ctx.resume(); } catch (e) {}
      loop();
    }, Math.round(track().bar * 1000));
  }

  function stop() {
    started = false;
    if (timer) { clearInterval(timer); timer = null; }
    try { if (ctx && ctx.state === 'running') ctx.suspend(); } catch (e) {}
  }

  function toggle() {
    on = !on;
    try { localStorage.setItem(KEY, on ? '1' : '0'); localStorage.setItem('wing.music', on ? '1' : '0'); } catch (e) {}
    if (on) { started = false; start(); } else { stop(); }
    paint(); paintPanel();
  }

  function toast(t) {
    var el = document.createElement('div');
    el.textContent = t;
    el.style.cssText = 'position:fixed;left:50%;bottom:calc(70px + env(safe-area-inset-bottom));transform:translateX(-50%);' +
      'z-index:120;background:rgba(12,10,8,.94);border:1px solid rgba(201,169,106,.45);color:#EADFC5;' +
      'border-radius:10px;padding:7px 13px;font:400 11px/1.5 -apple-system,system-ui,sans-serif;letter-spacing:.06em';
    document.body.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; el.style.transition = '.5s'; }, 1400);
    setTimeout(function () { el.remove(); }, 2000);
  }

  function paint() {
    var b = document.getElementById('wingBgm');
    if (!b) return;
    b.textContent = '♪';
    b.style.opacity = on ? '1' : '.4';
    b.style.borderColor = on ? 'rgba(201,169,106,.7)' : 'rgba(255,255,255,.18)';
    b.style.textDecoration = on ? 'none' : 'line-through';
  }

  /* ---------- 曲目面板 ---------- */
  var panel = null;
  function buildPanel() {
    if (panel) return panel;
    panel = document.createElement('div');
    panel.id = 'wingBgmPanel';
    panel.style.cssText = 'position:fixed;left:12px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:89;display:none;' +
      'width:236px;padding:12px 12px 10px;border-radius:14px;background:rgba(12,10,8,.96);' +
      'border:1px solid rgba(201,169,106,.4);box-shadow:0 12px 34px rgba(0,0,0,.55);' +
      'font:400 11px/1.6 -apple-system,system-ui,sans-serif;color:#E7DECB;backdrop-filter:blur(8px)';
    panel.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px">' +
        '<b style="font-family:Georgia,\'Songti SC\',serif;font-weight:400;font-size:12px;letter-spacing:.18em;color:#D8BA7A">背 景 音 乐</b>' +
        '<button type="button" id="bgmX" style="border:0;background:transparent;color:#8A8069;font-size:12px;cursor:pointer">✕</button>' +
      '</div>' +
      '<div id="bgmTracks" style="display:flex;flex-wrap:wrap;gap:6px"></div>' +
      '<div style="display:flex;align-items:center;gap:8px;margin-top:10px">' +
        '<span style="font-size:9.5px;color:#8A8069;letter-spacing:.1em">音量</span>' +
        '<input id="bgmV" type="range" min="0.3" max="1.6" step="0.05" style="flex:1;accent-color:#C9A96A">' +
        '<span id="bgmVV" style="font-size:9.5px;color:#B6AA92;width:30px;text-align:right"></span>' +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-top:9px">' +
        '<button type="button" id="bgmRot" style="flex:1;border:1px solid rgba(201,169,106,.3);background:rgba(255,255,255,.03);' +
          'color:#C8BCA4;border-radius:8px;padding:5px;font:400 10px/1.4 inherit;cursor:pointer"></button>' +
        '<button type="button" id="bgmNext" style="flex:1;border:1px solid rgba(201,169,106,.3);background:rgba(255,255,255,.03);' +
          'color:#C8BCA4;border-radius:8px;padding:5px;font:400 10px/1.4 inherit;cursor:pointer">下 一 首</button>' +
      '</div>';
    document.body.appendChild(panel);
    panel.querySelector('#bgmX').onclick = function () { panel.style.display = 'none'; };
    panel.querySelector('#bgmNext').onclick = function () { if (!on) toggle(); nextTrack(false); };
    panel.querySelector('#bgmRot').onclick = function () {
      rotate = !rotate;
      try { localStorage.setItem(RKEY, rotate ? '1' : '0'); } catch (e) {}
      paintPanel();
    };
    var slider = panel.querySelector('#bgmV');
    slider.oninput = function () { setVolume(slider.value); };
    paintPanel();
    return panel;
  }

  function paintPanel() {
    if (!panel) return;
    var box = panel.querySelector('#bgmTracks');
    if (box) {
      box.innerHTML = TRACKS.map(function (t, i) {
        var onC = i === tidx;
        return '<button type="button" data-t="' + i + '" style="border:1px solid ' +
          (onC ? 'rgba(201,169,106,.8)' : 'rgba(201,169,106,.24)') + ';background:' +
          (onC ? 'linear-gradient(160deg,rgba(201,169,106,.28),rgba(201,169,106,.06))' : 'rgba(255,255,255,.02)') +
          ';color:' + (onC ? '#F3E9D2' : '#B6AA92') + ';border-radius:9px;padding:4px 8px;font:400 10.5px/1.5 inherit;' +
          'letter-spacing:.06em;cursor:pointer">' + t.n + '</button>';
      }).join('');
      Array.prototype.forEach.call(box.querySelectorAll('[data-t]'), function (b) {
        b.onclick = function () {
          var i = +b.getAttribute('data-t');
          if (i === tidx) { if (!on) toggle(); return; }
          tidx = i;
          try { localStorage.setItem(TKEY, String(tidx)); } catch (e) {}
          if (!on) { on = true; try { localStorage.setItem(KEY, '1'); } catch (e) {} }
          if (started) restart(); else { started = false; start(); }
          paintPanel(); paint();
          toast('曲目：' + track().n);
        };
      });
    }
    var rb = panel.querySelector('#bgmRot');
    if (rb) rb.textContent = '自动轮播 · ' + (rotate ? '开' : '关');
    var sl = panel.querySelector('#bgmV');
    if (sl) sl.value = String(vol);
    var vv = panel.querySelector('#bgmVV');
    if (vv) vv.textContent = Math.round(vol * 100) + '%';
  }

  function openPanel() {
    var p = buildPanel();
    p.style.display = p.style.display === 'block' ? 'none' : 'block';
    paintPanel();
  }

  function init() {
    if (!(top || shell)) return;            /* iframe 内页交给外层，不重复出声 */
    var b = document.createElement('button');
    b.id = 'wingBgm'; b.type = 'button';
    b.setAttribute('aria-label', '背景音乐开关');
    b.title = '轻点开关 · 长按换曲';
    b.textContent = '♪';
    b.style.cssText = 'position:fixed;left:14px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:88;' +
      'width:38px;height:38px;border-radius:50%;border:1px solid rgba(201,169,106,.7);' +
      'background:rgba(12,10,8,.82);color:#D8BA7A;font:400 17px/1 Georgia,serif;cursor:pointer;' +
      '-webkit-tap-highlight-color:transparent;backdrop-filter:blur(6px);transition:.2s';
    document.body.appendChild(b);

    var pressT = 0, long = false;
    b.addEventListener('pointerdown', function () { pressT = Date.now(); long = false; });
    b.addEventListener('pointerup', function () {
      if (Date.now() - pressT > 420) long = true;
    });
    b.onclick = function (e) {
      e.stopPropagation();
      if (long) { long = false; openPanel(); return; }
      toggle();
    };

    var q = document.createElement('button');
    q.id = 'wingBgmPick'; q.type = 'button';
    q.setAttribute('aria-label', '选择曲目');
    q.textContent = '曲';
    q.style.cssText = 'position:fixed;left:56px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:88;' +
      'width:26px;height:38px;border-radius:12px;border:1px solid rgba(201,169,106,.34);' +
      'background:rgba(12,10,8,.78);color:#A99B7E;font:400 11px/1 -apple-system,system-ui,sans-serif;cursor:pointer;' +
      '-webkit-tap-highlight-color:transparent;backdrop-filter:blur(6px)';
    q.onclick = function (e) { e.stopPropagation(); openPanel(); };
    document.body.appendChild(q);

    paint();

    if (!on) return;
    var kick = function () {
      window.removeEventListener('pointerdown', kick, true);
      window.removeEventListener('keydown', kick, true);
      start();
    };
    window.addEventListener('pointerdown', kick, true);
    window.addEventListener('keydown', kick, true);
    setTimeout(function () { try { start(); } catch (e) {} }, 900);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.WingBgm = {
    toggle: toggle,
    isOn: function () { return on; },
    next: function () { nextTrack(false); },
    set: function (v) { if (v === false && on) toggle(); if (v === true && !on) toggle(); },
    volume: setVolume,
    trackName: function () { return track().n; }
  };
})();

/* ================= 小站背景皮肤 · 墨山金尘 =================
   不用图片文件，全部用 data-URI 的 SVG + 渐变叠层，静态不闪烁。 */
(function () {
  if (window.__wingSkin) return; window.__wingSkin = 1;

  function svg(inner, w, h) {
    return 'url("data:image/svg+xml;charset=utf8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + inner + '</svg>') + '")';
  }

  /* 两道远山：细金线勾出的山脊 */
  var RIDGE =
    '<path d="M0,300 L70,258 L128,286 L196,206 L252,250 L300,168 L352,236 L410,196 L470,262 L540,214 L600,268 L660,188 L712,246 L770,206 L838,272 L900,226 L958,276 L1020,216 L1080,262 L1140,222 L1200,278 L1268,232 L1330,284 L1440,244" ' +
      'fill="none" stroke="#C9A96A" stroke-width="5.4" stroke-linejoin="round" opacity=".52"/>' +
    '<path d="M0,342 L80,312 L150,340 L222,290 L292,330 L366,286 L438,332 L512,296 L584,338 L656,300 L730,342 L806,304 L880,344 L956,308 L1032,346 L1108,312 L1184,348 L1262,314 L1340,350 L1440,318" ' +
      'fill="none" stroke="#C9A96A" stroke-width="3.2" stroke-linejoin="round" opacity=".26"/>' +
    '<path d="M0,300 L0,420 L1440,420 L1440,244 L1330,284 L1268,232 L1200,278 L1140,222 L1080,262 L1020,216 L958,276 L900,226 L838,272 L770,206 L712,246 L660,188 L600,268 L540,214 L470,262 L410,196 L352,236 L300,168 L252,250 L196,206 L128,286 L70,258 Z" ' +
      'fill="#C9A96A" opacity=".07"/>';

  /* 金尘：固定位置的小星点，绝不闪烁 */
  var dots = '', seed = 7;
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  for (var i = 0; i < 26; i++) {
    var x = (rnd() * 240).toFixed(1), y = (rnd() * 240).toFixed(1),
        r = (0.45 + rnd() * 0.85).toFixed(2), o = (0.10 + rnd() * 0.22).toFixed(2);
    dots += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#E6CC96" opacity="' + o + '"/>';
  }
  for (var j = 0; j < 7; j++) {
    var x2 = (rnd() * 240).toFixed(1), y2 = (rnd() * 240).toFixed(1);
    dots += '<path d="M' + x2 + ',' + (+y2 - 3.2) + ' L' + (+x2 + 0.9) + ',' + (+y2 - 0.9) + ' L' + (+x2 + 3.2) + ',' + y2 +
            ' L' + (+x2 + 0.9) + ',' + (+y2 + 0.9) + ' L' + x2 + ',' + (+y2 + 3.2) + ' L' + (+x2 - 0.9) + ',' + (+y2 + 0.9) +
            ' L' + (+x2 - 3.2) + ',' + y2 + ' L' + (+x2 - 0.9) + ',' + (+y2 - 0.9) + ' Z" fill="#F0DDB4" opacity=".16"/>';
  }

  /* 金线云纹：右上角一枚，作"书口"装饰 */
  var ORN =
    '<g fill="none" stroke="#C9A96A" stroke-width="3" opacity=".55">' +
      '<path d="M300,20 A280,280 0 0 0 20,300" />' +
      '<path d="M300,56 A244,244 0 0 0 56,300" stroke-width="1.6" opacity=".7"/>' +
      '<path d="M300,92 A208,208 0 0 0 92,300" stroke-width="1" opacity=".5"/>' +
    '</g>' +
    '<g fill="none" stroke="#C9A96A" stroke-width="2.4" opacity=".5">' +
      '<path d="M300,196 h-44 v44 h44" />' +
      '<path d="M300,238 h-24 v-24" />' +
    '</g>';

  /* 宣纸颗粒：极淡的噪点，静态贴图 */
  var GRAIN =
    '<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" stitchTiles="stitch"/>' +
    '<feColorMatrix type="saturate" values="0"/></filter>' +
    '<rect width="160" height="160" filter="url(#n)" opacity=".055"/>';

  var MOUNT_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="420" viewBox="0 0 1440 420">' + RIDGE + '</svg>';
  var DUST_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">' + dots + '</svg>';
  var ORN_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">' + ORN + '</svg>';
  var PAPER = svg(GRAIN, 160, 160);

  function isLight() {
    var de = document.documentElement;
    return !!(de && de.classList && de.classList.contains('light'));
  }

  function uri(svgText) {
    return 'data:image/svg+xml;charset=utf8,' + encodeURIComponent(svgText);
  }

  function buildOverlay() {
    var ov = document.getElementById('wingScape');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'wingScape';
    ov.setAttribute('aria-hidden', 'true');
    ov.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden';
    ov.innerHTML =
      '<img id="wingRidge" alt="" style="position:absolute;left:50%;bottom:0;width:168%;max-width:none;' +
        'transform:translateX(-50%);display:block;'+
        '-webkit-mask-image:linear-gradient(to top,#000 42%,rgba(0,0,0,.35) 76%,transparent 100%);'+
        'mask-image:linear-gradient(to top,#000 42%,rgba(0,0,0,.35) 76%,transparent 100%)">' +
      '<img id="wingOrn" alt="" style="position:absolute;top:-70px;right:-96px;width:260px;opacity:.5;display:block">';
    document.body.appendChild(ov);
    return ov;
  }

  function apply() {
    var b = document.body, de = document.documentElement;
    if (!b) return;
    var light = isLight();

    /* 底色 + 两团光晕交给 html，页面里的 body 底色让开，免得把装饰层盖住 */
    de.style.background = light
      ? 'radial-gradient(115% 58% at 50% -8%, rgba(255,253,247,.95), rgba(255,253,247,0) 62%),' +
        'radial-gradient(85% 50% at 94% 104%, rgba(186,152,96,.20), rgba(186,152,96,0) 70%),' +
        'repeating-linear-gradient(90deg, rgba(120,96,58,.05) 0 1px, rgba(0,0,0,0) 1px 54px),' +
        '#EFE7D4'
      : 'radial-gradient(110% 56% at 50% -10%, rgba(201,169,106,.10), rgba(201,169,106,0) 62%),' +
        'radial-gradient(52% 32% at 6% 6%, rgba(201,169,106,.08), rgba(201,169,106,0) 70%),' +
        'radial-gradient(88% 52% at 96% 104%, rgba(132,100,48,.24), rgba(132,100,48,0) 70%),' +
        'repeating-linear-gradient(90deg, rgba(201,169,106,.026) 0 1px, rgba(0,0,0,0) 1px 54px),' +
        '#0A0A08';

    b.style.backgroundColor = 'transparent';
    b.style.backgroundImage = 'none';
    b.style.backgroundRepeat = 'no-repeat';

    var ov = buildOverlay();
    ov.style.backgroundImage = 'url("' + uri(DUST_SVG) + '")';
    ov.style.backgroundSize = '260px 260px';
    ov.style.backgroundRepeat = 'repeat';
    var ridge = ov.querySelector('#wingRidge');
    var orn = ov.querySelector('#wingOrn');
    ridge.src = uri(MOUNT_SVG);
    orn.src = uri(ORN_SVG);
    ridge.style.opacity = light ? '.75' : '.62';
    orn.style.opacity = light ? '.5' : '.45';
  }

  function boot() {
    apply();
    try {
      var de = document.documentElement;
      if (window.MutationObserver && de) {
        new MutationObserver(apply).observe(de, { attributes: true, attributeFilter: ['class'] });
      }
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
