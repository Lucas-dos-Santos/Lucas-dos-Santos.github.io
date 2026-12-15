(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var $ = function (s) { return d.querySelector(s); };
  var $$ = function (s) { return [].slice.call(d.querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var save = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var load = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lang = 'pt', S = window.STR.pt;

  /* ---------- anos de experiência: conta desde 10/2021 ---------- */
  var anos = $('#anos'), nAnos = Math.max(1, Math.floor((Date.now() - new Date(2021, 9, 1)) / 31557600000));
  anos.dataset.n = nAnos; anos.textContent = nAnos;
  $('#ano').textContent = new Date().getFullYear();

  /* ---------- linha do tempo ---------- */
  var eixo = $('#eixo'), y0 = 2018, y1 = new Date().getFullYear() + 1;
  var agora = y0 + (Date.now() - new Date(y0, 0, 1)) / 31556952000;
  function pos(y) { return (y - y0) / (y1 - y0) * 100; }
  function drawAxis() {
    var h = '', y;
    for (y = y0; y < y1; y++) h += '<div class="yr" style="left:' + pos(y) + '%">' + y + '</div>';
    [['alianca', 2018, 2021.66], ['casul', 2021.75, agora]].forEach(function (b) {
      h += '<div class="bar' + (b[0] === 'casul' ? ' agora' : '') + '" data-k="' + b[0] + '" style="left:' + pos(b[1]) + '%;width:' + (pos(b[2]) - pos(b[1])) + '%">' + S.marks[b[0]] + '</div>';
    });
    /* formação e cursos: [chave, posição no ano, altura em px] */
    [['em', 2018.5, 88], ['tec', 2019.5, 88], ['py', 2023.54, 88], ['ml', 2024.12, 130], ['grad', 2024.6, 88], ['pos', 2025.6, 88]].forEach(function (p, i) {
      h += '<div class="pt" data-k="' + p[0] + '" style="left:' + pos(p[1]) + '%;bottom:' + p[2] + 'px;transition-delay:' + (i * 0.12) + 's"><span>' + S.marks[p[0]] + '</span></div>';
    });
    eixo.innerHTML = h;
  }
  $$('[data-m]').forEach(function (li) {
    function set(v) {
      return function () { var m = eixo.querySelector('[data-k="' + li.dataset.m + '"]'); if (m) m.classList.toggle('hot', v); };
    }
    li.addEventListener('pointerenter', set(true));
    li.addEventListener('pointerleave', set(false));
  });

  /* ---------- idioma ---------- */
  var foto = $('[data-alt]');
  $$('[data-i]').forEach(function (e) { e._pt = e.innerHTML; });
  $$('[data-a]').forEach(function (e) { e._pa = e.getAttribute('aria-label'); });
  foto._pt = foto.alt;
  function setLang(l, first) {
    lang = l; S = window.STR[l];
    var en = l === 'en', E = window.EN, b = $('#idioma');
    root.lang = en ? 'en' : 'pt-BR';
    d.title = S.title;
    $('meta[name="description"]').content = S.desc;
    $$('[data-i]').forEach(function (e) { e.innerHTML = en ? (E[e.dataset.i] || e._pt) : e._pt; });
    $$('[data-a]').forEach(function (e) { e.setAttribute('aria-label', en ? E[e.dataset.a] : e._pa); });
    foto.alt = en ? E[foto.dataset.alt] : foto._pt;
    b.textContent = en ? 'PT' : 'EN';
    b.lang = en ? 'pt-BR' : 'en';
    b.setAttribute('aria-label', en ? 'Mudar para português' : 'Switch to English');
    $('#cv').href = S.cv;
    drawAxis(); endTour();
    ri = 0; rj = 0; rdel = false;
    if (calm) $('#role').textContent = S.roles[0];
    if (!first) { save('idioma', l); start(); }
  }
  $('#idioma').onclick = function () { setLang(lang === 'pt' ? 'en' : 'pt'); };

  /* ---------- cargo digitado ---------- */
  var ri = 0, rj = 0, rdel = false;
  function type() {
    var w = S.roles[ri];
    $('#role').textContent = w.slice(0, rj) || '​';
    if (!rdel && rj >= w.length) { rdel = true; return setTimeout(type, 1900); }
    if (rdel && rj <= 0) { rdel = false; ri = (ri + 1) % S.roles.length; }
    rj += rdel ? -1 : 1;
    setTimeout(type, rdel ? 32 : 65);
  }

  /* ---------- palavra gigante formada por pontos de dados ---------- */
  var cv = $('#rede'), cx = cv.getContext('2d'), hero = $('.hero'), box = $('#word');
  var P = [], lines = [], fs = 0, W = 0, H = 0, dpr = 1, t0 = 0, trained = false, raf = 0, visible = true, col = {}, hist = [];
  var mouse = { x: -999, y: -999 };
  var DUR = 2800, EPOCHS = 40, FONT = '"Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif';

  function colors() {
    var c = getComputedStyle(root), g = function (k) { return c.getPropertyValue(k).trim(); };
    col = { a: g('--w1'), b: g('--w2'), p: [g('--blue'), g('--cy'), g('--am')] };
  }
  function layout() {
    var hr = hero.getBoundingClientRect(), br = box.getBoundingClientRect();
    W = Math.round(hr.width); H = Math.round(hr.height); dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr;
    var L = br.left - hr.left, T = br.top - hr.top;
    var words = innerWidth <= 760 ? S.word : [S.word.join('')];
    cx.font = '900 100px ' + FONT;
    var m = words.map(function (w) { return cx.measureText(w); });
    fs = 100 * br.width / Math.max.apply(null, m.map(function (x) { return x.width; }));
    var cap = fs * 0.7, step = cap + fs * 0.17;
    lines = words.map(function (w, i) { return { w: w, x: L, y: T + br.height - (words.length - 1 - i) * step }; });
    lines.top = lines[0].y - cap; lines.bot = lines[lines.length - 1].y;
  }
  function paintWord(c, style) {
    c.font = '900 ' + fs + 'px ' + FONT; c.textBaseline = 'alphabetic'; c.fillStyle = style;
    lines.forEach(function (l) { c.fillText(l.w, l.x, l.y); });
  }
  function sample() {
    var o = d.createElement('canvas'); o.width = W; o.height = H;
    var c = o.getContext('2d', { willReadFrequently: true }); paintWord(c, '#000');
    var px = c.getImageData(0, 0, W, H).data, pts = [], step = W > 760 ? 5 : 4, x, y, i;
    for (y = 0; y < H; y += step) for (x = 0; x < W; x += step) if (px[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
    var max = W > 760 ? 2600 : 1100; P = [];
    for (i = 0; i < max && pts.length; i++) {
      var q = pts.splice(Math.random() * pts.length | 0, 1)[0], third = q[0] / W * 3 | 0;
      P.push({
        tx: q[0], ty: q[1], sx: Math.random() * W, sy: Math.random() * H,
        dl: Math.random() * 0.3, r: 1 + Math.random() * 1.7, ph: Math.random() * 6.3, ox: 0, oy: 0,
        c: Math.random() < 0.12 ? 2 : third === 1 ? 1 : Math.random() < 0.5 ? 0 : 1
      });
    }
  }
  function frame(now) {
    raf = 0;
    var t = Math.max(0, Math.min(1, (now - t0) / DUR)), moving = t < 1, solid = Math.max(0, (t - 0.66) / 0.34), i;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    if (solid) {
      var g = cx.createLinearGradient(0, lines.top, 0, lines.bot);
      g.addColorStop(0, col.a); g.addColorStop(1, col.b);
      cx.globalAlpha = solid; paintWord(cx, g);
    }
    for (i = 0; i < P.length; i++) {
      var p = P[i], k = Math.max(0, Math.min(1, (t - p.dl) / 0.6)), e = 1 - Math.pow(1 - k, 4), wob = (1 - e) * 16;
      var x = p.sx + (p.tx - p.sx) * e + Math.cos(now / 400 + p.ph) * wob;
      var y = p.sy + (p.ty - p.sy) * e + Math.sin(now / 400 + p.ph) * wob;
      if (t === 1) { /* depois de treinado, os pontos fogem do cursor e voltam */
        var dx = p.tx - mouse.x, dy = p.ty - mouse.y, q = dx * dx + dy * dy, fx = 0, fy = 0;
        if (q < 16900) { var m = Math.sqrt(q) || 1, f = (130 - m) * 0.85; fx = dx / m * f; fy = dy / m * f; }
        p.ox += (fx - p.ox) * 0.13; p.oy += (fy - p.oy) * 0.13; x += p.ox; y += p.oy;
        if (Math.abs(fx - p.ox) + Math.abs(fy - p.oy) > 0.3) moving = true;
      }
      var off = Math.min(1, (Math.abs(p.ox) + Math.abs(p.oy)) / 30);
      cx.globalAlpha = Math.max(0.9 - solid * 0.72, off);
      cx.fillStyle = col.p[p.c];
      cx.fillRect(x - p.r, y - p.r, p.r * 2, p.r * 2);
    }
    cx.globalAlpha = 1;
    if (!trained) progress(t);
    if (t === 1) trained = true;
    if (moving && visible) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && visible && P.length) raf = requestAnimationFrame(frame); }
  function progress(t) {
    var ep = Math.round(t * EPOCHS);
    while (hist.length <= ep) { var u = hist.length / EPOCHS; hist.push(0.02 + 0.9 * Math.exp(-4.6 * u) + (Math.random() - 0.5) * 0.12 * (1 - u)); }
    $('#loss').setAttribute('points', hist.map(function (v, i) {
      return (i / EPOCHS * 70 + 1).toFixed(1) + ',' + (21 - Math.max(0, Math.min(1, v)) * 20).toFixed(1);
    }).join(' '));
    if (!touring) $('#status').textContent = t < 1 ? S.train + ep + '/' + EPOCHS : S.done + hist[EPOCHS].toFixed(2).replace('.', S.dec);
  }
  function start(skip) {
    colors(); layout(); sample(); hist = []; trained = false;
    t0 = performance.now() - (calm || skip ? DUR : 0); kick();
  }
  $('#treinar').onclick = function () { endTour(); start(); };
  hero.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch' || calm) return;
    var r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; kick();
  });
  hero.addEventListener('pointerleave', function () { mouse.x = mouse.y = -999; kick(); });
  var rz, lastW = innerWidth;
  addEventListener('resize', function () {
    if (innerWidth === lastW) return; /* no celular, a barra do navegador só muda a altura */
    lastW = innerWidth; clearTimeout(rz); rz = setTimeout(function () { start(true); }, 160);
  });

  /* ---------- tema ---------- */
  function themeBar() { $('meta[name="theme-color"]').content = root.dataset.theme === 'light' ? '#f4f7fd' : '#0b0f1a'; }
  $('#tema').onclick = function () {
    var t = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = t; save('tema', t); themeBar(); colors(); kick();
  };
  themeBar();

  /* ---------- menu, progresso e seção ativa ---------- */
  var menu = $('#menu'), bt = $('#abrir'), links = $$('#menu a');
  function openMenu(v) { menu.classList.toggle('open', v); bt.setAttribute('aria-expanded', v); }
  bt.onclick = function () { openMenu(!menu.classList.contains('open')); };
  links.forEach(function (a) { a.addEventListener('click', function () { openMenu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') { openMenu(false); endTour(); } });
  function onScroll() {
    var max = root.scrollHeight - innerHeight, cur = null;
    $('#bar').style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
    links.forEach(function (a) { if ($(a.hash).getBoundingClientRect().top <= innerHeight * 0.4) cur = a; });
    links.forEach(function (a) {
      a.classList.toggle('on', a === cur);
      if (a === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', onScroll, { passive: true });

  /* ---------- ícones das tecnologias (Devicon); se não carregar, fica a sigla ---------- */
  var D = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons/';
  var I = {
    python: 'python/python-original', mysql: 'mysql/mysql-original', mongodb: 'mongodb/mongodb-original', neo4j: 'neo4j/neo4j-original',
    sqlserver: 'microsoftsqlserver/microsoftsqlserver-plain', r: 'r/r-original', hadoop: 'hadoop/hadoop-original', apache: 'apache/apache-original',
    js: 'javascript/javascript-original', html: 'html5/html5-original', css: 'css3/css3-original', git: 'git/git-original', github: 'github/github-original'
  };
  $$('.ic').forEach(function (e) {
    var p = I[e.dataset.ic]; if (!p) return;
    var m = new Image(); m.alt = ''; if (e.dataset.ic === 'github') m.className = 'inv';
    m.onload = function () { e.appendChild(m); e.classList.add('ok'); };
    m.src = D + p + '.svg';
  });

  /* ---------- gráfico de regressão do painel ---------- */
  (function () {
    var h = '<path class="ax" d="M10 5V210H395"/>', i, x, y;
    for (i = 0; i < 34; i++) {
      x = 30 + i * 10.4; var z = Math.sin(i * 127.1 + 3) * 43758.5; z -= Math.floor(z); /* ruído fixo */
      y = 190 - (x - 20) * 0.43 + (z - 0.5) * 76;
      h += '<circle cx="' + x.toFixed(1) + '" cy="' + Math.min(200, y).toFixed(1) + '" r="5" style="transition-delay:' + (i * 0.025).toFixed(2) + 's"/>';
    }
    $('#reg').innerHTML = h + '<line class="r" x1="20" y1="192" x2="388" y2="34"/>';
  })();

  /* ---------- entradas com caixa de detecção ---------- */
  function detect(e) {
    e.classList.add('in'); if (calm) return;
    var b = d.createElement('span'), t = e.dataset.tag;
    b.className = 'bbox flash'; b.setAttribute('aria-hidden', 'true');
    b.innerHTML = '<em>' + (S.tags[t] || t) + ' 0.' + (91 + Math.random() * 9 | 0) + '</em>';
    b.addEventListener('animationend', function () { b.remove(); });
    e.appendChild(b);
  }
  var T = $$('.det,h2,#eixo,#reg');
  if (window.IntersectionObserver) {
    var io = new IntersectionObserver(function (a) {
      a.forEach(function (x) {
        if (!x.isIntersecting) return;
        io.unobserve(x.target);
        if (x.target.classList.contains('det')) detect(x.target); else x.target.classList.add('in');
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    T.forEach(function (e) { io.observe(e); });
    new IntersectionObserver(function (a) { visible = a[0].isIntersecting; if (visible) kick(); }).observe(hero);
  } else T.forEach(function (e) { e.classList.add('in'); });

  /* ---------- contadores ---------- */
  if (!calm) $$('.stats dd').forEach(function (e, i) {
    var to = +e.dataset.n, s = performance.now() + 500 + i * 180;
    (function f(t) {
      var k = Math.max(0, Math.min(1, (t - s) / 1400));
      e.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(f);
    })(performance.now());
  });

  /* ---------- tour guiado ---------- */
  var touring = 0, pill = $('#pill');
  function endTour() {
    if (!touring) return;
    clearTimeout(touring); touring = 0;
    pill.classList.remove('tour'); $('#tour').textContent = S.tour;
    if (trained) progress(1);
  }
  $('#tour').onclick = function () {
    if (touring) return endTour();
    var ids = Object.keys(S.steps), i = 0;
    pill.classList.add('tour'); $('#tour').textContent = S.stop;
    (function go() {
      if (i >= ids.length) return endTour();
      $('#status').textContent = S.steps[ids[i]];
      $('#' + ids[i]).scrollIntoView(); i++;
      touring = setTimeout(go, 4600);
    })();
  };
  ['wheel', 'touchmove'].forEach(function (e) { addEventListener(e, endTour, { passive: true }); });

  /* ---------- início: ?lang=en, escolha salva ou idioma do navegador ---------- */
  var pref = new URLSearchParams(location.search).get('lang') || load('idioma') || (/^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en');
  setLang(pref === 'en' ? 'en' : 'pt', true);
  if (!calm) type();
  onScroll();
  var begun = false;
  function begin() { if (begun) return; begun = true; start(); }
  if (d.fonts && d.fonts.load) {
    d.fonts.load('900 100px "Sofia Sans Extra Condensed"', 'PORTFÓLIO').then(begin, begin);
    setTimeout(begin, 2500);
  } else begin();
})();
