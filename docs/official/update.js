/* 游戏小站 · 在线更新提示 update.js
   联网时读取 release/latest.json，发现更高版本就提示，点一下跳官网页。 */
(function () {
  if (window.__wingUpd) return; window.__wingUpd = 1;
  var CUR = '1.0.79';
  var SITE = 'https://4756v6wvkm-bit.github.io/cangku/official/';
  var K = 'wing.upd.skip';
  var SRC = [
    'https://raw.githubusercontent.com/4756v6wvkm-bit/cangku/main/release/latest.json',
    'https://cdn.jsdelivr.net/gh/4756v6wvkm-bit/cangku@main/release/latest.json'
  ];
  function cmp(a, b) {
    var x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number);
    for (var i = 0; i < 3; i++) {
      var p = x[i] || 0, q = y[i] || 0;
      if (p > q) return 1; if (p < q) return -1;
    }
    return 0;
  }
  function open_() { try { window.open(SITE, '_blank'); } catch (e) { location.href = SITE; } }
  function show(v) {
    try { if (localStorage.getItem(K) === v) return; } catch (e) {}
    var bar = document.createElement('div');
    bar.id = 'wingUpdBar';
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(72px + env(safe-area-inset-bottom));z-index:9998;'
      + 'display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:14px;'
      + 'background:linear-gradient(160deg,#241F17,#12100C);border:1px solid rgba(201,169,106,.55);'
      + 'box-shadow:0 10px 30px rgba(0,0,0,.5);font:12px/1.5 -apple-system,"PingFang SC",sans-serif;color:#EADFC6;'
      + 'transform:translateY(14px);opacity:0;transition:.28s';
    var ic = document.createElement('div');
    ic.textContent = '↑';
    ic.style.cssText = 'flex:0 0 24px;height:24px;line-height:22px;text-align:center;border-radius:50%;'
      + 'border:1px solid rgba(201,169,106,.5);color:#C9A96A;font-size:13px';
    var tx = document.createElement('div');
    tx.style.cssText = 'flex:1;min-width:0';
    tx.innerHTML = '<b style="color:#C9A96A;font-weight:400">发现新版本 v' + v + '</b>' +
      '<div style="font-size:10.5px;color:#A99C82;margin-top:1px">点右侧前往官网更新，存档不会丢</div>';
    var go = document.createElement('button');
    go.type = 'button'; go.textContent = '去更新';
    go.style.cssText = 'flex:0 0 auto;border:1px solid rgba(201,169,106,.6);background:rgba(201,169,106,.16);'
      + 'color:#F0E4C8;border-radius:999px;padding:7px 12px;font-size:11.5px;letter-spacing:.08em';
    var x = document.createElement('button');
    x.type = 'button'; x.textContent = '×';
    x.setAttribute('aria-label', '稍后');
    x.style.cssText = 'flex:0 0 22px;height:22px;border:0;background:transparent;color:#8E8471;font-size:15px;line-height:1';
    go.onclick = function (e) { e.stopPropagation(); open_(); };
    x.onclick = function (e) {
      e.stopPropagation();
      try { localStorage.setItem(K, v); } catch (er) {}
      bar.style.opacity = 0; bar.style.transform = 'translateY(14px)';
      setTimeout(function () { if (bar.parentNode) bar.parentNode.removeChild(bar); }, 260);
    };
    bar.appendChild(ic); bar.appendChild(tx); bar.appendChild(go); bar.appendChild(x);
    bar.onclick = open_;
    (document.body || document.documentElement).appendChild(bar);
    requestAnimationFrame(function () { bar.style.opacity = 1; bar.style.transform = 'translateY(0)'; });
  }
  function check(i, cb) {
    if (i >= SRC.length) { if (cb) cb('fail'); return; }
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
    fetch(SRC[i] + (SRC[i].indexOf('?') < 0 ? '?t=' : '&t=') + Date.now(), ctl ? { signal: ctl.signal, cache: 'no-store' } : { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) {
        clearTimeout(timer);
        var newer = !!(d && d.v && cmp(d.v, CUR) > 0);
        if (newer) show(String(d.v).replace(/^v/i, ''));
        if (cb) cb(newer ? 'new' : 'latest');
      })
      .catch(function () { clearTimeout(timer); check(i + 1, cb); });
  }
  function boot() {
    try {
      if (navigator.onLine === false) return;
      var last = Number(localStorage.getItem('wing.upd.at') || 0);
      if (Date.now() - last < 6 * 3600 * 1000) return;
      localStorage.setItem('wing.upd.at', String(Date.now()));
    } catch (e) {}
    check(0);
  }
  window.__wingUpdCheck = function () {
    try { localStorage.removeItem('wing.upd.at'); } catch (e) {}
    return new Promise(function (res) { check(0, res); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 1200); });
  else setTimeout(boot, 1200);
})();
