/* 游戏小站 · 字体自动反色 ink.js
   按实际背景亮度校验对比度，低于阈值时把字色换成更清楚的黑/白。 */
(function () {
  if (window.__wingInk) return; window.__wingInk = 1;
  var K = 'wing.ink.v1';

  function on() {
    try { return localStorage.getItem(K) !== '0'; } catch (e) { return true; }
  }
  function lum(c) {
    var m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c || '');
    if (!m) return null;
    var a = m[4] === undefined ? 1 : Number(m[4]);
    if (a < 0.35) return null;
    var f = function (v) {
      v = Number(v) / 255;
      return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
    };
    return .2126 * f(m[1]) + .7152 * f(m[2]) + .0722 * f(m[3]);
  }
  function isLight() { var de = document.documentElement; return !!(de && de.classList && de.classList.contains('light')); }
  function themeBg() {
    var de = document.documentElement;
    return de && de.classList && de.classList.contains('light') ? 0.9 : 0.03;
  }
  function bgOf(el) {
    var node = el, guard = 0;
    while (node && node.nodeType === 1 && guard++ < 12) {
      var cs = getComputedStyle(node);
      var L = lum(cs.backgroundColor);
      if (L !== null && cs.backgroundColor !== 'transparent') return L;
      if (cs.backgroundImage && cs.backgroundImage !== 'none') {
        var g = gradLum(cs.backgroundImage);
        if (g !== null) return g;
        return themeBg();
      }
      node = node.parentElement;
    }
    return themeBg();
  }
  function gradLum(img) {
    var re = /rgba?\([\d.]+,\s*[\d.]+,\s*[\d.]+(?:,\s*[\d.]+)?\)/g, m, vals = [];
    while ((m = re.exec(img))) {
      var L = lum(m[0]);
      if (L !== null) vals.push(L);
    }
    if (!vals.length) return null;
    var sum = 0;
    for (var i = 0; i < vals.length; i++) sum += vals[i];
    return sum / vals.length;
  }
  function ratio(a, b) { var hi = Math.max(a, b), lo = Math.min(a, b); return (hi + .05) / (lo + .05); }

  var SEL = 'p,span,b,em,i,strong,small,label,li,td,th,h1,h2,h3,h4,button,a,div,input,textarea,select';
  var REG = [];
  function fix(root) {
    if (!on()) { restore(); return; }
    var list = (root || document).querySelectorAll ? (root || document).querySelectorAll(SEL) : [];
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
      var hasText = false;
      for (var k = 0; k < el.childNodes.length; k++) {
        var n = el.childNodes[k];
        if (n.nodeType === 3 && n.nodeValue.trim()) { hasText = true; break; }
      }
      if (!hasText) continue;
      var cs = getComputedStyle(el);
      var fgColor = el.__inkSet ? el.__inkComp : cs.color;
      var fg = lum(fgColor), bg = bgOf(el);
      if (fg === null) continue;
      var want = null;
      if (ratio(fg, bg) < 3.8) want = (bg > 0.45 ? '#14110C' : '#F2E8D2');
      if (want) {
        if (!el.__inkSet) { el.__inkSet = 1; el.__inkComp = cs.color; el.__inkInline = el.style.color; REG.push(el); }
        if (el.style.color !== want) el.style.color = want;
      } else if (el.__inkSet) {
        el.style.color = el.__inkInline || '';
        el.__inkSet = 0;
      }
    }
  }
  function restore() {
    for (var i = 0; i < REG.length; i++) {
      REG[i].style.color = REG[i].__inkInline || '';
      REG[i].__inkSet = 0;
    }
    REG.length = 0;
  }
  var timer = 0;
  function schedule() {
    if (timer) return;
    timer = setTimeout(function () {
      timer = 0;
      fix(document);
      if (document.body) document.body.classList.toggle('ink-off', !on());
    }, 140);
  }
  try {
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
  } catch (e) {}
  window.addEventListener('load', function () { schedule(); setTimeout(schedule, 700); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule); else schedule();
  window.__wingInkToggle = function (v) {
    try { localStorage.setItem(K, v ? '1' : '0'); } catch (e) {}
    if (v) { fix(document); } else { restore(); }
    if (document.body) document.body.classList.toggle('ink-off', !v);
  };
  if (document.body) document.body.classList.toggle('ink-off', !on());
})();
