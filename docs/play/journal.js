/* 回忆录 · 全站足迹记录
   每个页面引入一次：谁来了、打开了什么、在哪留下了存档。
   数据只存本机 localStorage，不上传。
   注意：单文件版是同一个 window 换 document，所以这里不能写「已加载就退出」。 */
(function(){
'use strict';

var MEM='wing.mem.v1', PLAYED='wing.mem.played.v1', SAVED='wing.mem.saved.v1', SEEN='wing.mem.seen.v1';

/* 收录进回忆录与第七世界的应用（工具类不计） */
var APPS={
  life:      '人生模拟器',
  aviation:  '航空纪元',
  airport:   '机场经营',
  hike:      '徒步求生',
  crash:     '空难调查',
  virus:     '病毒模拟器',
  undercover:'谁是卧底',
  system:    '系统纪元',
  universe:  '宇宙纪元',
  runner:    '星空跑酷',
  starcard:  '星宿翻牌',
  colony:    '星际拓荒',
  detective: '侦探手记',
  survival:  '余烬十五日',
  maint:     '机库值班',
  tower:     '塔台指挥',
  weather:   '天气观测站',
  navplan:   '航图寻路'
};
var TOTAL=0; for(var _k in APPS) TOTAL++;

function ls(k,d){ try{ var v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(e){ return d; } }
function ss(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
function dayKey(t){
  var d=new Date(t||Date.now());
  return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
}

/* 写一条回忆；tag 用来按天去重，避免反复打开刷屏 */
function add(text, tag){
  if(!text) return false;
  if(tag){
    var seen=ls(SEEN,{});
    var key=dayKey()+':'+tag;
    if(seen[key]) return false;
    seen[key]=1;
    var ks=Object.keys(seen);
    if(ks.length>400){ var cut={}; ks.slice(-400).forEach(function(k){ cut[k]=1; }); seen=cut; }
    ss(SEEN,seen);
  }
  var mem=ls(MEM,[]);
  mem.push({t:Date.now(), e:String(text)});
  if(mem.length>800) mem=mem.slice(-800);
  ss(MEM,mem);
  try{ window.dispatchEvent(new CustomEvent('wing-mem')); }catch(e){}
  return true;
}

if(!window.WingLog){
  window.WingLog={
    APPS:APPS,
    TOTAL:TOTAL,
    all:function(){ return ls(MEM,[]); },
    setAll:function(arr){
      ss(MEM,(arr||[]).slice(-800));
      try{ window.dispatchEvent(new CustomEvent('wing-mem')); }catch(e){}
    },
    clear:function(){ ss(MEM,[]); ss(SEEN,{}); },
    add:add,
    playedMap:function(){ return ls(PLAYED,{}); },
    savedMap:function(){ return ls(SAVED,{}); },
    markPlayed:function(k){
      if(!APPS[k]) return;
      var p=ls(PLAYED,{});
      if(!p[k]){ p[k]=Date.now(); ss(PLAYED,p); }
    },
    hasPlayed:function(k){ return !!ls(PLAYED,{})[k]; },
    progress:function(){
      var p=ls(PLAYED,{}), n=0, miss=[];
      for(var k in APPS){ if(p[k]) n++; else miss.push(APPS[k]); }
      return {done:n, total:TOTAL, missing:miss};
    },
    complete:function(){
      var p=ls(PLAYED,{}), n=0;
      for(var k in APPS){ if(p[k]) n++; }
      return n>=TOTAL;
    },
    savedCount:function(){
      var s=ls(SAVED,{}), n=0;
      for(var k in APPS){ if(s[k]) n++; }
      return n;
    },
    fmtDate:function(t){
      var d=new Date(t||Date.now());
      return d.getFullYear()+'年'+(d.getMonth()+1)+'月'+d.getDate()+'日';
    }
  };
}
var L=window.WingLog;

/* 单文件版换文档时会沿用同一个 window：先清上一页的计时器，避免重复计数 */
try{ (window.__wingTimers||[]).forEach(function(t){ clearInterval(t); }); }catch(e){}
window.__wingTimers=[];

/* 早期版本把 setItem 当成属性写过，清掉这个脏键 */
try{ if(typeof localStorage.getItem('setItem') === 'string') localStorage.removeItem('setItem'); }catch(e){}

/* ---------- 当前页面属于哪个应用 ---------- */
function pageKey(){
  /* 单文件版是 iframe 套壳，路径不可靠，靠外壳注入的 __wingPage */
  try{ if(window.__wingPage) return String(window.__wingPage).toLowerCase(); }catch(e){}
  var m=/([a-z0-9_]+)\.html$/i.exec(location.pathname||'');
  var k=m?m[1].toLowerCase():'index';
  if(k==='home') k='index';
  return k;
}
var KEY=pageKey(), NAME=APPS[KEY]||'';

if(NAME){
  /* 打开就记一条（每天一次）；第一次进单独记 */
  function boot(){
    if(L.hasPlayed(KEY)) add('你打开了《'+NAME+'》', 'open:'+KEY);
    else add('你打开了《'+NAME+'》', 'first:'+KEY);
  }
  /* 文档刚开始写的时候存储还不一定可用，等它立住再记 */
  var booted=false;
  function bootOnce(){ if(booted) return; booted=true; setTimeout(boot, 60); }
  if(document.readyState==='complete') bootOnce();
  else window.addEventListener('load', bootOnce);
  window.__wingTimers.push(setTimeout(bootOnce, 900));

  /* 真正动过手才算玩过 */
  var armed=false;
  function touch(){
    if(armed) return;
    armed=true;
    var first=!L.hasPlayed(KEY);
    L.markPlayed(KEY);
    if(first) add('你在《'+NAME+'》里落了第一手', 'firstplay:'+KEY);
  }
  ['pointerdown','keydown','touchstart','wheel'].forEach(function(ev){
    document.addEventListener(ev, touch, {passive:true});
  });
  /* 什么都不点、停留 25 秒也认作看过了 */
  window.__wingTimers.push(setTimeout(function(){
    if(!L.hasPlayed(KEY) && document.visibilityState!=='hidden') touch();
  }, 25000));

  /* ---------- 存档足迹：只观察，不动 localStorage ---------- */
  var GLOBAL=/^wing\.(last|coins|palette|sound|music|vibe|recent|checkin|egg|mem\.|acct|set|theme|tts|splash|tasks|ach|rank|daily|update|upd|vermap|gh\.)/;
  function snapAll(){
    var o={};
    try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k && /^wing\./.test(k)) o[k]=localStorage.getItem(k); } }catch(e){}
    return o;
  }
  var snap=snapAll();
  function scan(){
    var now=snapAll(), hit=null;
    for(var k in now){
      if(GLOBAL.test(k)) continue;
      if(!(k in snap) || snap[k]!==now[k]){ hit=k; break; }
    }
    snap=now;
    if(!hit) return;
    var s=ls(SAVED,{});
    if(s[KEY]) return;
    s[KEY]=Date.now(); ss(SAVED,s);
    add('你在《'+NAME+'》留下了一份存档', 'save:'+KEY);
  }
  window.__wingTimers.push(setInterval(scan, 3500));
  document.addEventListener('visibilitychange', function(){ if(document.visibilityState==='hidden') scan(); });
  window.addEventListener('pagehide', scan);
}
})();
