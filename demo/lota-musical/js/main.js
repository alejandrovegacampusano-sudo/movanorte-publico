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

  /* ---------- ecualizador de vidrio: 5 barras simétricas que bailan y siguen el dedo ---------- */
  var eqEl = $('eq'), cols = [].slice.call(eqEl.querySelectorAll('.col'));
  var BASE = [.5, .74, 1, .74, .5];            // simétrico: el centro manda
  var bars = cols.map(function (c, i) {
    return { el: c, bar: c.querySelector('.bar'), cap: c.querySelector('.cap'), h: 0, peak: 0, boost: 0, x: 0 };
  });
  var grow = reduce ? 1 : 0, t0 = performance.now(), maxH = 300, ptr = null, pulseT = -9, lastT = t0;
  /* celular: la punta de cada columna se deshace en chispas y la base se refleja en el agua */
  var fx = $('eqFx'), fxc = fx.getContext('2d'), fxOn = false, fxW = 0, fxH = 0, fxY = 0;
  var TINT = cols.map(function (c) { return c.style.getPropertyValue('--c').trim(); });
  var LITE = ['196,246,250', '255,200,224', '255,220,186', '255,243,200', '222,210,255'];
  var dust = cols.map(function () {
    return Array.apply(null, Array(120)).map(function (_, k) {
      return { x: Math.random(), v: Math.pow(Math.random(), .55), s: .7 + Math.random() * 1.1, f: 1 + Math.random() * 3, o: Math.random() * 6.28, up: k < 26 };
    });
  });
  function buildFx() {
    fxOn = getComputedStyle(fx).display !== 'none';
    if (!fxOn) return;
    var d = Math.min(2, window.devicePixelRatio || 1);
    fxW = eqEl.clientWidth; fxH = eqEl.clientHeight; fxY = eqEl.querySelector('.eq-row').clientHeight;
    fx.width = fxW * d; fx.height = fxH * d; fxc.setTransform(d, 0, 0, d, 0, 0);
  }
  function drawFx(t, sp) {
    fxc.clearRect(0, 0, fxW, fxH);
    bars.forEach(function (b, i) {
      var L = b.x - b.w / 2 + (i - 2) * sp * 9 * fxW / 100, lift = sp * 8 * fxH / 100, k, y;
      dust[i].forEach(function (p) {
        var tw = .35 + .65 * Math.abs(Math.sin(t * p.f + p.o)), px = L + p.x * b.w, py;
        if (p.up) {                                    // chispas que se sueltan hacia arriba
          var q = (t * .09 * p.f + p.o) % 1;
          px += Math.sin(t + p.o) * 5 * q; py = fxY - b.h * (.86 + q * .42); tw *= 1 - q;
        } else py = fxY - b.h * (.12 + .9 * p.v);
        fxc.fillStyle = 'rgba(' + LITE[i] + ',' + (tw * (p.up ? .95 : .3 + .6 * p.v)).toFixed(2) + ')';
        fxc.fillRect(px, py - lift, p.s, p.s);
      });
      var len = Math.min(b.h * .95, fxH - fxY);
      for (y = 1; y < len; y += 2) {                   // reflejo cortado por ondas
        k = 1 - y / len;
        var off = Math.sin(y * .16 - t * 2 + i) * (.8 + y * .022), cut = 1 + Math.sin(y * .5 + t * 1.6 + i * 2) * .04;
        fxc.fillStyle = 'rgba(' + TINT[i] + ',' + (.6 * k * k * (.8 + .2 * Math.sin(y * .42 - t * 2.6))).toFixed(3) + ')';
        fxc.fillRect(L + off + b.w * (1 - cut) / 2, fxY + y - lift, b.w * cut, 2);
      }
    });
  }
  function build() {
    buildFx();
    maxH = Math.max(120, eqEl.querySelector('.eq-row').clientHeight * .68);
    bars.forEach(function (b) { b.el.style.transform = ''; var r = b.el.getBoundingClientRect(); b.x = r.left + r.width / 2; b.w = r.width; });
  }
  function draw(now, sp) {
    var t = (now - t0) / 1000, dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    var beat = Math.exp(-((t % .54) / .12));                 // ~111 bpm
    var pulse = Math.max(0, 1 - (t - pulseT) / .9);
    var g = 1 - Math.pow(1 - grow, 3);
    bars.forEach(function (b, i) {
      var m = Math.abs(i - 2);                             // distancia al centro: pares espejo
      var wave = reduce ? .82 : .66 + .16 * Math.sin(t * 2.1 + m * .9) + .1 * Math.sin(t * 3.7 - m * 1.6) + .12 * beat * (1 - m * .25);
      var target = 0;
      if (ptr) { var d = (ptr.x - b.x) / (b.w * 1.6); target = Math.exp(-d * d) * (.35 + .25 * ptr.y); }
      b.boost += (target - b.boost) * Math.min(1, dt * 9);
      var wpulse = pulse * Math.max(0, 1 - Math.abs((1 - pulse) * 3 - m)) * .45;  // onda desde el centro al tocar
      var h = maxH * g * Math.min(1.2, BASE[i] * wave + b.boost + wpulse);
      b.h = h;
      b.peak = Math.max(h, b.peak - dt * maxH * .55);
      b.bar.style.height = h.toFixed(1) + 'px';
      b.cap.style.transform = 'translateY(' + (-b.peak - 12).toFixed(1) + 'px)';
      b.el.style.transform = sp ? 'translate(' + ((i - 2) * sp * 9) + 'vw,' + (-sp * 8) + 'vh)' : '';
    });
    eqEl.style.opacity = (1 - sp * .9).toFixed(3);
    if (fxOn) drawFx(t, sp);
  }
  var stageEl = $('stage');
  stageEl.addEventListener('pointermove', function (e) {
    var r = stageEl.getBoundingClientRect();
    ptr = { x: e.clientX, y: clamp(1 - (e.clientY - r.top) / r.height, 0, 1), px: (e.clientX - r.left) / r.width - .5, py: (e.clientY - r.top) / r.height - .5 };
  });
  stageEl.addEventListener('pointerleave', function () { ptr = null; });
  stageEl.addEventListener('pointerdown', function (e) {
    if (e.target.closest('a,button')) return;
    pulseT = (performance.now() - t0) / 1000;
  });

  /* ---------- escena de inicio (dos estados: portada y foto) ---------- */
  var cards = [].slice.call(document.querySelectorAll('.fc')).map(function (el) {
    return { el: el, x: +el.dataset.x, y: +el.dataset.y, z: +el.dataset.z, r: +el.dataset.rot };
  });
  var title = document.querySelector('.title'), intro = document.querySelector('.intro');
  var rimg = document.querySelector('.reveal-img'), rimgI = rimg.querySelector('img'), rcopy = document.querySelector('.reveal-copy');
  var heroP = 0, heroTween = null;
  function paintScene(p) {
    var mob = window.innerWidth < 700;
    var fly = ease(seg(p, 0, .3)), now = performance.now(), t = (now - t0) / 1000;
    var px = ptr ? ptr.px : 0, py = ptr ? ptr.py : 0;
    cards.forEach(function (c, i) {
      var intro0 = reduce ? 1 : ease(clamp((now - t0 - 150 - i * 90) / 650, 0, 1));
      var depth = 1 + (c.z + 760) / 640;                    // las cercanas se mueven más
      var fx = reduce ? 0 : Math.sin(t * .5 + i * 1.7) * .9 + px * 3 * depth;
      var fy = reduce ? 0 : Math.cos(t * .62 + i * 2.3) * 1.3 + py * 2.2 * depth;
      if (mob && !reduce) { fx += Math.sin(t * .34 + i * 2.1) * 6; fy += Math.cos(t * .27 + i * 1.4) * 3.5; }   // vuelan más en celular
      var z = c.z + fly * 900 - (1 - intro0) * 260;
      var out = 1 + fly * 1.6;                              // se abren hacia los bordes al salir
      var op = intro0 * (1 - seg(fly, .25, .7));
      var sx = (mob ? c.x * 1.15 : c.x) * out + fx;
      c.el.style.transform = 'translate(-50%,-50%) translate3d(' + sx.toFixed(2) + 'vw,' + ((mob && c.y > 0 ? c.y * .5 : c.y) * out + fy).toFixed(2) + 'vh,' + z.toFixed(0) + 'px) rotateY(' + (c.r * (1 - fly) + px * 8).toFixed(1) + 'deg)';
      c.el.style.opacity = op.toFixed(3);
      c.el.style.visibility = op < .01 ? 'hidden' : '';
      c.el.style.filter = z < -450 ? 'blur(' + Math.min(3, (-z - 450) / 120).toFixed(1) + 'px)' : 'none';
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
    ['.sec .h2', 'words'],
    ['.sec-lead, .demo-note, .final .ctas, .foot-in > *', 'up'],
    ['.rows li', 'left'],
    ['.ev', 'glass'],
    ['.faq details', 'up'],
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
  var fact = document.querySelector('.vp-stats b'), factEnd = parseInt(fact.textContent.replace(/\D/g, ''), 10);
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
  /* en celular, "Qué es" muestra sus dos paneles por turnos */
  var phone = window.matchMedia('(max-width:760px)'), paraTi = $('para-ti');
  var vTabs = [].slice.call(paraTi.querySelectorAll('.v-tabs button'));
  vTabs.forEach(function (b, i) { b.addEventListener('click', function () { if (scenes[cur] === paraTi && step !== i) setStep(i); }); });
  var stepsOf = function (i) { return scenes[i] === paraTi ? (phone.matches ? 2 : 1) : +scenes[i].dataset.steps || 1; };
  function layoutPara(k) {
    var two = phone.matches && k === 1;
    paraTi.classList.toggle('is-two', two);
    vTabs.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === (two ? 1 : 0))); });
    paraTi.querySelector('.v-profile').inert = two;
    paraTi.querySelector('.v-comm').inert = phone.matches && !two;
  }
  phone.addEventListener('change', function () { if (scenes[cur] === paraTi) step = 0; layoutPara(0); slWake(); });
  layoutPara(0);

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

  /* celular: abajo siempre se ve qué viene, y tocarlo también avanza */
  var CUE = { 'para-ti': 'Qué es', noche: 'Así es la noche', fechas: 'Próximas fechas', muro: 'Comentarios', preguntas: 'Preguntas', cierre: 'Compra y contacto' };
  var cue = document.createElement('button');
  cue.type = 'button'; cue.className = 'cue';
  cue.innerHTML = '<span></span><i aria-hidden="true"></i>';
  document.body.appendChild(cue);
  cue.addEventListener('click', function () { go(moveV, 1); });
  function cueUi() {
    var nx = scenes[cur + 1];
    cue.hidden = !nx;
    if (nx) cue.firstChild.textContent = cur === 0 && step === 0 ? 'Desliza hacia arriba' : 'Sigue: ' + CUE[nx.id];
  }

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

  function lock(ms) { busy = true; lastNav = performance.now(); setTimeout(function () {
    busy = false;
    var q = queued; queued = null;
    if (q && !blocked()) q[0](q[1]);
  }, reduce ? 120 : ms); }
  /* un gesto hecho durante la transición no se pierde: se ejecuta al terminar */
  var queued = null;
  function go(fn, dir) { if (busy) queued = [fn, dir]; else fn(dir); }
  function applyStep(i, k, anim) {
    var id = scenes[i].id;
    if (id === 'top') tweenHero(k, anim);
    if (id === 'para-ti') { layoutPara(k); slWake(); }
    if (id === 'noche') layoutTl(k);
    if (id === 'preguntas') layoutFaq(k);
  }
  function enter(scene) {
    setTimeout(function () {
      if (scenes[cur] !== scene) return;
      [].forEach.call(scene.querySelectorAll('[data-r]'), function (el) { el.classList.add('in'); });
    }, reduce ? 0 : 200);
    if (scene.id === 'para-ti') countUp();
    slWake();
  }
  function reset(scene) {
    if (scenes[cur] === scene) return;
    [].forEach.call(scene.querySelectorAll('[data-r].in'), function (el) { el.classList.remove('in'); });
  }
  function ui() {
    pdots.forEach(function (d, i) { d.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
    nav.classList.toggle('is-solid', cur > 0 || !mmenu.hidden);
    doc.dataset.scene = scenes[cur].id;
    cueUi();
  }
  function setStep(k) {
    step = k;
    lock(scenes[cur].id === 'top' ? 1450 : 950);
    applyStep(cur, k, true);
    cueUi();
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
  /* con el dedo: arriba y abajo cambian de pantalla, a los lados cambian la tarjeta */
  function moveV(dir) {
    if (cur === 0) return move(dir);
    var n = cur + dir;
    if (n < scenes.length) goScene(n, n === 0 ? stepsOf(0) - 1 : 0);
  }
  function moveH(dir) {
    if (cur === 0) return;
    var k = step + dir;
    if (k >= 0 && k < stepsOf(cur)) setStep(k);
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

  /* Lo que se puede desplazar se decide al apoyar el dedo. Mirar la posición al final fallaba en
     iPhone: el rebote del borde la mueve y el cambio de pantalla nunca ocurría. */
  var tx = 0, ty = 0, tOn = false, tAxis = '', tFwd = false, tBack = false;
  window.addEventListener('touchstart', function (e) {
    if (blocked() || e.touches.length > 1) { tOn = false; return; }
    var sc = scenes[cur];
    tOn = true; tAxis = ''; tx = e.touches[0].clientX; ty = e.touches[0].clientY;
    tFwd = canScroll(sc, 1); tBack = canScroll(sc, -1);
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (!tOn) return;
    var dx = e.touches[0].clientX - tx, dy = ty - e.touches[0].clientY;
    if (!tAxis && Math.max(Math.abs(dx), Math.abs(dy)) > 6) tAxis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (tAxis && e.cancelable && (tAxis === 'x' || !(dy > 0 ? tFwd : tBack))) e.preventDefault();
  }, { passive: false });
  window.addEventListener('touchcancel', function () { tOn = false; }, { passive: true });
  window.addEventListener('touchend', function (e) {
    if (!tOn) return; tOn = false;
    var t = e.changedTouches[0], dx = t.clientX - tx, dy = ty - t.clientY;
    if (tAxis === 'x') { if (Math.abs(dx) > 36) go(moveH, dx < 0 ? 1 : -1); return; }
    if (tAxis !== 'y' || Math.abs(dy) < 36 || (dy > 0 ? tFwd : tBack)) return;
    go(moveV, dy > 0 ? 1 : -1);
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

  window.addEventListener('hashchange', function () {
    var i = idx(location.hash.slice(1)); if (i >= 0 && i !== cur && !blocked()) goScene(i, 0);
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


  /* ---------- muro de comentarios (reales, de Instagram, sin nombres) ---------- */
  var WALL = [
    ['La mejor terapia 🙌❤️', 'Lota en la radio · ene 2026', 'P'],
    ['Entretencion genuina.. Llena de buena energía y para conectar con otros en la misma vibra y respeto!! 😍', 'Última Lota del año · dic 2026', 'P'],
    ['Lejos la mejor terapia gracias 💃💃💃💃', 'Lota Reguetón · nov 2025', 'P'],
    ['Se agradece un montón que existan espacios como este… lo recomiendo 100%', 'Última Lota del año · dic 2026', 'P'],
    ['Vayan, es la mejor medicina 🙌', 'jun 2026', 'T'],
    ['Es que no se puede explicar la energía que se siente 🔥', 'Lota Reguetón · nov 2025', 'J'],
    ['Hay jóvenes que preferimos panoramas así a andar en discos 👍🏼❤️', 'sep 2025', 'T'],
    ['Ay es que no me la pierdo ❤️', 'Lota Reguetón · nov 2025', 'K'],
    ['Se pasa genial… tanta gente linda que uno conoce, disfruta y ni amigos son.', 'Primera Lota del 2026', 'T'],
    ['Lo mejor de Iquique 😍', 'nov 2025', 'C'],
    ['La pasé muy bien, excelente idea.', 'oct 2025', 'P'],
    ['Mi evento favvvvvvorito🔥', 'Lota Reguetón · oct 2025', 'M'],
    ['Un lugar lleno de mucha buena vibra y alegría!!', 'oct 2025', 'I'],
    ['La verdadera terapia ❤️‍🔥❤️‍🔥😍', 'abr 2026', 'A'],
    ['Vamos por otra lota despechada', 'ene 2026', 'C'],
    ['2026 espero no perderme ninguna ✨', 'dic 2025', 'J'],
    ['Es que las lotas musicales son insuperables 😎🎤🎶', 'nov 2025', 'M']
  ];
  var wlList = $('wlList'), wlPlay = $('wlPlay'), wlPaused = reduce, wlHover = false, wlBusy = false;
  var WG = ['240,96,158', '247,148,74', '246,208,106', '79,210,224', '154,123,242'];
  wlList.innerHTML = WALL.map(function (c, i) {
    return '<li class="wl-row"><span class="wl-av" style="--g:' + WG[i % 5] + '">' + esc(c[2]) + '</span>' +
      '<span class="wl-txt"><b><i class="wl-eq" aria-hidden="true"><i></i><i></i><i></i></i>' + esc(c[0]) + '</b><small>' + esc(c[1]) + '</small></span>' +
      '<span class="wl-ic" aria-hidden="true">♥</span></li>';
  }).join('');
  function wlMark() {
    var rows = wlList.children;
    for (var i = 0; i < rows.length; i++) rows[i].classList.toggle('is-now', i === 1);
  }
  function wlNext() {
    if (wlBusy) return;
    var first = wlList.firstElementChild, h = first.getBoundingClientRect().height;
    if (reduce || !h) { wlList.appendChild(first); wlMark(); return; }
    wlBusy = true;
    [].forEach.call(wlList.children, function (r, i) { r.classList.toggle('is-now', i === 2); });
    wlList.style.transition = 'transform .9s cubic-bezier(.22,1,.36,1)';
    wlList.style.transform = 'translateY(' + (-h) + 'px)';
    setTimeout(function () {
      wlList.style.transition = 'none';
      wlList.appendChild(first);
      wlList.style.transform = 'none';
      wlMark(); wlBusy = false;
    }, 920);
  }
  wlMark();
  setInterval(function () {
    if (!wlPaused && !wlHover && !document.hidden && scenes[cur] && scenes[cur].id === 'muro') wlNext();
  }, 2600);
  wlList.addEventListener('click', function (e) {
    var row = e.target.closest('.wl-row'); if (!row) return;
    [].forEach.call(wlList.children, function (r) { r.classList.toggle('is-now', r === row); });
  });
  var wlPanel = wlList.closest('.wl-panel');
  wlPanel.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') wlHover = true; });
  wlPanel.addEventListener('pointerleave', function () { wlHover = false; wlMark(); });
  function wlUi() {
    wlPlay.setAttribute('aria-label', wlPaused ? 'Reanudar el muro' : 'Pausar el muro');
    wlPanel.classList.toggle('is-paused', wlPaused); wlPlay.classList.toggle('is-paused', wlPaused);
  }
  wlPlay.addEventListener('click', function () { wlPaused = !wlPaused; wlUi(); });
  wlUi();

  /* ---------- bucle de dibujo ---------- */
  function loop(now) {
    var heroOn = cur === 0 || scenes[0].classList.contains('is-leaving');
    if (heroOn) {
      if (grow < 1) grow = Math.min(1, (now - t0) / 1100);
      if (heroTween) {
        var q = clamp((now - heroTween.t1) / heroTween.dur, 0, 1);
        var eq = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
        heroP = heroTween.from + (heroTween.to - heroTween.from) * eq;
        if (q >= 1) heroTween = null;
      }
      if (heroP < .99 || heroTween) { paintScene(heroP); draw(now, seg(heroP, 0, .5)); }
    }
    requestAnimationFrame(loop);
  }
  build();
  window.addEventListener('resize', function () { build(); paintScene(heroP); layoutTl(scenes[cur].id === 'noche' ? step : 0); if (reduce) draw(performance.now(), 0); });

  /* ---------- carrusel de temáticas ---------- */
  var slides = [].slice.call(document.querySelectorAll('.slide')), sl = 0, slT = 0, slDur = 6000, slPaused = false, slActive = false;
  var slNow = $('slNow'), slBar = $('slBar');
  /* avanza solo cuando el panel está a la vista (en celular, el segundo paso) */
  function slWake() {
    slActive = scenes[cur] === paraTi && (!phone.matches || step === 1);
    slT = performance.now();
  }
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
    if (phone.matches && dx > 0) return;   // en celular, hacia la derecha se vuelve a "Para ti"
    if (Math.abs(dx) > 40) slGo(sl + (dx < 0 ? 1 : -1));
  });
  var slider = $('vcThemes');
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
  if (reduce) { grow = 1; build(); draw(performance.now(), 0); paintScene(heroP); }
  requestAnimationFrame(loop);

  /* ---------- checkout demo ---------- */
  var bg = $('sheetBg'), sheet = bg.querySelector('.sheet'), form = $('form'), pay = $('payBtn');
  var qty = 1, ev = null, opener = null, payT = 0;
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
    clearTimeout(payT);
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
    payT = setTimeout(function () {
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
