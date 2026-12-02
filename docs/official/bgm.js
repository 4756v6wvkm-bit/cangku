/* 小站背景音乐 · 纯 WebAudio 程序化生成，无音频文件，断网可响 */
(function () {
  'use strict';
  var KEY = 'wing.bgm.v1';
  var on = true;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) {}

  var top = false, shell = false;
  try { top = (window.top === window.self); } catch (e) { top = true; }
  try { if (window.top && window.top.__singleshell) shell = true; } catch (e) {}

  var ctx = null, master = null, pad = null, timer = null, started = false;
  var CH = [
    [220.00, 277.18, 329.63],  /* Am  */
    [196.00, 246.94, 293.66],  /* G   */
    [174.61, 220.00, 261.63],  /* F   */
    [164.81, 207.65, 246.94]   /* Em  */
  ];
  var BELL = [523.25, 587.33, 659.25, 783.99, 880.00, 987.77];
  var ci = 0;

  function ensure() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.055;
      master.connect(ctx.destination);
      pad = ctx.createBiquadFilter();
      pad.type = 'lowpass';
      pad.frequency.value = 760;
      pad.Q.value = 0.6;
      pad.connect(master);
      return true;
    } catch (e) { ctx = null; return false; }
  }

  function chord(freqs, t0, dur) {
    freqs.forEach(function (f, i) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = i === 0 ? 'triangle' : 'sine';
      o.frequency.value = f;
      o.detune.value = (i - 1) * 4;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.5, t0 + 2.2);
      g.gain.linearRampToValueAtTime(0.22, t0 + dur - 1.6);
      g.gain.linearRampToValueAtTime(0, t0 + dur);
      o.connect(g); g.connect(pad);
      o.start(t0); o.stop(t0 + dur + 0.2);
    });
  }

  function bell(t0) {
    var f = BELL[Math.floor(Math.random() * BELL.length)];
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.16, t0 + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 2.6);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + 2.7);
  }

  function loop() {
    if (!ctx || !on) return;
    var now = ctx.currentTime;
    chord(CH[ci % CH.length], now + 0.05, 9.5);
    ci++;
    var bells = 1 + Math.floor(Math.random() * 2);
    for (var i = 0; i < bells; i++) bell(now + 2 + Math.random() * 6);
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
    }, 9000);
  }

  function stop() {
    started = false;
    if (timer) { clearInterval(timer); timer = null; }
    try { if (ctx && ctx.state === 'running') ctx.suspend(); } catch (e) {}
  }

  function toggle() {
    on = !on;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    if (on) { started = false; start(); paint(); } else { stop(); paint(); }
  }

  function paint() {
    var b = document.getElementById('wingBgm');
    if (!b) return;
    b.textContent = on ? '♪' : '♪';
    b.style.opacity = on ? '.9' : '.4';
    b.style.borderColor = on ? 'rgba(201,169,106,.55)' : 'rgba(255,255,255,.18)';
    b.style.textDecoration = on ? 'none' : 'line-through';
  }

  function init() {
    if (!(top || shell)) return;            /* iframe 内页交给外层，不重复出声 */
    var b = document.createElement('button');
    b.id = 'wingBgm'; b.type = 'button';
    b.setAttribute('aria-label', '背景音乐开关');
    b.textContent = '♪';
    b.style.cssText = 'position:fixed;left:14px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:88;' +
      'width:38px;height:38px;border-radius:50%;border:1px solid rgba(201,169,106,.55);' +
      'background:rgba(12,10,8,.82);color:#D8BA7A;font:400 17px/1 Georgia,serif;cursor:pointer;' +
      '-webkit-tap-highlight-color:transparent;backdrop-filter:blur(6px);transition:.2s';
    document.body.appendChild(b);
    b.onclick = function (e) { e.stopPropagation(); toggle(); };
    paint();

    if (!on) return;
    var kick = function () {
      window.removeEventListener('pointerdown', kick, true);
      window.removeEventListener('keydown', kick, true);
      start();
    };
    window.addEventListener('pointerdown', kick, true);
    window.addEventListener('keydown', kick, true);
    /* 已经有过交互的话，直接试着起 */
    setTimeout(function () { try { start(); } catch (e) {} }, 900);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.WingBgm = { toggle: toggle, isOn: function () { return on; } };
})();
