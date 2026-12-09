/* 游戏小站 · 在线更新提示 update.js
   联网时读取 release/latest.json，发现更高版本就提示，点一下跳官网页。 */
(function () {
  if (window.__wingUpd) return; window.__wingUpd = 1;
  var CUR = '2.0.19';
  var CODE = 219;
  var SITE = 'https://4756v6wvkm-bit.github.io/cangku/official/';
  var K = 'wing.upd.skip';
  var SRC = [
    'https://4756v6wvkm-bit.github.io/cangku/update/latest.json',
    'https://cdn.jsdelivr.net/gh/4756v6wvkm-bit/cangku@main/release/latest.json',
    'https://raw.githubusercontent.com/4756v6wvkm-bit/cangku/main/release/latest.json'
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
    if (document.getElementById('wingUpdMask')) return;
    var mask = document.createElement('div');
    mask.id = 'wingUpdMask';
    mask.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;'
      + 'padding:24px;background:rgba(6,6,5,.62);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);'
      + 'font:13px/1.6 -apple-system,"PingFang SC",system-ui,sans-serif;opacity:0;transition:.22s';
    var card = document.createElement('div');
    card.style.cssText = 'width:100%;max-width:340px;border-radius:18px;padding:22px 20px 16px;'
      + 'background:linear-gradient(165deg,#262019,#12100C);border:1px solid rgba(201,169,106,.55);'
      + 'box-shadow:0 18px 50px rgba(0,0,0,.6);color:#EADFC6;transform:translateY(10px);transition:.24s';
    card.innerHTML = '<div style="font:400 17px/1.4 \'Songti SC\',serif;letter-spacing:.12em;color:#E8DCC2">发 现 新 版 本</div>'
      + '<div style="margin-top:6px;font-size:22px;letter-spacing:.04em;color:#C9A96A">v' + v + '</div>'
      + '<div style="margin-top:8px;font-size:11.5px;color:#9C927B;line-height:1.7">当前版本 v' + CUR + '。官网已经放出新版，更新后体验更稳，<b style="color:#D8C9A8;font-weight:400">存档不会丢</b>。</div>';
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:9px;margin-top:18px';
    var later = document.createElement('button');
    later.type = 'button'; later.textContent = '稍后';
    later.style.cssText = 'flex:0 0 92px;border:1px solid rgba(201,169,106,.28);background:transparent;color:#A89C84;'
      + 'border-radius:10px;padding:10px 0;font-size:12.5px;letter-spacing:.06em';
    var go = document.createElement('button');
    go.type = 'button'; go.textContent = '去官网更新';
    go.style.cssText = 'flex:1;border:1px solid rgba(201,169,106,.65);background:rgba(201,169,106,.18);color:#F2E8D2;'
      + 'border-radius:10px;padding:10px 0;font-size:12.5px;letter-spacing:.12em';
    function close(skip) {
      if (skip) { try { localStorage.setItem(K, v); } catch (e) {} }
      mask.style.opacity = 0; card.style.transform = 'translateY(10px)';
      setTimeout(function () { if (mask.parentNode) mask.parentNode.removeChild(mask); }, 240);
    }
    later.onclick = function () { close(true); };
    go.onclick = function () { close(true); open_(); };
    row.appendChild(later); row.appendChild(go);
    card.appendChild(row);
    var foot = document.createElement('div');
    foot.style.cssText = 'margin-top:10px;font-size:10px;color:#7E7561;text-align:center';
    foot.textContent = '也可以到 设置 · 检查更新 里再查看';
    card.appendChild(foot);
    mask.appendChild(card);
    (document.body || document.documentElement).appendChild(mask);
    requestAnimationFrame(function () { mask.style.opacity = 1; card.style.transform = 'translateY(0)'; });
    mask.addEventListener('click', function (e) { if (e.target === mask) close(true); });
  }
  function one(url) {
    return new Promise(function (res, rej) {
      var ctl = ('AbortController' in window) ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctl) ctl.abort(); rej(0); }, 5000);
      fetch(url + (url.indexOf('?') < 0 ? '?t=' : '&t=') + Date.now(), ctl ? { signal: ctl.signal, cache: 'no-store' } : { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (d) { clearTimeout(timer); res(d); })
        .catch(function (e) { clearTimeout(timer); rej(e); });
    });
  }
  function check(cb) {
    Promise.all(SRC.map(function (u) { return one(u).catch(function () { return null; }); })).then(function (arr) {
      // 多个源可能缓存不同步，取版本号最高的那个，避免旧缓存盖住新公告
      var d = null;
      for (var i = 0; i < arr.length; i++) {
        var it = arr[i];
        if (!it || !/^\d+(\.\d+){0,2}$/.test(String(it.v || '').replace(/^v/i, ''))) continue;
        if (!d || cmp(it.v, d.v) > 0) d = it;
      }
      var rv = d ? String(d.v).replace(/^v/i, '') : '';
      // 以 versionCode 为准：版本号写法（如 1.1.1 / 1.1.11）不影响判断
      var newer = false;
      if (d) {
        if (typeof d.code === 'number') newer = d.code > CODE;
        else newer = cmp(rv, CUR) > 0;
      }
      window.__wingUpdLast = { cur: CUR, code: CODE, remote: rv, remoteCode: d ? d.code : null, newer: newer };
      if (newer) show(rv);
      if (cb) cb(d ? (newer ? 'new' : 'latest') : 'fail');
    });
  }
  function boot() {
    try {
      if (navigator.onLine === false) return;
      var last = Number(localStorage.getItem('wing.upd.at') || 0);
      if (Date.now() - last < 6 * 3600 * 1000) return;
      localStorage.setItem('wing.upd.at', String(Date.now()));
    } catch (e) {}
    check();
  }
  window.__wingUpdCheck = function () {
    try { localStorage.removeItem('wing.upd.at'); } catch (e) {}
    window.__wingUpdLast = null;
    return new Promise(function (res) { check(res); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 1200); });
  else setTimeout(boot, 1200);
})();
