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
