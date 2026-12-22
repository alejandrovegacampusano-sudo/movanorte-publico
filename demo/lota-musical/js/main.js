(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var seg = function (p, a, b) { return clamp((p - a) / (b - a), 0, 1); };
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };

  /* ---------- datos (demo) ---------- */
  var EVENTS = [
    { id: 'iqq', city: 'Iquique', title: 'Próxima temática [PENDIENTE]', day: '—', date: 'Fecha [PENDIENTE]', venue: 'Lugar [PENDIENTE]', time: 'Hora [PENDIENTE]', price: null },
    { id: 'lsc', city: 'La Serena', title: 'Próxima temática [PENDIENTE]', day: '—', date: 'Fecha [PENDIENTE]', venue: 'Lugar [PENDIENTE]', time: 'Hora [PENDIENTE]', price: null }
  ];
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return n == null ? '[PENDIENTE]' : '$' + n.toLocaleString('es-CL'); };

  /* ---------- nav ---------- */
  var nav = $('nav'), burger = $('burger'), mmenu = $('mmenu');
  var onNav = function () { nav.classList.toggle("is-solid", (typeof cur !== "undefined" && cur > 0) || !mmenu.hidden); };
  var setMenu = function (open) {
    mmenu.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    onNav();
  };
  burger.addEventListener('click', function () { setMenu(mmenu.hidden); });
  mmenu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mmenu.hidden) { setMenu(false); burger.focus(); } });

  /* ---------- columnas de luz (canvas) ---------- */
  var cv = $('pillars'), ctx = cv.getContext('2d');
  var PILLARS = [
    { x: .22, w: .085, h: .46, c: [79, 210, 224] },
    { x: .38, w: .085, h: .62, c: [240, 96, 158] },
    { x: .52, w: .09,  h: .8,  c: [247, 148, 74] },
    { x: .66, w: .08,  h: .58, c: [246, 208, 106] },
    { x: .79, w: .075, h: .46, c: [154, 123, 242] }
  ];
  var dots = [], W = 0, H = 0, dpr = 1, grow = reduce ? 1 : 0, t0 = performance.now();
  function rnd(s) { var x = Math.sin(s) * 43758.5453; return x - Math.floor(x); }
  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    dots = [];
    var mob = W < 700, n = mob ? 420 : 950, k = 1;
    PILLARS.forEach(function (p, i) {
      for (var j = 0; j < n; j++) {
        var u = rnd(k++), v = rnd(k++);
        // más denso arriba y en el borde superior irregular
        var vy = Math.pow(v, .7);
        var top = .9 - .35 * Math.pow(Math.abs(u - .5) * 2, 2) + .05 * Math.sin(u * 13 + i);
        if (vy > top) continue;
        dots.push({ p: i, u: u - .5, v: vy, s: .8 + rnd(k++) * 1.6, ph: rnd(k++) * 6.28 });
      }
    });
  }
  function draw(now, sp) {
    var hz = H * .64, t = (now - t0) / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var spread = 1 + sp * .9, lift = sp * H * .12, fade = 1 - sp * .85;
    PILLARS.forEach(function (p) {
      var cx = W / 2 + (p.x - .5) * W * spread, pw = Math.max(p.w * W, 46), ph = p.h * hz * grow;
      var c = p.c.join(',');
      var g = ctx.createLinearGradient(0, hz - ph, 0, hz);
      g.addColorStop(0, 'rgba(' + c + ',0)');
      g.addColorStop(1, 'rgba(' + c + ',' + (.2 * fade) + ')');
      ctx.fillStyle = g;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(cx - pw / 2, hz - ph - lift, pw, ph + lift, [pw / 2, pw / 2, 0, 0]);
      else ctx.rect(cx - pw / 2, hz - ph - lift, pw, ph + lift);
      ctx.fill();
      var r = ctx.createLinearGradient(0, hz, 0, hz + ph * .7);
      r.addColorStop(0, 'rgba(' + c + ',' + (.22 * fade) + ')');
      r.addColorStop(1, 'rgba(' + c + ',0)');
      ctx.fillStyle = r;
      ctx.fillRect(cx - pw / 2, hz, pw, ph * .7);
    });
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i], p = PILLARS[d.p];
      var cx = W / 2 + (p.x - .5) * W * spread, pw = Math.max(p.w * W, 46), ph = p.h * hz * grow;
      var x = cx + d.u * pw, y = hz - d.v * ph - lift;
      var a = Math.min(1, (.45 + .55 * (.5 + .5 * Math.sin(t * 1.4 + d.ph))) * (.45 + .75 * d.v)) * fade;
      ctx.fillStyle = 'rgba(' + p.c.join(',') + ',' + a + ')';
      ctx.fillRect(x, y, d.s, d.s);
      // reflejo en el agua
      var ry = hz + d.v * ph * .7, wob = Math.sin(t * 2 + ry * .05) * 2.5;
      ctx.fillStyle = 'rgba(' + p.c.join(',') + ',' + a * .28 + ')';
      ctx.fillRect(x + wob, ry, d.s * 1.6, d.s * .6);
    }
    ctx.fillStyle = 'rgba(240,96,158,' + .22 * fade + ')';
    ctx.fillRect(0, hz, W, 1);
  }

  /* ---------- escena de inicio (dos estados: portada y foto) ---------- */
  var cards = [].slice.call(document.querySelectorAll('.fc')).map(function (el) {
    return { el: el, x: +el.dataset.x, y: +el.dataset.y, z: +el.dataset.z, r: +el.dataset.r };
  });
  var title = document.querySelector('.title'), intro = document.querySelector('.intro');
  var rimg = document.querySelector('.reveal-img'), rimgI = rimg.querySelector('img'), rcopy = document.querySelector('.reveal-copy');
  var heroP = 0, heroTween = null;
  function paintScene(p) {
    var mob = window.innerWidth < 700;
    var fly = seg(p, 0, .45);
    cards.forEach(function (c, i) {
      var intro0 = reduce ? 1 : ease(clamp(grow * 1.4 - i * .08, 0, 1));
      var z = c.z + fly * 1300 - (1 - intro0) * 400;
      var op = intro0 * (1 - seg(z, 150, 420));
      var sx = mob ? c.x * 1.15 : c.x;
      c.el.style.transform = 'translate(-50%,-50%) translate3d(' + sx + 'vw,' + c.y + 'vh,' + z + 'px) rotateY(' + (c.r * (1 - fly)) + 'deg)';
      c.el.style.opacity = op.toFixed(3);
      c.el.style.filter = z < -350 ? 'blur(' + Math.min(4, (-z - 350) / 110).toFixed(1) + 'px)' : 'none';
    });
    var tp = seg(p, 0, .3);
    title.style.transform = 'scale(' + (1 + tp * .35) + ')';
    title.style.opacity = (1 - tp).toFixed(3);
    intro.style.opacity = (1 - seg(p, 0, .12)).toFixed(3);
    intro.style.visibility = p > .13 ? 'hidden' : '';
    var rp = ease(seg(p, .28, .72));
    var iy = 30 * (1 - rp), ix = 47 * (1 - rp), rad = 999 * (1 - rp);
    rimg.style.clipPath = 'inset(' + iy + '% ' + ix + '% ' + iy + '% ' + ix + '% round ' + Math.max(rad, 0) + 'px)';
    rimg.style.opacity = seg(p, .26, .32).toFixed(3);
    rimg.style.visibility = p < .25 ? 'hidden' : '';
    rimgI.style.transform = 'scale(' + (1.25 - .25 * rp) + ')';
    var cp = seg(p, .7, .88);
    rcopy.style.opacity = cp.toFixed(3);
    rcopy.style.transform = 'translateY(' + (30 * (1 - cp)) + 'px)';
  }
  function tweenHero(k, anim) {
    var to = k ? 1 : 0;
    if (!anim || reduce) { heroTween = null; heroP = to; paintScene(heroP); return; }
    heroTween = { from: heroP, to: to, t1: performance.now(), dur: 1400 };
  }

  /* ---------- frase que se enciende ---------- */
  var words = $('words');
  if (words) {
    words.innerHTML = words.textContent.trim().split(/\s+/).map(function (w, i) {
      return '<span class="w" style="--i:' + i + '">' + esc(w) + '</span>';
    }).join(' ');
  }

  /* ---------- fechas ---------- */
  var evWrap = $('events');
  evWrap.innerHTML = EVENTS.map(function (e) {
    return '<article class="ev glass">' +
      '<div class="ev-top"><div><span class="ev-city">' + esc(e.city) + '</span><h3>' + esc(e.title) + '</h3></div>' +
      '<p class="ev-date"><span>' + esc(e.date) + '</span></p></div>' +
      '<div class="ev-meta"><span>' + esc(e.venue) + '</span><span>' + esc(e.time) + '</span></div>' +
      '<div class="ev-foot"><div><div class="price">' + esc(fmt(e.price)) + '</div><div class="stock">Cupos limitados</div></div>' +
      '<button class="btn btn-primary" data-ev="' + esc(e.id) + '">Comprar entrada</button></div></article>';
  }).join('');

  /* ---------- entradas animadas de cada pantalla ---------- */
  var MAP = [
    ['.sec .h2, .sl-head .h2', 'words'],
    ['.sec-lead, .sl-head p, .demo-note, .q-label, .h3, .quotes .pending, .sl-ctrl, .final .ctas, .foot-in > *', 'up'],
    ['.rows li, .venues li', 'left'],
    ['.ev', 'glass'],
    ['.fact', 'up'],
    ['blockquote', 'right'],
    ['.faq details', 'up'],
    ['.sl-stage', 'scale'],
    ['.final-logo', 'pop'],
    ['.mega-final', 'mask']
  ];
  if (!reduce) {
    MAP.forEach(function (m) {
      [].slice.call(document.querySelectorAll(m[0])).forEach(function (el) {
        if (el.dataset.r) return;
        el.dataset.r = m[1];
        var sib = [].slice.call(el.parentNode.children).filter(function (x) { return x.matches(m[0]); });
        el.style.setProperty('--d', (Math.min(Math.max(0, sib.indexOf(el)), 6) * 90 + 250) + 'ms');
        if (m[1] === 'words') {
          el.innerHTML = el.textContent.trim().split(/\s+/).map(function (w, k) {
            return '<span class="wm"><span style="--w:' + k + '">' + esc(w) + '</span></span>';
          }).join(' ');
        }
      });
    });
    doc.classList.add('rv');
  }
  var fact = document.querySelector('.fact b'), factEnd = parseInt(fact.textContent.replace(/\D/g, ''), 10);
  function countUp() {
    if (reduce) return;
    var t1 = performance.now() + 300;
    fact.textContent = '0';
    (function step(now) {
      var k = ease(clamp((now - t1) / 1800, 0, 1));
      fact.textContent = Math.round(factEnd * k).toLocaleString('es-CL');
      if (k < 1) requestAnimationFrame(step);
    })(performance.now());
  }

  /* ---------- pantallas completas con transición ---------- */
  doc.classList.add('fp');
  var scenes = [].slice.call(document.querySelectorAll('.scene'));
  var tls = [].slice.call(document.querySelectorAll('.tl')), tlFill = $('tlFill');
  var cur = 0, step = 0, busy = false, lastNav = 0, lastW = 0, lastNative = 0;
  var idx = function (id) { for (var i = 0; i < scenes.length; i++) if (scenes[i].id === id) return i; return -1; };
  var stepsOf = function (i) { return +scenes[i].dataset.steps || 1; };

  var pager = document.createElement('nav');
  pager.className = 'pager';
  pager.setAttribute('aria-label', 'Pantallas');
  pager.innerHTML = scenes.map(function (s, i) {
    return '<button type="button" data-i="' + i + '" aria-label="' + esc(s.dataset.name) + '"><span>' + esc(s.dataset.name) + '</span></button>';
  }).join('');
  document.body.appendChild(pager);
  var pdots = [].slice.call(pager.children);
  pager.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (b) goScene(+b.dataset.i, 0, true);
  });

  /* carrusel 3D de "Así es una noche" */
  var tlCtrl = document.createElement('div');
  tlCtrl.innerHTML = '<div class="tl-ctrl glass"><button type="button" class="btn btn-icon" id="tlPrev" aria-label="Momento anterior">‹</button>' +
    '<div class="tl-info" aria-live="polite"><b id="tlN"></b><span id="tlT"></span></div>' +
    '<button type="button" class="btn btn-icon" id="tlNext" aria-label="Momento siguiente">›</button></div>' +
    '<div class="tl-dots">' + tls.map(function () { return '<i></i>'; }).join('') + '</div>';
  tlCtrl.style.cssText = 'display:flex;flex-direction:column;align-items:center';
  document.getElementById('timeline').appendChild(tlCtrl);
  var tlDots = [].slice.call(tlCtrl.querySelectorAll('.tl-dots i'));
  function layoutTl(k) {
    var mob = window.innerWidth < 700;
    tls.forEach(function (li, j) {
      var o = j - k, a = Math.abs(o);
      li.style.transform = 'perspective(1400px) translateX(' + (o * (mob ? 74 : 64)) + '%) translateZ(' + (-a * 240) + 'px) rotateY(' + (-o * 34) + 'deg)';
      li.style.opacity = a > 2 ? 0 : (1 - a * .2).toFixed(2);
      li.style.filter = a ? 'blur(' + (a * 1.6) + 'px) brightness(' + (1 - a * .28) + ')' : 'none';
      li.style.zIndex = 10 - a;
      li.classList.toggle('is-step', a === 0);
      li.inert = !!a;
    });
    tlDots.forEach(function (d, j) { d.classList.toggle('on', j === k); });
    $('tlN').textContent = 'Momento ' + (k + 1) + ' de ' + tls.length;
    $('tlT').textContent = tls[k].querySelector('h3').textContent;
    $('tlPrev').disabled = k === 0; $('tlNext').disabled = k === tls.length - 1;
  }
  $('tlPrev').addEventListener('click', function () { if (step > 0) setStep(step - 1); });
  $('tlNext').addEventListener('click', function () { if (step < tls.length - 1) setStep(step + 1); });
  tls.forEach(function (li, j) { li.addEventListener('click', function () { if (j !== step && scenes[cur].id === 'noche') setStep(j); }); });
  layoutTl(0);

  /* preguntas: una a la vez, palabra por palabra */
  var fqis = [].slice.call(document.querySelectorAll('.fqi')), fqPrevK = 0;
  fqis.forEach(function (li) {
    var h = li.querySelector('.fq-say'), n = 0;
    [].slice.call(h.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (t) {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(' ')); return; }
          var s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', n++); s.textContent = t; frag.appendChild(s);
        });
        h.replaceChild(frag, node);
      } else { node.classList.add('w'); node.style.setProperty('--i', n++); }
    });
  });
  $('fqNav').hidden = false;
  $('fqDots').innerHTML = fqis.map(function () { return '<i></i>'; }).join('');
  var fqDots = [].slice.call($('fqDots').children);
  function layoutFaq(k) {
    fqis.forEach(function (li, j) {
      li.classList.toggle('is-on', j === k);
      li.classList.toggle('is-out', j !== k && j === fqPrevK);
      li.inert = j !== k;
    });
    fqPrevK = k;
    fqDots.forEach(function (d, j) { d.classList.toggle('on', j === k); });
    $('fqCount').textContent = (k + 1) + ' / ' + fqis.length;
    $('fqPrev').disabled = k === 0; $('fqNext').disabled = k === fqis.length - 1;
  }
  $('fqPrev').addEventListener('click', function () { if (step > 0) setStep(step - 1); });
  $('fqNext').addEventListener('click', function () { if (step < fqis.length - 1) setStep(step + 1); });
  layoutFaq(0);

  function lock(ms) { busy = true; lastNav = performance.now(); setTimeout(function () { busy = false; }, reduce ? 120 : ms); }
  function applyStep(i, k, anim) {
    var id = scenes[i].id;
    if (id === 'top') tweenHero(k, anim);
    if (id === 'noche') layoutTl(k);
    if (id === 'preguntas') layoutFaq(k);
  }
  function enter(scene) {
    setTimeout(function () {
      if (scenes[cur] !== scene) return;
      [].forEach.call(scene.querySelectorAll('[data-r]'), function (el) { el.classList.add('in'); });
    }, reduce ? 0 : 200);
    if (scene.id === 'comunidad') countUp();
    slActive = scene.id === 'tematicas'; slT = performance.now();
  }
  function reset(scene) {
    if (scenes[cur] === scene) return;
    [].forEach.call(scene.querySelectorAll('[data-r].in'), function (el) { el.classList.remove('in'); });
  }
  function ui() {
    pdots.forEach(function (d, i) { d.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
    nav.classList.toggle('is-solid', cur > 0 || !mmenu.hidden);
    doc.dataset.scene = scenes[cur].id;
  }
  function setStep(k) {
    step = k;
    lock(scenes[cur].id === 'top' ? 1450 : 950);
    applyStep(cur, k, true);
  }
  function goScene(n, k, focus) {
    k = k || 0;
    if (n === cur) { if (k !== step) setStep(k); return; }
    var dir = n > cur ? 1 : -1, from = scenes[cur], to = scenes[n];
    doc.dataset.dir = dir > 0 ? 'f' : 'b';
    lock(1150);
    from.classList.remove('is-active', 'is-entering');
    from.classList.add('is-leaving');
    to.scrollTop = 0;
    to.classList.add('is-active', 'is-entering');
    cur = n; step = k;
    applyStep(n, k, false);
    enter(to); ui();
    setTimeout(function () {
      from.classList.remove('is-leaving'); to.classList.remove('is-entering'); reset(from);
    }, reduce ? 0 : 1150);
    try { history.replaceState(null, '', n ? '#' + to.id : location.pathname + location.search); } catch (e) {}
    if (focus) to.focus({ preventScroll: true });
  }
  function move(dir) {
    if (busy) return;
    var s = stepsOf(cur);
    if (dir > 0 && step < s - 1) return setStep(step + 1);
    if (dir < 0 && step > 0) return setStep(step - 1);
    var n = cur + dir;
    if (n < 0 || n >= scenes.length) return;
    goScene(n, dir > 0 ? 0 : stepsOf(n) - 1);
  }
  function canScroll(el, dir) {
    if (el.scrollHeight <= el.clientHeight + 2 || getComputedStyle(el).overflowY === 'hidden') return false;
    return dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 2 : el.scrollTop > 2;
  }
  var sheetBg = $('sheetBg');
  var blocked = function () { return !sheetBg.hidden || !mmenu.hidden; };

  window.addEventListener('wheel', function (e) {
    if (blocked()) return;
    var dy = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : 0;
    if (!dy) return;
    var dir = dy > 0 ? 1 : -1, now = performance.now(), gap = now - lastW;
    lastW = now;
    if (canScroll(scenes[cur], dir)) { lastNative = now; return; }
    e.preventDefault();
    if (busy || now - lastNative < 250) return;
    if (gap < 160 && now - lastNav < 1800) return;
    if (Math.abs(dy) < 4) return;
    move(dir);
  }, { passive: false });

  var tx = 0, ty = 0, tTop = 0, tOn = false;
  window.addEventListener('touchstart', function (e) {
    if (blocked() || e.touches.length > 1) { tOn = false; return; }
    tOn = true; tx = e.touches[0].clientX; ty = e.touches[0].clientY; tTop = scenes[cur].scrollTop;
  }, { passive: true });
  window.addEventListener('touchend', function (e) {
    if (!tOn) return; tOn = false;
    var t = e.changedTouches[0], dx = t.clientX - tx, dy = ty - t.clientY;
    if (Math.abs(dy) < 45 || Math.abs(dx) > Math.abs(dy)) return;
    var dir = dy > 0 ? 1 : -1, sc = scenes[cur];
    if (Math.abs(sc.scrollTop - tTop) > 4 || canScroll(sc, dir)) return;
    move(dir);
  }, { passive: true });

  document.addEventListener('keydown', function (e) {
    if (blocked() || e.defaultPrevented) return;
    var t = e.target, k = e.key, dir = 0;
    if (/INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    if (k === 'Home' || k === 'End') { e.preventDefault(); goScene(k === 'Home' ? 0 : scenes.length - 1, 0); return; }
    if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) dir = 1;
    else if (k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey)) dir = -1;
    if (!dir) return;
    if (k === ' ' && t.closest('button,a,summary')) return;
    e.preventDefault();
    var sc = scenes[cur];
    if (canScroll(sc, dir)) { sc.scrollBy({ top: dir * (k.indexOf('Arrow') === 0 ? 90 : sc.clientHeight * .8), behavior: reduce ? 'auto' : 'smooth' }); return; }
    move(dir);
  });

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]'); if (!a) return;
    var i = idx(a.getAttribute('href').slice(1)); if (i < 0) return;
    e.preventDefault();
    if (!mmenu.hidden) setMenu(false);
    goScene(i, 0, true);
  });

  /* paneles de vidrio: se inclinan suave siguiendo el mouse */
  var vSpace = $('vSpace');
  if (vSpace && !reduce && window.matchMedia('(pointer:fine)').matches) {
    vSpace.addEventListener('pointermove', function (e) {
      vSpace.style.setProperty('--mx', ((e.clientX / window.innerWidth) - .5).toFixed(3));
      vSpace.style.setProperty('--my', ((e.clientY / window.innerHeight) - .5).toFixed(3));
    });
    vSpace.addEventListener('pointerleave', function () { vSpace.style.setProperty('--mx', 0); vSpace.style.setProperty('--my', 0); });
  }

  /* ---------- bucle de dibujo ---------- */
  function loop(now) {
    var heroOn = cur === 0 || scenes[0].classList.contains('is-leaving');
    if (heroOn) {
      if (grow < 1) grow = Math.min(1, (now - t0) / 1800);
      if (heroTween) {
        var q = clamp((now - heroTween.t1) / heroTween.dur, 0, 1);
        var eq = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
        heroP = heroTween.from + (heroTween.to - heroTween.from) * eq;
        if (q >= 1) heroTween = null;
        paintScene(heroP);
      } else if (grow < 1) paintScene(heroP);
      if (heroP < .99) draw(now, seg(heroP, 0, .5));
    }
    requestAnimationFrame(loop);
  }
  build();
  window.addEventListener('resize', function () { build(); paintScene(heroP); layoutTl(scenes[cur].id === 'noche' ? step : 0); if (reduce) draw(performance.now(), 0); });

  /* ---------- carrusel de temáticas ---------- */
  var slides = [].slice.call(document.querySelectorAll('.slide')), sl = 0, slT = 0, slDur = 6000, slPaused = false, slActive = false;
  var slNow = $('slNow'), slBar = $('slBar');
  function slGo(n) {
    var prev = slides[sl];
    sl = (n + slides.length) % slides.length;
    if (prev === slides[sl]) return;
    prev.classList.remove('is-on'); prev.classList.add('is-out');
    setTimeout(function () { prev.classList.remove('is-out'); }, 1100);
    slides[sl].classList.add('is-on');
    slNow.textContent = String(sl + 1).padStart(2, '0');
    slT = performance.now();
  }
  $('slNext').addEventListener('click', function () { slGo(sl + 1); });
  $('slPrev').addEventListener('click', function () { slGo(sl - 1); });
  var slStage = $('slStage'), sx0 = null;
  slStage.addEventListener('pointerdown', function (e) { sx0 = e.clientX; });
  slStage.addEventListener('pointerup', function (e) {
    if (sx0 == null) return;
    var dx = e.clientX - sx0; sx0 = null;
    if (Math.abs(dx) > 40) slGo(sl + (dx < 0 ? 1 : -1));
  });
  var slider = document.querySelector('.slider');
  slider.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') slPaused = true; });
  slider.addEventListener('pointerleave', function () { slPaused = false; slT = performance.now() - parseFloat(slBar.dataset.p || 0) * slDur; });
  function slLoop(now) {
    if (slActive && !slPaused) {
      var p = (now - slT) / slDur;
      if (p >= 1) { slGo(sl + 1); p = 0; }
      slBar.style.transform = 'scaleX(' + p + ')';
      slBar.dataset.p = p;
    }
    requestAnimationFrame(slLoop);
  }
  if (!reduce) requestAnimationFrame(slLoop); else slBar.style.transform = 'scaleX(1)';

  /* ---------- arranque ---------- */
  var start = Math.max(0, idx(location.hash.slice(1)));
  cur = start;
  scenes[cur].classList.add('is-active');
  applyStep(cur, 0, false);
  if (cur !== 0) paintScene(0);
  enter(scenes[cur]); ui();
  if (reduce) { grow = 1; draw(performance.now(), 0); paintScene(heroP); }
  requestAnimationFrame(loop);

  /* ---------- checkout demo ---------- */
  var bg = $('sheetBg'), sheet = bg.querySelector('.sheet'), form = $('form'), pay = $('payBtn');
  var qty = 1, ev = null, opener = null;
  var fname = $('fname'), fmail = $('fmail');
  function setQty(n) {
    qty = clamp(n, 1, 10);
    $('qty').textContent = qty;
    $('minus').disabled = qty <= 1; $('plus').disabled = qty >= 10;
    $('total').textContent = ev && ev.price != null ? fmt(ev.price * qty) : '[PENDIENTE]';
  }
  function open(e, btn) {
    ev = e; opener = btn;
    $('sheetSub').textContent = e.city + ' · ' + e.date + ' · ' + e.venue;
    $('step1').hidden = false; $('step2').hidden = true;
    form.reset(); setErr(fname, 'errName', false); setErr(fmail, 'errMail', false);
    pay.classList.remove('is-loading'); pay.disabled = false;
    setQty(1);
    bg.hidden = false; document.body.style.overflow = 'hidden';
    setTimeout(function () { fname.focus(); }, 60);
  }
  function close() {
    bg.hidden = true; document.body.style.overflow = '';
    if (opener) opener.focus();
  }
  function setErr(input, id, on) { $(id).hidden = !on; input.setAttribute('aria-invalid', on ? 'true' : 'false'); if (on) input.setAttribute('aria-describedby', id); else input.removeAttribute('aria-describedby'); }
  evWrap.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ev]'); if (!b) return;
    open(EVENTS.filter(function (x) { return x.id === b.dataset.ev; })[0], b);
  });
  $('minus').addEventListener('click', function () { setQty(qty - 1); });
  $('plus').addEventListener('click', function () { setQty(qty + 1); });
  $('closeBtn').addEventListener('click', close);
  $('doneBtn').addEventListener('click', close);
  bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
  document.addEventListener('keydown', function (e) {
    if (bg.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      var f = [].slice.call(sheet.querySelectorAll('button:not([disabled]),input,a[href]')).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var okN = fname.value.trim().length > 1, okM = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(fmail.value.trim());
    setErr(fname, 'errName', !okN); setErr(fmail, 'errMail', !okM);
    if (!okN) { fname.focus(); return; }
    if (!okM) { fmail.focus(); return; }
    pay.classList.add('is-loading'); pay.disabled = true;
    setTimeout(function () {
      var code = 'LOTA-' + Math.random().toString(36).slice(2, 8).toUpperCase();
      $('tName').textContent = fname.value.trim();
      $('tMeta').textContent = qty + (qty > 1 ? ' entradas' : ' entrada') + ' · ' + ev.city + ' · ' + ev.date;
      $('tCode').textContent = code;
      drawQR(code);
      $('step1').hidden = true; $('step2').hidden = false;
      $('doneBtn').focus();
    }, 1100);
  });
  function drawQR(seed) {
    var c = $('qr').getContext('2d'), N = 29, s = 0;
    for (var i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0;
    c.fillStyle = '#fff'; c.fillRect(0, 0, N, N); c.fillStyle = '#121A20';
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      s = (s * 1103515245 + 12345) >>> 0;
      if ((s >>> 16) & 1) c.fillRect(x, y, 1, 1);
    }
    [[0, 0], [N - 7, 0], [0, N - 7]].forEach(function (o) {
      c.fillStyle = '#fff'; c.fillRect(o[0] - (o[0] ? 1 : 0), o[1] - (o[1] ? 1 : 0), 8, 8);
      c.fillStyle = '#121A20'; c.fillRect(o[0], o[1], 7, 7);
      c.fillStyle = '#fff'; c.fillRect(o[0] + 1, o[1] + 1, 5, 5);
      c.fillStyle = '#121A20'; c.fillRect(o[0] + 2, o[1] + 2, 3, 3);
    });
  }
})();
