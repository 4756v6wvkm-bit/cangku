/* 游戏小站 · 统一开发者模式 devmode.js
   首页选择游戏 → 各内置游戏自动进入开发者模式；游戏内也可单独开关。 */
(function () {
  if (window.__wingDevLoaded) return; window.__wingDevLoaded = 1;
  var K = 'wing.dev.v1';
  var REG = [
    { p: 'life',       n: '人生模拟器',   keys: ['life-sim-meta-v2'] },
    { p: 'aviation',   n: '航空纪元',     keys: ['airline.tycoon.fusion.v1', 'air.tycoon.v1'] },
    { p: 'undercover', n: '谁是卧底',     keys: ['wodi.ach.v1'] },
    { p: 'system',     n: '系统纪元',     keys: ['sys.era.v1'] },
    { p: 'runner',     n: '星空跑酷',     keys: ['starrunner_best_v1'] },
    { p: 'universe',   n: '宇宙纪元',     keys: ['uni.v1'] },
    { p: 'overview',   n: '总览中枢',     keys: ['wing.link.v1', 'wing.recent', 'wing.fav.v1', 'wing.ach.v1', 'wing.end.v1'] },
    { p: 'code',       n: '代码工坊',     keys: ['polycode.v1.*'] },
    { p: 'profile',    n: '档案',         keys: ['wing.nick', 'wing.reg.v1'] },
    { p: 'starcard',   n: '星宿翻牌',     keys: ['star.prog.v1'] },
    { p: 'colony',     n: '星际拓荒',     keys: ['wing.colony.v1'] },
    { p: 'detective',  n: '侦探手记',     keys: ['wing.detective.v1'] },
    { p: 'survival',   n: '余烬十五日',   keys: ['wing.survival.v1'] },
    { p: 'maint',      n: '机库值班',     keys: ['wing.maint.v1'] },
    { p: 'tower',      n: '塔台指挥',     keys: ['wing.tower.v2','wing.tower.v1'] },
    { p: 'cook',       n: '做饭模拟器',   keys: ['wing.cook.v1'] }
  ];
  var NOBOOST = /^(day|days|year|years|month|age|hour|minute|second|ts|time|at|date|stamp|seed|id|uid|ver|vercode)$/i;

  function pageKey() {
    if (window.__wingPage) return window.__wingPage;
    var f = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/i, '');
    return f === '' || f === 'home' ? 'index' : f;
  }
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(K) || 'null');
      if (!o || typeof o !== 'object') o = { on: 0, games: [] };
      if (!Array.isArray(o.games)) o.games = [];
      return o;
    } catch (e) { return { on: 0, games: [] }; }
  }
  function save(o) { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} }
  function regOf(p) { for (var i = 0; i < REG.length; i++) if (REG[i].p === p) return REG[i]; return null; }
  function isOn(p) { var d = load(); return !!d.on && d.games.indexOf(p) >= 0; }
  function keysOf(g) {
    var out = [];
    g.keys.forEach(function (k) {
      if (k.slice(-1) === '*') {
        var pre = k.slice(0, -1);
        for (var i = 0; i < localStorage.length; i++) {
          var key = localStorage.key(i);
          if (key && key.indexOf(pre) === 0) out.push(key);
        }
      } else out.push(k);
    });
    return out;
  }
  function toast(t) {
    var el = document.createElement('div'); el.className = 'dv-toast'; el.textContent = t;
    document.body.appendChild(el);
    setTimeout(function () { el.classList.add('on'); }, 20);
    setTimeout(function () { el.classList.remove('on'); setTimeout(function () { el.remove(); }, 300); }, 1500);
  }

  /* ---------- 样式 ---------- */
  var CSS = ''
    + '.dv-pill{display:inline-flex;align-items:center;gap:6px;margin-top:12px;margin-left:8px;padding:5px 12px;border-radius:999px;'
    + 'border:1px solid rgba(201,169,106,.4);background:rgba(201,169,106,.06);color:#C9B48A;text-decoration:none;font-size:10.5px;'
    + 'letter-spacing:.1em;cursor:pointer;font-family:inherit}'
    + '.dv-pill.on{border-color:rgba(201,169,106,.75);background:rgba(201,169,106,.16);color:#F0E4C8}'
    + '.dv-chip{position:fixed;right:14px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:60;border:1px solid rgba(201,169,106,.5);'
    + 'background:rgba(12,10,8,.86);color:#D8C69C;border-radius:9px;padding:5px 8px;font:400 9.5px/1.4 -apple-system,sans-serif;'
    + 'letter-spacing:.14em;cursor:pointer;backdrop-filter:blur(6px)}'
    + '.dv-chip.on{border-color:rgba(214,180,110,.9);color:#F3E7C9;box-shadow:0 0 0 1px rgba(201,169,106,.18) inset}'
    + '.dv-mask{position:fixed;inset:0;background:rgba(6,5,4,.72);z-index:80;display:flex;align-items:center;justify-content:center;padding:16px}'
    + '.dv-box{width:100%;max-width:430px;max-height:86vh;overflow:auto;border:1px solid rgba(201,169,106,.4);border-radius:16px;'
    + 'background:linear-gradient(165deg,#171410,#0C0B09 60%);color:#E7DECB;padding:15px;font:400 13px/1.6 -apple-system,sans-serif;'
    + 'letter-spacing:.02em;box-shadow:0 20px 60px rgba(0,0,0,.6)}'
    + '.dv-h{display:flex;align-items:baseline;justify-content:space-between;gap:10px;border-bottom:1px solid rgba(201,169,106,.25);padding-bottom:9px}'
    + '.dv-h b{font:400 14px/1 Georgia,"Songti SC",serif;letter-spacing:.24em;color:#F0E4C8}'
    + '.dv-h button{border:0;background:transparent;color:#9A917C;font-size:16px;cursor:pointer}'
    + '.dv-note{font-size:10.5px;color:#8E8574;line-height:1.8;margin:9px 0 0}'
    + '.dv-row{display:flex;align-items:center;gap:9px;padding:9px 0;border-bottom:1px dashed rgba(201,169,106,.14);cursor:pointer}'
    + '.dv-row:last-child{border-bottom:0}'
    + '.dv-row .ck{width:16px;height:16px;flex:0 0 16px;border-radius:4px;border:1px solid rgba(201,169,106,.45);'
    + 'display:grid;place-items:center;font-size:10px;color:#F0E4C8}'
    + '.dv-row .ck.on{background:rgba(201,169,106,.28);border-color:rgba(201,169,106,.8)}'
    + '.dv-row .nm{flex:1;font-size:12px}'
    + '.dv-row .st{font-size:9.5px;color:#9A917C}'
    + '.dv-row .st.on{color:#C9A96A}'
    + '.dv-btns{display:flex;flex-wrap:wrap;gap:7px;margin-top:11px}'
    + '.dv-btn{flex:1 1 46%;border:1px solid rgba(201,169,106,.45);background:rgba(201,169,106,.08);color:#EFE2C4;'
    + 'border-radius:9px;padding:9px 8px;font:400 11px/1.4 inherit;letter-spacing:.06em;cursor:pointer}'
    + '.dv-btn.warn{border-color:rgba(178,86,64,.55);color:#E4B9A2;background:rgba(140,60,40,.12)}'
    + '.dv-btn.wide{flex:1 1 100%}'
    + '.dv-sec{font-size:10px;letter-spacing:.22em;color:#9A917C;margin:15px 0 4px}'
    + '.dv-key{border:1px solid rgba(201,169,106,.2);border-radius:10px;padding:9px;margin-top:8px;background:rgba(0,0,0,.22)}'
    + '.dv-key .kk{font-size:10px;color:#C9A96A;letter-spacing:.03em;word-break:break-all}'
    + '.dv-key textarea{width:100%;margin-top:7px;min-height:74px;resize:vertical;background:rgba(0,0,0,.36);border:1px solid rgba(201,169,106,.22);'
    + 'border-radius:8px;color:#DCD3BE;font:400 10.5px/1.5 ui-monospace,Menlo,monospace;padding:7px;outline:none}'
    + '.dv-key .kb{display:flex;gap:6px;margin-top:6px}'
    + '.dv-key .kb button{flex:1;border:1px solid rgba(201,169,106,.35);background:transparent;color:#DCCFB4;border-radius:7px;'
    + 'padding:5px;font:400 10px/1.4 inherit;cursor:pointer}'
    + '.dv-empty{font-size:10.5px;color:#8E8574;padding:7px 0}'
    + '.dv-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translate(-50%,8px);opacity:0;'
    + 'background:rgba(12,10,8,.94);border:1px solid rgba(201,169,106,.45);color:#EADFC5;border-radius:10px;padding:9px 14px;'
    + 'font-size:11.5px;transition:.28s;z-index:120;max-width:88%;text-align:center}'
    + '.dv-toast.on{opacity:1;transform:translate(-50%,0)}';
  CSS += ''
    + '.dv-sub{font-size:9.5px;letter-spacing:.2em;color:#9A917C;margin:14px 0 2px;padding-top:8px;border-top:1px dashed rgba(201,169,106,.18)}'
    + '.dv-grow{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px dashed rgba(201,169,106,.12)}'
    + '.dv-grow .nm{flex:1;font-size:12px}'
    + '.dv-grow .ck2{width:15px;height:15px;border-radius:4px;border:1px solid rgba(201,169,106,.45);display:grid;place-items:center;font-size:9px;color:#F0E4C8;flex:0 0 15px}'
    + '.dv-grow .ck2.on{background:rgba(201,169,106,.3);border-color:rgba(201,169,106,.8)}'
    + '.dv-mini{border:1px solid rgba(201,169,106,.32);background:rgba(201,169,106,.06);color:#D9C9A5;border-radius:6px;padding:3px 7px;font:400 9.5px/1.3 inherit;cursor:pointer}'
    + '.dv-mini.warn{border-color:rgba(178,86,64,.45);color:#E0AE97}'
    + '.dv-av{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:8px}'
    + '.dv-av label{display:flex;align-items:center;gap:6px;border:1px solid rgba(201,169,106,.22);border-radius:8px;background:rgba(0,0,0,.22);padding:6px 8px;font-size:10px;color:#B9AF98}'
    + '.dv-av label span{flex:0 0 auto}'
    + '.dv-av input{flex:1;min-width:0;width:100%;background:transparent;border:0;outline:0;color:#F1E9D6;font:400 12px/1.4 inherit;text-align:right;font-variant-numeric:tabular-nums}'
    + '.dv-tg{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}'
    + '.dv-tg button{border:1px solid rgba(201,169,106,.28);background:rgba(201,169,106,.04);color:#B9AF98;border-radius:7px;padding:5px 8px;font:400 9.5px/1.3 inherit;cursor:pointer}'
    + '.dv-tg button.on{border-color:rgba(201,169,106,.8);background:rgba(201,169,106,.16);color:#F0E4C8}'
    + '.dv-pw{width:100%;background:rgba(0,0,0,.36);border:1px solid rgba(201,169,106,.3);border-radius:8px;color:#EADFC5;padding:9px 10px;font:400 12px/1.4 inherit;outline:none;letter-spacing:.1em;margin-top:6px}';
  var st = document.createElement('style'); st.textContent = CSS;
  document.head.appendChild(st);

  /* ---------- 面板 ---------- */
  var mask = null, clearArm = 0;
  function closePanel() { if (mask) { var m = mask; mask = null; m.remove(); } }
  function openPanel(html) {
    closePanel();
    mask = document.createElement('div'); mask.className = 'dv-mask';
    mask.innerHTML = '<div class="dv-box">' + html + '</div>';
    document.body.appendChild(mask);
    mask.addEventListener('click', function (e) { if (e.target === mask) closePanel(); });
    var x = mask.querySelector('.dv-x'); if (x) x.onclick = closePanel;
    return mask;
  }

  /* ---------- 资源拉满 ---------- */
  function inflate(o, depth) {
    if (depth > 6 || o === null || typeof o !== 'object') return o;
    if (Array.isArray(o)) return o;
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (typeof v === 'number') {
        if (NOBOOST.test(k)) return;
        if (!isFinite(v)) return;
        if (v < 9999) o[k] = Math.min(9999999, Math.round(Math.max(v * 20, 9999)));
      } else if (v && typeof v === 'object') {
        o[k] = inflate(v, depth + 1);
      }
    });
    return o;
  }
  function boost() {
    var g = regOf(pageKey()); if (!g) return;
    var n = 0, fail = 0;
    keysOf(g).forEach(function (k) {
      var raw = localStorage.getItem(k); if (!raw) return;
      try {
        var o = JSON.parse(raw);
        if (!o || typeof o !== 'object') return;
        localStorage.setItem(k, JSON.stringify(inflate(o, 0))); n++;
      } catch (e) { fail++; }
    });
    if (n) toast('已把 ' + n + ' 份存档的数值拉满 · 刷新后生效');
    else toast('本游戏还没有存档，先玩一小步再来');
    refresh();
  }
  function clearKeys() {
    var g = regOf(pageKey()); if (!g) return;
    var n = 0;
    keysOf(g).forEach(function (k) { if (localStorage.getItem(k) !== null) { localStorage.removeItem(k); n++; } });
    toast(n ? '已清空 ' + n + ' 份本游戏存档' : '本来就没有存档');
    refresh();
  }
  function addCoins(n) {
    var cur = Number(localStorage.getItem('wing.coins.v1') || '0'); if (!isFinite(cur)) cur = 0;
    localStorage.setItem('wing.coins.v1', String(Math.max(0, cur + n)));
    try {
      var l = JSON.parse(localStorage.getItem('wing.coins.log.v1') || '[]'); if (!Array.isArray(l)) l = [];
      l.unshift({ n: n, why: '开发者注入', at: Date.now() });
      localStorage.setItem('wing.coins.log.v1', JSON.stringify(l.slice(0, 60)));
    } catch (e) {}
    toast('金币 ' + (n > 0 ? '+' : '') + n + ' · 当前 ' + Math.max(0, cur + n));
    refresh();
  }

  /* ---------- 游戏内抽屉 ---------- */
  function inGamePanel() {
    var p = pageKey(), g = regOf(p), on = isOn(p);
    var html = '<div class="dv-h"><b>开 发 者 模 式</b><button class="dv-x" type="button">×</button></div>'
      + '<div class="dv-note">' + (g ? '当前：' + g.n + ' · ' + (on ? '已开启' : '未开启') : '当前页面不在内置游戏清单里')
      + '<br>这里改的是本地存档，改完点「刷新页面」才会被游戏读到。</div>';
    if (!g) { html += '<div class="dv-btns"><button class="dv-btn wide" data-a="home">开发者设置（首页）</button></div>'; openPanel(html); bind(html); return; }
    var sum = keysOf(g).map(function (k) {
      var raw = localStorage.getItem(k);
      return '<div class="dv-key"><div class="kk">' + k + '</div>'
        + (raw === null ? '<div class="dv-empty">暂无存档 · 进游戏走一步就会生成</div>'
          : '<textarea data-k="' + k + '" spellcheck="false">' + esc(raw) + '</textarea>'
            + '<div class="kb"><button data-save="' + k + '" type="button">保存这份</button>'
            + '<button data-clr="' + k + '" type="button">清空</button></div>')
        + '</div>';
    }).join('');
    html += '<div class="dv-sec">快 捷</div>'
      + '<div class="dv-btns">'
      + '<button class="dv-btn" data-a="boost">资源拉满</button>'
      + '<button class="dv-btn" data-a="coin">金币 +9999</button>'
      + '<button class="dv-btn warn" data-a="clear">清空本游戏存档</button>'
      + '<button class="dv-btn" data-a="reload">刷新页面</button>'
      + '</div>'
      + '<div class="dv-sec">本 游 戏 开 关</div>'
      + '<div class="dv-row" data-a="toggle"><div class="ck' + (on ? ' on' : '') + '">' + (on ? '✓' : '') + '</div>'
      + '<div class="nm">' + g.n + ' · 开发者模式</div><div class="st' + (on ? ' on' : '') + '">' + (on ? '已开' : '关') + '</div></div>'
      + '<div class="dv-sec">存 档</div>' + (sum || '<div class="dv-empty">没有找到存档键</div>')
      + '<div class="dv-btns"><button class="dv-btn wide" data-a="hub">打开统一开发者中心</button>'
      + (p === 'aviation' ? '<button class="dv-btn wide" data-a="avpar">航空参数（融合面板）</button>' : '')
      + '<button class="dv-btn wide" data-a="home">去首页配置所有游戏</button></div>';
    openPanel(html);
    var box = mask.querySelector('.dv-box');
    box.addEventListener('click', function (e) {
      var t = e.target;
      var a = t.getAttribute && t.getAttribute('data-a');
      if (a === 'boost') return boost();
      if (a === 'coin') return addCoins(9999);
      if (a === 'clear') {
        if (!clearArm) { clearArm = 1; toast('再点一次「清空本游戏存档」才真的清'); setTimeout(function () { clearArm = 0; }, 3000); return; }
        clearArm = 0; clearKeys(); return;
      }
      if (a === 'reload') return location.reload();
      if (a === 'hub') { closePanel(); setTimeout(homePanel, 60); return; }
      if (a === 'avpar') { closePanel(); setTimeout(homePanel, 60); return; }
      if (a === 'home') { var u = (location.pathname.indexOf('/site/') >= 0 ? 'home.html' : 'index.html') + '#dev';
        if (window.__nav) return window.__nav(u); location.href = u; return; }
      if (a === 'toggle') {
        var d = load();
        if (!d.on) { d.on = 1; if (d.games.indexOf(pageKey()) < 0) d.games.push(pageKey()); }
        else if (d.games.indexOf(pageKey()) >= 0) d.games.splice(d.games.indexOf(pageKey()), 1);
        else d.games.push(pageKey());
        save(d); toast('已' + (isOn(pageKey()) ? '开启' : '关闭') + '开发者模式'); refresh();
        return;
      }
      var sv = t.getAttribute && t.getAttribute('data-save');
      if (sv) {
        var ta = box.querySelector('textarea[data-k="' + sv + '"]');
        try { JSON.parse(ta.value); localStorage.setItem(sv, ta.value); toast('已保存 · 刷新后生效'); }
        catch (err) { toast('JSON 格式不对，没保存'); }
        return;
      }
      var cl = t.getAttribute && t.getAttribute('data-clr');
      if (cl) { localStorage.removeItem(cl); toast('已清空 ' + cl); refresh(); }
    });
  }
  function pw() { try { return localStorage.getItem('wing.dev.pw.v1') || 'zhuoxuan540888'; } catch (e) { return 'zhuoxuan540888'; } }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function refresh(){ if(mask) inGamePanel(); else render(); }

  /* ---------- 航空纪元参数（与 av.era.dev.v1 共用） ---------- */
  var AVK = 'av.era.dev.v1';
  var AVDEF = { cash:150, rivals:3, comp:1, demand:1, risk:1, noEvent:0, noAccident:0, zeroCost:0,
    noDecision:0, startYear:1910, unlockAll:0, freeBuy:0, noRange:0, jumpYear:1950 };
  function avLoad() {
    var o = {}; try { o = JSON.parse(localStorage.getItem(AVK) || '{}') || {}; } catch (e) {}
    var d = {}; Object.keys(AVDEF).forEach(function (k) { d[k] = (o[k] == null ? AVDEF[k] : o[k]); });
    return d;
  }
  function avSave(o) { try { localStorage.setItem(AVK, JSON.stringify(o)); } catch (e) {} }

  /* ---------- 通用：键集合 / 导出 / 备份 ---------- */
  function allKeys() {
    var out = [], i, k;
    var pref = /^(wing\.|av\.|air\.|airline\.|life-sim|wodi\.|sys\.|star\.|polycode\.|colony\.)/;
    for (i = 0; i < localStorage.length; i++) {
      k = localStorage.key(i);
      if (k && pref.test(k)) out.push(k);
    }
    return out.sort();
  }
  function bytesOf() {
    var n = 0, i, k;
    for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); n += k.length + String(localStorage.getItem(k) || '').length; }
    return n;
  }
  function exportAll() {
    var o = {};
    allKeys().forEach(function (k) { o[k] = localStorage.getItem(k); });
    return JSON.stringify({ v: 1, at: new Date().toISOString(), items: o }, null, 1);
  }
  function importAll(txt) {
    var d = null; try { d = JSON.parse(txt); } catch (e) {}
    if (!d || !d.items) { toast('导入内容不是有效的存档包'); return 0; }
    var n = 0; Object.keys(d.items).forEach(function (k) { try { localStorage.setItem(k, d.items[k]); n++; } catch (e) {} });
    toast('已导入 ' + n + ' 份存档');
    return n;
  }
  function backupAll() {
    try { localStorage.setItem('wing.dev.bak.v1', exportAll()); localStorage.setItem('wing.dev.bak.at', String(Date.now())); toast('已备份 ' + allKeys().length + ' 份存档'); }
    catch (e) { toast('备份失败，本地空间可能不够'); }
  }
  function restoreAll() {
    var b = localStorage.getItem('wing.dev.bak.v1');
    if (!b) { toast('还没有备份'); return; }
    var n = importAll(b); toast('已从备份恢复 ' + n + ' 份存档');
  }
  function inflateAllGames() {
    var n = 0;
    allKeys().forEach(function (k) {
      var raw = localStorage.getItem(k); if (!raw) return;
      try { var o = JSON.parse(raw); if (o && typeof o === 'object') { localStorage.setItem(k, JSON.stringify(inflate(o, 0))); n++; } } catch (e) {}
    });
    toast('已把 ' + n + ' 份存档数值拉满 · 回游戏刷新生效');
  }
  function gameBoost(p) {
    var g = regOf(p); if (!g) return;
    var n = 0;
    keysOf(g).forEach(function (k) {
      var raw = localStorage.getItem(k); if (!raw) return;
      try { var o = JSON.parse(raw); if (o && typeof o === 'object') { localStorage.setItem(k, JSON.stringify(inflate(o, 0))); n++; } } catch (e) {}
    });
    toast(n ? (g.n + ' · 已拉满 ' + n + ' 份') : (g.n + ' 还没有存档'));
  }
  function gameClear(p) {
    var g = regOf(p); if (!g) return;
    var n = 0;
    keysOf(g).forEach(function (k) { if (localStorage.getItem(k) !== null) { localStorage.removeItem(k); n++; } });
    toast(n ? (g.n + ' · 已清空 ' + n + ' 份') : (g.n + ' 本来就没有存档'));
  }

  /* ---------- 首页：统一开发者中心 ---------- */
  function homePanel() {
    var d = load(), av = avLoad();
    var rows = REG.map(function (g) {
      var on = !!d.on && d.games.indexOf(g.p) >= 0;
      return '<div class="dv-grow" data-g="' + g.p + '">'
        + '<div class="ck2' + (on ? ' on' : '') + '">' + (on ? '✓' : '') + '</div>'
        + '<div class="nm">' + g.n + '</div>'
        + '<button class="dv-mini" data-boost="' + g.p + '" type="button">拉满</button>'
        + '<button class="dv-mini warn" data-clrg="' + g.p + '" type="button">清档</button></div>';
    }).join('');
    var num = function (k, label, unit) {
      return '<label><span>' + label + '</span><input type="text" inputmode="decimal" data-av="' + k + '" value="' + av[k] + '"><span>' + unit + '</span></label>';
    };
    var tg = function (k, label) {
      return '<button type="button" class="' + (av[k] ? 'on' : '') + '" data-avt="' + k + '">' + (av[k] ? '✓ ' : '') + label + '</button>';
    };
    var html = '<div class="dv-h"><b>开 发 者 中 心</b><button class="dv-x" type="button">×</button></div>'
      + '<div class="dv-note">这里是全站统一控制台：每个内置游戏的存档、资源与开关都在这一页改，改完回到游戏刷新即生效。<br>'
      + '总开关：' + (d.on ? '<span style="color:#C9A96A">已开启</span>' : '<span style="color:#9A917C">关闭中</span>')
      + ' · 已授权 ' + d.games.length + ' / ' + REG.length + ' 个游戏</div>'
      + '<div class="dv-btns">'
      + '<button class="dv-btn" data-a="allon">全部开启</button>'
      + '<button class="dv-btn" data-a="alloff">全部关闭</button>'
      + '<button class="dv-btn" data-a="open">总开关切换</button>'
      + '<button class="dv-btn warn" data-a="quit">退出开发者</button>'
      + '</div>'

      + '<div class="dv-sub">资 源</div>'
      + '<div class="dv-btns">'
      + '<button class="dv-btn" data-a="boostAll">全部存档拉满</button>'
      + '<button class="dv-btn" data-a="coin">金币 +9999</button>'
      + '<button class="dv-btn" data-a="coin10">金币 +99999</button>'
      + '<button class="dv-btn warn" data-a="coin0">金币清零</button>'
      + '</div>'

      + '<div class="dv-sub">航 空 纪 元 · 参 数 融 合</div>'
      + '<div class="dv-note" style="margin:4px 0 0">与《航空纪元》内的开发者面板共用同一份本地参数，这里改完进游戏即按新参数开局。</div>'
      + '<div class="dv-av">'
      + num('cash', '起始资金', '万') + num('rivals', '对手数', '家')
      + num('comp', '竞争压力', '×') + num('demand', '市场需求', '×')
      + num('risk', '事故风险', '×') + num('startYear', '开局年份', '年')
      + num('jumpYear', '跳转年份', '年')
      + '</div>'
      + '<div class="dv-tg">'
      + tg('noEvent', '关随机事件') + tg('noAccident', '关事故') + tg('zeroCost', '关固定开支')
      + tg('noDecision', '关年度抉择') + tg('unlockAll', '解锁全部机型') + tg('freeBuy', '购机免费')
      + tg('noRange', '解除航程')
      + '</div>'
      + '<div class="dv-btns">'
      + '<button class="dv-btn" data-a="avdef">航空参数复原</button>'
      + '<button class="dv-btn" data-a="avgo">去航空纪元</button>'
      + '</div>'

      + '<div class="dv-sub">内 置 游 戏</div>' + rows

      + '<div class="dv-sub">备 份 与 迁 移</div>'
      + '<div class="dv-btns">'
      + '<button class="dv-btn" data-a="backup">一键备份</button>'
      + '<button class="dv-btn" data-a="restore">恢复备份</button>'
      + '<button class="dv-btn" data-a="export">导出全部存档</button>'
      + '<button class="dv-btn" data-a="import">导入文本框内容</button>'
      + '</div>'
      + '<textarea id="dvIO" placeholder="导出的存档包会出现在这里；粘贴存档包后点「导入文本框内容」即可写入本机" '
      + 'style="width:100%;box-sizing:border-box;margin-top:8px;min-height:66px;resize:vertical;background:rgba(0,0,0,.36);'
      + 'border:1px solid rgba(201,169,106,.22);border-radius:8px;color:#DCD3BE;font:400 10px/1.5 ui-monospace,Menlo,monospace;padding:7px"></textarea>'

      + '<div class="dv-sub">调 试 与 口 令</div>'
      + '<div class="dv-note" style="margin-top:4px">存档键 ' + allKeys().length + ' 个 · 占用 ' + (bytesOf() / 1024).toFixed(1) + ' KB · 页面 ' + pageKey()
      + ' · 备份 ' + (localStorage.getItem('wing.dev.bak.v1') ? '有' : '无') + '</div>'
      + '<input class="dv-pw" id="dvPwNew" type="password" autocomplete="off" placeholder="设置新口令（留空不改）">'
      + '<div class="dv-btns"><button class="dv-btn wide" data-a="pwsave">保存口令</button></div>'
      + '<div class="dv-note">口令只存在本机；忘记口令时同时按标题连点 10 下仍可进入本页修改。</div>'
      + '<div class="dv-foot"></div>';
    openPanel(html);
    var box = mask.querySelector('.dv-box');
    box.addEventListener('click', function (e) {
      var t = e.target;
      if (t.classList && t.classList.contains('dv-x')) { closePanel(); return; }
      var av_t = t.getAttribute && t.getAttribute('data-avt');
      if (av_t) { var avv = avLoad(); avv[av_t] = avv[av_t] ? 0 : 1; avSave(avv); homePanel(); return; }
      var bg = t.getAttribute && t.getAttribute('data-boost');
      if (bg) { gameBoost(bg); return; }
      var cg = t.getAttribute && t.getAttribute('data-clrg');
      if (cg) { gameClear(cg); homePanel(); return; }
      var ga = t.closest ? t.closest('[data-g]') : null;
      if (ga) {
        var p = ga.getAttribute('data-g'), dd2 = load();
        if (!dd2.on) dd2.on = 1;
        if (dd2.games.indexOf(p) >= 0) dd2.games.splice(dd2.games.indexOf(p), 1); else dd2.games.push(p);
        save(dd2); homePanel(); return;
      }
      var a = t.getAttribute && t.getAttribute('data-a');
      if (!a) return;
      var dd = load();
      if (a === 'allon') { dd.on = 1; dd.games = REG.map(function (g) { return g.p; }); save(dd); homePanel(); return; }
      if (a === 'alloff') { dd.games = []; dd.on = 0; save(dd); homePanel(); return; }
      if (a === 'open') { dd.on = dd.on ? 0 : 1; save(dd); homePanel(); return; }
      if (a === 'quit') { dd.on = 0; dd.games = []; save(dd); toast('已退出开发者模式'); closePanel(); return; }
      if (a === 'coin') { addCoins(9999); return; }
      if (a === 'coin10') { addCoins(99999); return; }
      if (a === 'coin0') { localStorage.setItem('wing.coins.v1', '0'); toast('金币已清零'); homePanel(); return; }
      if (a === 'boostAll') { inflateAllGames(); homePanel(); return; }
      if (a === 'avdef') { avSave(Object.assign({}, AVDEF)); toast('航空参数已复原'); homePanel(); return; }
      if (a === 'avgo') { closePanel(); var u2 = (location.pathname.indexOf('/site/') >= 0 ? 'aviation.html' : 'aviation.html'); if (window.__nav) window.__nav(u2); else location.href = u2; return; }
      if (a === 'backup') { backupAll(); homePanel(); return; }
      if (a === 'restore') { restoreAll(); return; }
      if (a === 'export') { var ta = box.querySelector('#dvIO'); if (ta) ta.value = exportAll(); toast('已导出，可全选复制'); return; }
      if (a === 'import') { var ta2 = box.querySelector('#dvIO'); if (ta2) importAll(ta2.value); return; }
      if (a === 'pwsave') {
        var pi = box.querySelector('#dvPwNew'), v = pi ? String(pi.value || '').trim() : '';
        if (v.length < 4) { toast('口令至少 4 位'); return; }
        try { localStorage.setItem('wing.dev.pw.v1', v); } catch (e) {}
        toast('口令已更新'); if (pi) pi.value = ''; return;
      }
    });
    box.addEventListener('input', function (e) {
      var k = e.target.getAttribute && e.target.getAttribute('data-av');
      if (!k) return;
      var v = parseFloat(String(e.target.value).replace(/,/g, '').trim());
      if (!isFinite(v)) return;
      var avv2 = avLoad(); avv2[k] = v; avSave(avv2);
    });
  }

  /* ---------- 隐藏入口：标题连点 10 下 → 口令 ---------- */
  var tapN = 0, tapT = 0;
  function bindSecret() {
    var h = document.querySelector('.head h1');
    if (!h || h.dataset.dvBound) return;
    h.dataset.dvBound = '1';
    h.style.cursor = 'default';
    h.addEventListener('click', function () {
      var now = Date.now();
      if (now - tapT > 2200) tapN = 0;
      tapT = now; tapN++;
      if (tapN >= 3) h.style.opacity = '0.92';
      if (tapN >= 10) { tapN = 0; h.style.opacity = '1'; askPass(); }
    });
  }
  function askPass() {
    openPanel('<div class="dv-h"><b>开 发 者 通 道</b><button class="dv-x" type="button">×</button></div>'
      + '<div class="dv-note">这里需要口令。输对了才会打开开发者面板。</div>'
      + '<div class="dv-key"><input id="dvPw" type="password" autocomplete="off" placeholder="口令" '
      + 'style="width:100%;background:rgba(0,0,0,.36);border:1px solid rgba(201,169,106,.3);border-radius:8px;'
      + 'color:#E7DECB;padding:10px;font:400 12px/1.5 inherit;outline:none;letter-spacing:.14em"></div>'
      + '<div class="dv-btns"><button class="dv-btn wide" data-a="ok" type="button">进 入</button></div>');
    var inp = mask.querySelector('#dvPw');
    try { inp.focus(); } catch (e) {}
    function submit() {
      if ((inp.value || '').trim() === pw()) { closePanel(); setTimeout(homePanel, 60); }
      else { toast('口令不对'); inp.value = ''; }
    }
    mask.querySelector('[data-a="ok"]').onclick = submit;
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
  }

  /* ---------- 渲染入口 ---------- */
  var PW = 'zhuoxuan540888', taps = 0, tapTimer = null;
  function pwPanel() {
    var html = '<div class="dv-h"><b>开 发 者 验 证</b><button class="dv-x" type="button">×</button></div>'
      + '<div class="dv-note">这里需要口令。输入正确才会打开开发者设置。</div>'
      + '<div class="dv-key" style="margin-top:10px"><input id="dvPw" type="password" autocomplete="off" placeholder="口令" '
      + 'style="width:100%;background:rgba(0,0,0,.36);border:1px solid rgba(201,169,106,.3);border-radius:8px;color:#EADFC5;'
      + 'padding:10px;font:400 13px/1.4 inherit;outline:none;letter-spacing:.1em">'
      + '<div class="kb" style="margin-top:8px"><button id="dvGo" type="button">进 入</button></div></div>';
    openPanel(html);
    var box = mask.querySelector('.dv-box');
    var inp = box.querySelector('#dvPw'), go = box.querySelector('#dvGo');
    function tryGo() {
      if ((inp.value || '').trim() === pw()) { homePanel(); toast('口令正确 · 开发者中心'); }
      else { toast('口令不对'); inp.value = ''; inp.focus(); }
    }
    go.onclick = tryGo;
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') tryGo(); });
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 120);
  }
  function bindTaps() {
    var h = document.querySelector('.head h1') || document.querySelector('h1');
    if (!h || h.dataset.dvTap) return;
    h.dataset.dvTap = '1'; h.style.cursor = 'default';
    h.addEventListener('click', function () {
      taps++;
      clearTimeout(tapTimer); tapTimer = setTimeout(function () { taps = 0; }, 1600);
      if (taps === 5) toast('再点几下？');
      if (taps >= 7 && taps < 10) toast('还差 ' + (10 - taps) + ' 下');
      if (taps >= 10) {
        taps = 0; clearTimeout(tapTimer);
        pwPanel();
      }
    });
  }
  function render() {
    var p = pageKey();
    if (p === 'index') { bindTaps(); return; }
    var g = regOf(p); if (!g) return;
    var chip = document.getElementById('dvChip');
    if (!isOn(p)) { if (chip) chip.remove(); return; }
    if (!chip) {
      chip = document.createElement('div'); chip.id = 'dvChip'; chip.className = 'dv-chip on';
      chip.onclick = function () { inGamePanel(); };
      document.body.appendChild(chip);
    }
    chip.textContent = 'DEV';
    chip.className = 'dv-chip on';
  }

  window.__wingDev = {
    open: function () { askPass(); },
    hub: function () { homePanel(); },
    panel: function () { inGamePanel(); },
    exportAll: exportAll, importAll: importAll
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
  // 从首页带 #dev 进来时直接开面板
  if (location.hash === '#dev') setTimeout(function () { if (pageKey() === 'index') askPass(); }, 60);
})();
