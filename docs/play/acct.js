/* 游戏小站 · 账户与跨设备存档
   昵称 + 密码 → 存档加密后存在仓库 accounts/ 目录
   另一台设备输入同一昵称 + 密码即可取回 */
(function(){
'use strict';

var DEF = { owner:'4756v6wvkm-bit', repo:'cangku', branch:'main' };
var SKIP_KEY = 'wing.acct.skip';
var ACCT_KEY = 'wing.acct.v1';
var BLACK = /^(wing\.acct\.|wing\.userapps\.|wing\.gh\.token|wing\.splash\.)/;
var AUTO_LOGIN_KEY = 'wing.acct.autologin';   /* 0 = 下次启动不自动登录 */
var AUTO_SYNC_KEY  = 'wing.acct.autosync';    /* 0 = 关自动同步 */
var LAST_KEY = 'wing.acct.last.v1';           /* 这台设备记住的账号（退出登录也保留） */
function flag(k, def){
  try { var v = localStorage.getItem(k); return v === null ? def : v !== '0'; } catch(e){ return def; }
}

/* ---------- 编码 / 哈希 ---------- */
function utf8(s){ return unescape(encodeURIComponent(String(s))); }
function b64enc(bin){ return btoa(bin); }
function b64dec(s){ return atob(s); }
function bin2hex(s){ var o='',i; for(i=0;i<s.length;i++){ var c=s.charCodeAt(i); o+=('0'+c.toString(16)).slice(-2); } return o; }

/* 轻量确定性哈希：纯 JS，任何浏览器/WebView 结果一致 */
/* 标准 SHA-256，返回 64 位十六进制；纯 JS，任何 WebView 结果一致 */
var _K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
 0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
 0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
 0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
 0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
 0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
 0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
 0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
function whash(str){
  var b = utf8(String(str)), n = b.length, len = ((n + 9 + 63) >> 6) << 6, i, j;
  var buf = [];
  for (i = 0; i < len; i++) buf.push(0);
  for (i = 0; i < n; i++) buf[i] = b.charCodeAt(i);
  buf[n] = 0x80; buf[len - 1] = (n * 8) & 0xff; buf[len - 2] = ((n * 8) / 256) & 0xff;
  var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  var W = [], k, t, a, bb, c, d, e, f, g, h, s0, s1, ch, mj, t1, t2, rotr = function(x, y){ return (x >>> y) | (x << (32 - y)); };
  for (k = 0; k < len; k += 64){
    for (i = 0; i < 16; i++) W[i] = ((buf[k + i * 4] << 24) | (buf[k + i * 4 + 1] << 16) | (buf[k + i * 4 + 2] << 8) | buf[k + i * 4 + 3]) >>> 0;
    for (i = 16; i < 64; i++){
      s0 = rotr(W[i-15],7) ^ rotr(W[i-15],18) ^ (W[i-15] >>> 3);
      s1 = rotr(W[i-2],17) ^ rotr(W[i-2],19) ^ (W[i-2] >>> 10);
      W[i] = (W[i-16] + s0 + W[i-7] + s1) >>> 0;
    }
    a=H[0]; bb=H[1]; c=H[2]; d=H[3]; e=H[4]; f=H[5]; g=H[6]; h=H[7];
    for (i = 0; i < 64; i++){
      s0 = rotr(a,2) ^ rotr(a,13) ^ rotr(a,22);
      s1 = rotr(e,6) ^ rotr(e,11) ^ rotr(e,25);
      ch = (e & f) ^ ((~e) & g);
      mj = (a & bb) ^ (a & c) ^ (bb & c);
      t1 = (h + s1 + ch + _K[i] + W[i]) >>> 0;
      t2 = (s0 + mj) >>> 0;
      h=g; g=f; f=e; e=(d + t1) >>> 0; d=c; c=bb; bb=a; a=(t1 + t2) >>> 0;
    }
    H[0]=(H[0]+a)>>>0; H[1]=(H[1]+bb)>>>0; H[2]=(H[2]+c)>>>0; H[3]=(H[3]+d)>>>0;
    H[4]=(H[4]+e)>>>0; H[5]=(H[5]+f)>>>0; H[6]=(H[6]+g)>>>0; H[7]=(H[7]+h)>>>0;
  }
  var hex = '';
  for (i = 0; i < 8; i++) hex += ('00000000' + H[i].toString(16)).slice(-8);
  return hex;
}
var sha256 = whash;

function pwHash(pw, salt){
  var v = pw + '|' + salt + '|wingc';
  for(var i=0;i<240;i++) v = sha256(v);
  return v;
}
function streamKey(pw, salt){ return sha256(pwHash(pw, salt) + '|key'); }

/* 密钥流派：sha256(key#块号) 的 32 字节依次异或 */
function xorBytes(data, key){
  var out = '', i, blk = -1, ks = '', off, c;
  for (i = 0; i < data.length; i++){
    if (Math.floor(i / 32) !== blk){ blk = Math.floor(i / 32); ks = whash(key + '#' + blk); }
    off = (i % 32) * 2;
    c = parseInt(ks.substr(off, 2), 16);
    out += String.fromCharCode(data.charCodeAt(i) ^ c);
  }
  return out;
}
function encrypt(obj, key){ return bin2hex(xorBytes(utf8(JSON.stringify(obj)), key)); }

/* ---------- 远程读写 ---------- */
function conf(){
  var g = window.__wingGh;
  if (g && g.owner && g.repo) return { owner:g.owner, repo:g.repo, branch:g.branch||'main' };
  return DEF;
}
function token(){
  var t='';
  try { t = localStorage.getItem('wing.gh.token') || ''; } catch(e){}
  return t || window.__wingGhToken || '';
}
function apiUrl(path, c){ return 'https://api.github.com/repos/' + c.owner + '/' + c.repo + '/contents/' + path; }
function cdnUrl(path, c){ return 'https://cdn.jsdelivr.net/gh/' + c.owner + '/' + c.repo + '@' + (c.branch||'main') + '/' + path; }
function rawUrl(path, c){ return 'https://raw.githubusercontent.com/' + c.owner + '/' + c.repo + '/' + (c.branch||'main') + '/' + path; }

function getMeta(path){
  var c = conf();
  return fetch(apiUrl(path, c) + '?ref=' + c.branch + '&_=' + Date.now(), {
    headers: { 'Accept':'application/vnd.github+json', 'Authorization':'Bearer ' + token() },
    cache: 'no-store'
  }).then(function(r){ return r.ok ? r.json() : null; });
}
function getBody(path){
  var c = conf();
  return getMeta(path).then(function(j){
    if (j && j.content) return decodeURIComponent(escape(b64dec(j.content.replace(/\n/g,''))));
    return fetch(rawUrl(path, c) + '?_=' + Date.now(), { cache:'no-store' })
      .then(function(r){ return r.ok ? r.text() : null; })
      .catch(function(){ return fetch(cdnUrl(path, c) + '?_=' + Date.now(), { cache:'no-store' })
        .then(function(r){ return r.ok ? r.text() : null; }).catch(function(){ return null; }); });
  });
}
function putBody(path, text, msg){
  var c = conf(), t = token();
  if (!t) return Promise.reject(new Error('令牌缺失，无法写入仓库'));
  return getMeta(path).then(function(j){
    var body = { message: msg, content: b64enc(utf8(text)), branch: c.branch };
    if (j && j.sha) body.sha = j.sha;
    return fetch(apiUrl(path, c), {
      method: 'PUT',
      headers: { 'Accept':'application/vnd.github+json', 'Authorization':'Bearer ' + t, 'Content-Type':'application/json' },
      body: JSON.stringify(body)
    });
  }).then(function(r){
    if (!r.ok) return r.json().then(function(e){ throw new Error((e && e.message) || ('HTTP ' + r.status)); },
      function(){ throw new Error('HTTP ' + r.status); });
    return true;
  });
}

/* ---------- 存档快照 ---------- */
function snapshot(){
  var o = {}, i, k;
  try {
    for (i=0;i<localStorage.length;i++){
      k = localStorage.key(i);
      if (!k || BLACK.test(k)) continue;
      o[k] = localStorage.getItem(k);
    }
  } catch(e){}
  return o;
}
function applySaves(data){
  var n = 0, k;
  for (k in data){ if (!Object.prototype.hasOwnProperty.call(data,k)) continue;
    if (BLACK.test(k)) continue;
    try { localStorage.setItem(k, data[k]); n++; } catch(e){}
  }
  return n;
}

/* ---------- 账户状态 ---------- */
function me(){
  try { var j = JSON.parse(localStorage.getItem(ACCT_KEY) || 'null'); return j && j.nick ? j : null; } catch(e){ return null; }
}
function saveMe(o){
  try {
    if (o && o.pwPlain){ if (!o.pwh) o.pwh = pwHash(o.pwPlain, o.salt); delete o.pwPlain; }
    localStorage.setItem(ACCT_KEY, JSON.stringify(o));
    if (o && o.nick) localStorage.setItem(LAST_KEY, JSON.stringify(o));
  } catch(e){}
}
function lastMe(){
  try { var j = JSON.parse(localStorage.getItem(LAST_KEY) || 'null'); return j && j.nick ? j : null; } catch(e){ return null; }
}
/* 关软件再开：没有当前会话时，用本机记住的账号静默恢复会话 */
function restoreSession(){
  if (me()) return me();
  var l = lastMe();
  if (!l || !autoLoginOn()) return null;
  try { localStorage.setItem(ACCT_KEY, JSON.stringify(l)); } catch(e){}
  return l;
}
function acctId(nick){ return sha256('wing:' + nick.toLowerCase()) .slice(0,16); }
function acctPath(nick){ return 'accounts/' + acctId(nick) + '.json'; }

var dirty = false, busy = false, lastAt = 0, pending = null;
function markDirty(){ dirty = true; }
(function wrapSet(){
  var orig = null;
  try { orig = localStorage.setItem; } catch(e){}
  if (!orig) return;
  try {
    localStorage.setItem = function(k, v){
      try { if (!BLACK.test(String(k))) { dirty = true; scheduleSync(); } } catch(e){}
      return orig.call(localStorage, k, v);
    };
  } catch(e){}
})();

function toast(t){
  var el = document.createElement('div'); el.className = 'ac-toast'; el.textContent = t;
  document.body.appendChild(el);
  setTimeout(function(){ el.classList.add('on'); }, 16);
  setTimeout(function(){ el.classList.remove('on'); setTimeout(function(){ el.remove(); }, 320); }, 2200);
}

function push(silent){
  var a = me();
  if (!a) return Promise.resolve(false);
  if (busy) return Promise.resolve(false);
  busy = true;
  var payload = {
    nick: a.nick, salt: a.salt,
    pw: a.pwh || pwHash(a.pwPlain ? a.pwPlain : '', a.salt),
    at: Date.now(), ver: '1.0.63', dev: devName(), enc: encrypt(snapshot(), a.key)
  };
  return putBody(acctPath(a.nick), JSON.stringify(payload), '存档同步：' + a.nick)
    .then(function(){
      dirty = false; lastAt = Date.now();
      var m = me(); if (m){ m.at = lastAt; saveMe(m); }
      if (!silent) toast('已同步到云端 · ' + a.nick);
      return true;
    }, function(err){
      lastErr = '同步失败：' + (err && err.message || '网络');
      autoState = lastErr;
      if (!silent) toast(lastErr);
      else if (!failNotified){ failNotified = true; toast('自动同步没成功（网络或浏览器限制），可到「我的」手动同步'); }
      return false;
    })
    .then(function(v){ busy = false; return v; }, function(){ busy = false; return false; });
}

function pull(){
  var a = me();
  if (!a) return Promise.resolve(0);
  return getBody(acctPath(a.nick)).then(function(txt){
    if (!txt) throw new Error('云端还没有这个账户');
    var j = JSON.parse(txt);
    if (String(j.pw) !== (a.pwh || pwHash(a.pwPlain ? a.pwPlain : '', j.salt))) throw new Error('密码不匹配');
    var key = a.key || streamKey(a.pwPlain ? a.pwPlain : '', j.salt);
    var data = JSON.parse(utf8Decrypt(j.enc, key));
    var n = applySaves(data);
    var m = me(); if (m){ m.at = j.at || Date.now(); m.key = key; saveMe(m); }
    return n;
  });
}

function utf8Decrypt(hex, key){
  var bin = '', i, ks = '', blk = -1, off, c;
  for (i = 0; i < hex.length; i += 2){
    var bidx = i / 2;
    if (Math.floor(bidx / 32) !== blk){ blk = Math.floor(bidx / 32); ks = whash(key + '#' + blk); }
    off = (bidx % 32) * 2;
    c = parseInt(ks.substr(off, 2), 16);
    bin += String.fromCharCode(parseInt(hex.substr(i, 2), 16) ^ c);
  }
  return decodeURIComponent(escape(bin));
}

/* 注册 / 登录 */
function create(nick, pw){
  nick = String(nick||'').trim();
  if (nick.length < 2) return Promise.reject(new Error('昵称至少 2 个字'));
  if (nick.length > 16) return Promise.reject(new Error('昵称最多 16 个字'));
  if (String(pw||'').length < 4) return Promise.reject(new Error('密码至少 4 位'));
  var salt = bin2hex(sha256('salt' + Date.now() + Math.random())).slice(0,32);
  var key = streamKey(pw, salt);
  var acc = { nick: nick, salt: salt, key: key, pwh: pwHash(pw, salt), id: acctId(nick), at: Date.now() };
  var path = acctPath(nick);
  return getMeta(path).then(function(j){
    if (j && j.content) throw new Error('这个昵称已经有人用了，换一个或去「已有账户」登录');
    saveMe(acc);
    try { localStorage.removeItem(SKIP_KEY); localStorage.setItem(AUTO_LOGIN_KEY,'1'); localStorage.setItem(AUTO_SYNC_KEY,'1'); } catch(e){}
    return push(true);
  }).then(function(ok){
    if (!ok) throw new Error('存档上传失败，检查网络后到设置里重试同步');
    return true;
  });
}
function login(nick, pw){
  nick = String(nick||'').trim();
  if (!nick || String(pw||'').length < 4) return Promise.reject(new Error('昵称或密码不对'));
  var path = acctPath(nick);
  return getBody(path).then(function(txt){
    if (!txt) throw new Error('没找到这个账户，检查昵称（或先创建）');
    var j = JSON.parse(txt);
    if (String(j.pw) !== pwHash(pw, j.salt)) throw new Error('密码不对');
    var key = streamKey(pw, j.salt);
    var data = JSON.parse(utf8Decrypt(j.enc, key));
    saveMe({ nick: j.nick || nick, salt: j.salt, key: key, pwh: pwHash(pw, j.salt), id: acctId(nick), at: j.at || Date.now() });
    applySaves(data);
    try { localStorage.removeItem(SKIP_KEY); localStorage.setItem(AUTO_LOGIN_KEY,'1'); localStorage.setItem(AUTO_SYNC_KEY,'1'); } catch(e){}
    return true;
  });
}
function logout(){
  try { localStorage.removeItem(ACCT_KEY); localStorage.setItem(AUTO_LOGIN_KEY,'1'); } catch(e){}
  toast('已退出账户 · 这台设备记住了，下次启动会自动登录');
}
/* 彻底忘记这台设备：清掉记住的账号，下次启动不再自动登录 */
function forgetDevice(){
  try { localStorage.removeItem(ACCT_KEY); localStorage.removeItem(LAST_KEY); localStorage.setItem(AUTO_LOGIN_KEY,'0'); } catch(e){}
  toast('已忘记这台设备，下次启动需要重新登录');
}
function devName(){
  try { var n = localStorage.getItem('wing.device'); if (n) return n; } catch(e){}
  var p = navigator.userAgent || '';
  if (/Windows/i.test(p)) return 'Windows';
  if (/Android/i.test(p)) return '安卓';
  return '本机';
}

/* ---------- 自动同步 ---------- */
/* 规则：本机改动后 6 秒静默推送；空闲每 2 分钟比对远端时间；关屏/切后台立刻推一次 */
var autoTimer = null, syncTimer = null, lastPull = 0, lastErr = '', autoState = '', failNotified = false;
function syncOn(){ return flag(AUTO_SYNC_KEY, true) }
function autoLoginOn(){ return flag(AUTO_LOGIN_KEY, true) }
function say(t){ try { toast(t) } catch(e){} }
function checkRemote(){
  var m = me(); if (!m || !m.at || busy) return Promise.resolve(0);
  lastPull = Date.now();
  return getBody(acctPath(m.nick)).then(function(txt){
    if (!txt) return 0;
    var j = JSON.parse(txt);
    if ((j.at || 0) > (m.at || 0) + 4000 && !dirty){
      return pull().then(function(n){ say('已从云端同步 ' + n + ' 项'); autoState = '云端已更新'; return n; });
    }
    autoState = '已是最新'; return 0;
  }).catch(function(){ autoState = '离线'; return 0; });
}
function scheduleSync(){
  if (syncTimer || !syncOn() || !me()) return;
  syncTimer = setTimeout(function(){
    syncTimer = null;
    if (syncOn() && me() && dirty && !busy){
      push(true).then(function(ok){ autoState = ok ? '刚同步' : (lastErr || '同步失败'); });
    }
  }, 6000);
}
function startAuto(){
  if (!me()) return;
  if (autoTimer) return;
  autoTimer = setInterval(function(){
    if (!syncOn()) return;
    if (dirty && !busy) push(true).then(function(ok){ autoState = ok ? '刚同步' : (lastErr || '同步失败'); });
    else if (Date.now() - lastPull > 120000) checkRemote();
  }, 20000);
  window.addEventListener('pagehide', function(){ if (dirty && syncOn()) { try { push(true); } catch(e){} } });
  document.addEventListener('visibilitychange', function(){
    if (document.hidden && dirty && syncOn()) push(true);
    else if (!document.hidden && syncOn() && Date.now() - lastPull > 60000) checkRemote();
  });
  checkRemote();
}
function setAutoLogin(on){
  try { localStorage.setItem(AUTO_LOGIN_KEY, on ? '1' : '0') } catch(e){}
  say(on ? '下次启动会自动登录这个账号' : '下次启动不再自动登录');
}
function setAutoSync(on){
  try { localStorage.setItem(AUTO_SYNC_KEY, on ? '1' : '0') } catch(e){}
  if (on){ startAuto(); scheduleSync(); say('自动同步已开启'); } else say('自动同步已关闭');
}

/* ---------- 界面 ---------- */
var CSS = '<style>'
 + '.ac-mask{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;'
 + 'background:radial-gradient(120% 70% at 50% 0%,rgba(30,26,18,.92) 0%,rgba(8,9,7,.96) 60%,rgba(4,5,4,.98) 100%);opacity:0;transition:opacity .25s}'
 + '.ac-mask.on{opacity:1}'
 + '.ac-card{width:100%;max-width:360px;background:linear-gradient(180deg,#1A1710,#0E0D09);border:1px solid rgba(201,169,106,.42);'
 + 'border-radius:16px;padding:20px 18px 16px;box-shadow:0 20px 60px rgba(0,0,0,.7),0 0 0 1px rgba(201,169,106,.08) inset;color:#E3D8BF}'
 + '.ac-t{font:400 17px/1.2 "Songti SC",serif;letter-spacing:.22em;text-align:center;color:#EADFC8}'
 + '.ac-s{margin-top:8px;text-align:center;font-size:11px;color:#8E8467;letter-spacing:.03em;line-height:1.7}'
 + '.ac-tabs{display:flex;gap:6px;margin:14px 0 12px;background:rgba(255,255,255,.03);border:1px solid rgba(201,169,106,.18);border-radius:10px;padding:3px}'
 + '.ac-tab{flex:1;padding:8px 0;text-align:center;font-size:12px;color:#9C9179;border-radius:8px;cursor:pointer;letter-spacing:.08em}'
 + '.ac-tab.on{background:rgba(201,169,106,.16);color:#F0E5CC;box-shadow:0 0 0 1px rgba(201,169,106,.5) inset}'
 + '.ac-in{width:100%;box-sizing:border-box;margin-top:8px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.04);'
 + 'border:1px solid rgba(201,169,106,.26);color:#EDE3CC;font-size:13px;outline:none}'
 + '.ac-in:focus{border-color:rgba(201,169,106,.66)}'
 + '.ac-b{width:100%;margin-top:12px;padding:12px 0;border-radius:10px;border:1px solid rgba(201,169,106,.6);'
 + 'background:rgba(201,169,106,.16);color:#F5EAD2;font-size:13.5px;letter-spacing:.14em;cursor:pointer}'
 + '.ac-b:disabled{opacity:.5}'
 + '.ac-b2{width:100%;margin-top:8px;padding:9px 0;border-radius:10px;border:1px solid rgba(201,169,106,.22);'
 + 'background:none;color:#9E947C;font-size:11.5px;cursor:pointer}'
 + '.ac-e{margin-top:10px;min-height:14px;text-align:center;font-size:11.5px;color:#D8907A}'
 + '.ac-toast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,12px);z-index:2147483100;'
 + 'background:rgba(20,18,14,.94);border:1px solid rgba(201,169,106,.5);color:#EADFC8;padding:9px 14px;border-radius:10px;'
 + 'font-size:12px;letter-spacing:.06em;opacity:0;transition:all .25s}'
 + '.ac-toast.on{opacity:1;transform:translate(-50%,0)}'
 + '</style>';

var mode = 'create';
function paintTabs(root){
  root.querySelectorAll('.ac-tab').forEach(function(b){
    b.classList.toggle('on', b.getAttribute('data-t') === mode);
  });
  var t = root.querySelector('.ac-t');
  if (t) t.textContent = mode === 'create' ? '建 立 账 户' : '登 录 账 户';
  var b = root.querySelector('.ac-b');
  if (b) b.textContent = mode === 'create' ? '创建并开始' : '登录并同步';
  var c = root.querySelector('#acPw2');
  if (c) c.style.display = mode === 'create' ? 'block' : 'none';
  var s = root.querySelector('.ac-s');
  if (s) s.innerHTML = mode === 'create'
    ? '存档加密后存在仓库里，换设备用同一昵称和密码就能接着玩'
    : '输入之前用过的昵称和密码，把云端存档取回这台设备';
}

function openUI(force){
  if (document.querySelector('.ac-mask') && document.querySelector('.ac-mask').classList.contains('on')) return;
  if (!document.getElementById('acStyle')){ var st = document.createElement('div'); st.innerHTML = CSS; document.head.appendChild(st.firstChild); }
  var mask = document.createElement('div'); mask.className = 'ac-mask';
  var a = me();
  mode = a ? 'login' : 'create';
  mask.innerHTML = '<div class="ac-card">'
    + '<div class="ac-t">建 立 账 户</div>'
    + '<div class="ac-s">存档加密后存在仓库里，换设备用同一昵称和密码就能接着玩</div>'
    + '<div class="ac-tabs"><div class="ac-tab on" data-t="create">创建账户</div><div class="ac-tab" data-t="login">已有账户</div></div>'
    + '<input class="ac-in" id="acNick" maxlength="16" placeholder="昵称（2-16 字）" autocomplete="off"' + (a ? ' value="' + a.nick + '"' : '') + '>'
    + '<input class="ac-in" id="acPw" type="password" placeholder="密码（至少 4 位）" autocomplete="off">'
    + '<input class="ac-in" id="acPw2" type="password" placeholder="再输一次密码确认" autocomplete="off">'
    + '<button class="ac-b">创建并开始</button>'
    + '<div class="ac-e"></div>'
    + '<button class="ac-b2">跳过，先用这台设备玩</button>'
    + '</div>';
  document.body.appendChild(mask);
  setTimeout(function(){ mask.classList.add('on'); }, 20);
  var err = function(t){ mask.querySelector('.ac-e').textContent = t || ''; };
  paintTabs(mask);
  mask.querySelectorAll('.ac-tab').forEach(function(b){
    b.onclick = function(){ mode = b.getAttribute('data-t'); paintTabs(mask); err(''); };
  });
  var btn = mask.querySelector('.ac-b');
  btn.onclick = function(){
    var nick = mask.querySelector('#acNick').value, pw = mask.querySelector('#acPw').value;
    if (mode === 'create' && pw !== mask.querySelector('#acPw2').value) { err('两次密码不一致'); return; }
    btn.disabled = true; btn.textContent = mode === 'create' ? '创建中…' : '登录中…';
    var p = mode === 'create' ? create(nick, pw) : login(nick, pw);
    p.then(function(){
      err('');
      if (mode === 'create') {
        toast('账户已创建 · ' + nick + '（云端存档）');
        try { if (window.WingLog) window.WingLog.add('你创建了一个账号 · ' + nick, 'acct:' + nick); } catch (e) {}
      }
      else toast('已登录 · 存档已取回');
      setTimeout(function(){ location.reload(); }, 1100);
    }, function(e){
      btn.disabled = false; paintTabs(mask);
      err((e && e.message) || '出错了，稍后再试');
    });
  };
  mask.querySelector('.ac-b2').onclick = function(){
    try { localStorage.setItem(SKIP_KEY, '1'); } catch(e){}
    mask.classList.remove('on'); setTimeout(function(){ mask.remove(); }, 300);
  };
}

/* 设置面板用的小入口 */
function openPanel(){
  var a = me();
  if (!a){ openUI(); return; }
  var mask = document.createElement('div'); mask.className = 'ac-mask on';
  if (!document.getElementById('acStyle')){ var st = document.createElement('div'); st.innerHTML = CSS; document.head.appendChild(st.firstChild); }
  mask.innerHTML = '<div class="ac-card">'
    + '<div class="ac-t">' + a.nick + '</div>'
    + '<div class="ac-s">账户存档同步到仓库 · 最后同步 '
    + (a.at ? new Date(a.at).toLocaleString('zh-CN', { hour12:false }) : '未知') + '</div>'
    + '<button class="ac-b" id="acSync">立即同步</button>'
    + '<div class="ac-e" id="acMsg"></div>'
    + '<button class="ac-b2" id="acAutoLogin">开机自动登录 · ' + (autoLoginOn() ? '开' : '关') + '</button>'
    + '<button class="ac-b2" id="acAutoSync">自动同步 · ' + (syncOn() ? '开' : '关') + '</button>'
    + '<button class="ac-b2" id="acPull">从云端拉取（覆盖本机）</button>'
    + '<button class="ac-b2" id="acOut">退出账户（这台设备仍记住）</button>'
    + '<button class="ac-b2" id="acForget">忘记这台设备</button>'
    + '<button class="ac-b2" id="acClose">关闭</button>'
    + '</div>';
  document.body.appendChild(mask);
  var msg = function(t){ mask.querySelector('#acMsg').textContent = t || ''; };
  mask.querySelector('#acClose').onclick = function(){ mask.remove(); };
  mask.querySelector('#acSync').onclick = function(){ msg('同步中…'); push(false).then(function(ok){ msg(ok ? '已同步' : '同步失败'); }); };
  mask.querySelector('#acPull').onclick = function(){ msg('拉取中…'); pull().then(function(n){ msg('取回 ' + n + ' 项，刷新后生效'); setTimeout(function(){ location.reload(); }, 1200); }, function(e){ msg((e && e.message) || '拉取失败'); }); };
  mask.querySelector('#acAutoLogin').onclick = function(){
    var on = !autoLoginOn(); setAutoLogin(on); this.textContent = '开机自动登录 · ' + (on ? '开' : '关');
  };
  mask.querySelector('#acAutoSync').onclick = function(){
    var on = !syncOn(); setAutoSync(on); this.textContent = '自动同步 · ' + (on ? '开' : '关');
  };
  mask.querySelector('#acOut').onclick = function(){ logout(); mask.remove(); };
  mask.querySelector('#acForget').onclick = function(){ forgetDevice(); mask.remove(); };
}

/* 首次进入弹窗 + 自动同步 */
function boot(){
  var host = document.documentElement.getAttribute('data-acct');
  var skipped = false;
  var a = restoreSession();
  if (a) window.__wingAutoLogin = a.nick;
  try { skipped = localStorage.getItem(SKIP_KEY) === '1'; } catch(e){}
  if (host === '1' && !a && !skipped) setTimeout(function(){ openUI(); }, 900);
  if (a && autoLoginOn()) setTimeout(function(){
    say('已自动登录 · ' + a.nick);
    if (syncOn()) { if (token()) push(true); checkRemote(); }
  }, 700);
  startAuto();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

window.WingAcct = {
  me: me, open: openUI, panel: openPanel, push: push, pull: pull, create: create, login: login,
  logout: logout, forget: forgetDevice, restore: restoreSession,
  lastMe: lastMe, sync: function(){ return push(false); },
  setAutoLogin: setAutoLogin, setAutoSync: setAutoSync, checkRemote: checkRemote,
  state: function(){
    var a = me();
    var l = lastMe();
    return { nick: a && a.nick, remembered: !!(l && l.nick), lastNick: l && l.nick, at: lastAt, lastPull: lastPull,
             autoLogin: autoLoginOn(), autoSync: syncOn(), auto: autoState, err: lastErr };
  }
};
})();
