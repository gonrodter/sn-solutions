/* SN Solutions · interacción
   Sin dependencias. Todo lo que se mueve con el scroll pasa por un único requestAnimationFrame. */
(() => {
  const d = document, w = window, root = d.documentElement;
  const reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];

  /* ---------- scroll suave: la rueda mueve un objetivo y la página lo alcanza con inercia ---------- */
  let smoothTo = y => w.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  if (!reduce && w.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let target = w.scrollY, cur = w.scrollY, raf = 0;
    const maxY = () => root.scrollHeight - w.innerHeight;
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    const step = () => {
      cur += (target - cur) * .1;
      if (Math.abs(target - cur) < .5) cur = target;
      w.scrollTo(0, cur);
      raf = cur === target ? 0 : requestAnimationFrame(step);
    };
    const run = y => { if (!raf) cur = w.scrollY; target = clamp(y, 0, maxY()); if (!raf) raf = requestAnimationFrame(step); };
    w.addEventListener('wheel', e => {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (root.classList.contains('dw-lock') || root.style.overflow === 'hidden') return;
      if (e.target.closest && e.target.closest('textarea, select, [data-scroll-free]')) return;
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * w.innerHeight : e.deltaY;
      run((raf ? target : w.scrollY) + dy);
    }, { passive: false });
    // teclado, barra de scroll o un salto ajeno: se cede el control al navegador
    ['keydown', 'pointerdown', 'touchstart'].forEach(t => w.addEventListener(t, stop, { passive: true }));
    w.addEventListener('scroll', () => { if (raf && Math.abs(w.scrollY - cur) > 4) stop(); }, { passive: true });
    smoothTo = y => run(y);
    // enlaces a anclas de la misma página
    d.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.hasAttribute('data-lead') || a.getAttribute('href').length < 2) return;
      const t = d.getElementById(a.getAttribute('href').slice(1));
      if (!t) return;
      e.preventDefault();
      run(t.getBoundingClientRect().top + w.scrollY - (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0));
    });
  }

  /* ---------- medición: eventos para GA4 / GTM cuando se instale (window.dataLayer) ---------- */
  w.dataLayer = w.dataLayer || [];
  const track = (event, data = {}) => { w.dataLayer.push({ event, ...data, pagina: location.pathname }); };
  d.addEventListener('click', e => {
    const a = e.target.closest('[data-track]');
    if (a) track(a.dataset.track, { texto: (a.textContent || '').trim().slice(0, 60) });
  });

  /* ---------- cabecera, menú, pastilla y barra móvil ---------- */
  const head = $('[data-head]'), pill = $('[data-pill]'), mbar = $('[data-mbar]'), wa = $('.wa-float');
  const burger = $('[data-burger]'), menu = $('[data-menu]');
  let lastY = w.scrollY, menuOpen = false;

  const setMenu = open => {
    menuOpen = open;
    burger.setAttribute('aria-expanded', open);
    d.body.classList.toggle('menu-open', open);
    if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('is-open')); root.style.overflow = 'hidden'; }
    else { menu.classList.remove('is-open'); root.style.overflow = ''; setTimeout(() => { if (!menuOpen) menu.hidden = true; }, 350); }
  };
  burger.addEventListener('click', () => setMenu(!menuOpen));
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen) { setMenu(false); burger.focus(); } });
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

  // zonas oscuras: la pastilla cambia a versión oscura encima de ellas
  const darkZones = $$('.bg-night, .depth');
  const talkSec = $('.talk');

  // pastilla: una lente de cristal sigue al enlace señalado y vuelve al de la página actual
  if (pill) {
    const lens = $('.pill-lens', pill), links = $$('.pill-links a', pill), cur = $('.pill-links a[aria-current]', pill);
    const lensTo = a => {
      if (!a) { lens.style.opacity = 0; return; }
      lens.style.opacity = 1; lens.style.width = a.offsetWidth + 'px'; lens.style.transform = `translateX(${a.offsetLeft}px)`;
    };
    links.forEach(a => { a.addEventListener('mouseenter', () => lensTo(a)); a.addEventListener('focus', () => lensTo(a)); });
    pill.addEventListener('mouseleave', () => lensTo(cur));
    lensTo(cur);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => lensTo(cur));
  }
  const heroEnd = () => { const h = $('.hx, .ph-hero'); return h ? h.offsetTop + h.offsetHeight * (h.classList.contains('hx') ? .62 : .7) : 200; };

  const chrome = () => {
    const y = w.scrollY, vh = w.innerHeight;
    const pastHero = y > heroEnd() - vh * .4;
    // en la portada la foto se cierra pronto: el logo vuelve a azul en cuanto deja de haber foto detrás
    const onHeroTop = d.body.classList.contains('has-hero') && (hx ? y < hx.offsetTop + vh * .18 : !pastHero);
    head.classList.toggle('is-solid', !onHeroTop && y > 10);
    // la cabecera solo cambia con un movimiento claro: al final de la inercia el scroll avanza
    // medio píxel cada pocos frames y, sin margen, se veía aparecer y ocultarse
    const dy = y - lastY;
    if (menuOpen || y <= vh * .6) { head.classList.remove('is-hidden'); lastY = y; }
    else if (Math.abs(dy) > 6) { head.classList.toggle('is-hidden', dy > 0); lastY = y; }
    if (d.body.classList.contains('has-hero')) d.body.classList.toggle('on-dark', onHeroTop);
    const show = y > Math.min(heroEnd() - vh * .5, vh * .9);
    const tk = talkSec && talkSec.getBoundingClientRect();
    const overForm = !!tk && tk.top < vh * .6 && tk.bottom > vh * .4;
    pill && pill.classList.toggle('is-on', show && !overForm);
    wa && wa.classList.toggle('is-on', show && !overForm);
    mbar && mbar.classList.toggle('is-on', y > vh * .5);
    let dark = false;
    for (const z of darkZones) { const r = z.getBoundingClientRect(); if (r.top < vh - 40 && r.bottom > vh - 40) { dark = true; break; } }
    d.body.classList.toggle('pill-dark', dark);
  };

  /* ---------- portada: la foto se cierra y las palabras se quedan ---------- */
  const hx = $('.hx');
  let hxLines = [];
  const layoutHero = () => {
    if (!hx) return;
    const pin = $('.hx-pin', hx), vw = pin.clientWidth, vh = pin.clientHeight;
    const g = parseFloat(getComputedStyle(root).getPropertyValue('--g')) || 32;
    const under = $$('.hx-under .hx-line', hx);
    // medir con el hueco de la foto ya abierto: es la composición final
    hx.classList.add('is-measuring');
    const sizes = under.map(l => ({ w: l.offsetWidth, h: l.offsetHeight }));
    const gapEl = $('.hx-gap', under[0]);
    const gapBox = gapEl && { x: gapEl.offsetLeft, y: gapEl.offsetTop, w: gapEl.offsetWidth, h: gapEl.offsetHeight };
    hx.classList.remove('is-measuring');
    const mobile = vw < 900;
    const blockW = Math.max(...sizes.map(s => s.w));
    const gap = sizes[0].h * .06, totalH = sizes.reduce((a, s) => a + s.h, 0) + gap * 2;
    // palabras y botones forman un grupo centrado; los botones van pegados debajo
    const after = $('.hx-after', hx), afterH = after ? after.offsetHeight : 0;
    const afterGap = after ? Math.min(48, Math.max(24, vh * .04)) : 0;
    const left = (vw - blockW) / 2, top = (vh - totalH - afterGap - afterH) / 2;
    if (after) pin.style.setProperty('--ay', (top + totalH + afterGap).toFixed(1) + 'px');
    const pos = [
      { x0: g, y0: vh - sizes[0].h - sizes[1].h - vh * (mobile ? .1 : .09), x1: left, y1: top },
      { x0: vw - g - sizes[1].w, y0: vh - sizes[1].h - vh * (mobile ? .07 : .05), x1: left + blockW - sizes[1].w, y1: top + sizes[0].h + gap },
      { x0: left, y0: 0, x1: left, y1: top + sizes[0].h + sizes[1].h + gap * 2 },
    ];
    if (gapBox) {
      const wx = pos[0].x1 + gapBox.x, wy = pos[0].y1 + gapBox.y;
      const set = (k, v) => pin.style.setProperty(k, v.toFixed(1) + 'px');
      set('--wx', wx); set('--wy', wy); set('--ww', gapBox.w); set('--wh', gapBox.h);
      set('--wr', vw - wx - gapBox.w); set('--wb', vh - wy - gapBox.h); set('--wrad', 3);
    }
    hxLines = $$('.hx-line', hx);
    hxLines.forEach(l => {
      const p = pos[+l.dataset.l - 1];
      l.style.setProperty('--x0', p.x0 + 'px'); l.style.setProperty('--y0', p.y0 + 'px');
      l.style.setProperty('--x1', p.x1 + 'px'); l.style.setProperty('--y1', p.y1 + 'px');
    });
    hx.classList.add('ready');
  };
  const heroTick = () => {
    if (!hx) return;
    const r = hx.getBoundingClientRect(), span = hx.offsetHeight - w.innerHeight;
    const p = reduce ? 0 : clamp(-r.top / span);
    $('.hx-pin', hx).style.setProperty('--p', p.toFixed(4));
  };

  /* ---------- frase que se enciende palabra a palabra ---------- */
  const wordBlocks = $$('[data-words]');
  wordBlocks.forEach(el => {
    el.classList.add('reveal-words');
    el.innerHTML = el.textContent.trim().split(/\s+/).map(t => `<span class="w">${t}</span>`).join(' ');
  });
  const wordsTick = () => {
    const vh = w.innerHeight;
    wordBlocks.forEach(el => {
      const r = el.getBoundingClientRect();
      const p = reduce ? 1 : clamp((vh * .86 - r.top) / (r.height + vh * .34));
      const ws = el.children, n = Math.round(p * ws.length);
      for (let i = 0; i < ws.length; i++) ws[i].classList.toggle('on', i < n);
    });
  };

  /* ---------- imagen que crece hasta el borde ---------- */
  const grows = $$('[data-grow]');
  const growTick = () => grows.forEach(el => {
    const r = el.getBoundingClientRect(), vh = w.innerHeight;
    const p = reduce ? 1 : clamp((vh - r.top) / (vh * .9));
    el.style.setProperty('--gp', (1 - p).toFixed(4));
  });

  /* ---------- columnas con parallax suave ---------- */
  const pars = $$('[data-parallax]');
  const parTick = () => {
    if (reduce || w.innerWidth < 560) return;
    pars.forEach(el => {
      const r = el.parentElement.getBoundingClientRect(), vh = w.innerHeight;
      const p = (vh - r.top) / (vh + r.height) - .5;
      el.style.transform = `translate3d(0,${(p * parseFloat(el.dataset.parallax)).toFixed(1)}px,0)`;
    });
  };
  // parallax del hero interior: se mueve la foto directamente (sin variables CSS que recalculen estilos)
  const phImg = $('.ph-media img');
  let phY = -1;
  const phTick = () => {
    if (!phImg || reduce) return;
    const y = Math.min(w.scrollY, w.innerHeight), v = Math.round(y * .18);
    if (v !== phY) { phY = v; phImg.style.translate = `0 ${v}px`; }
  };

  /* ---------- oficios: llegan desde el fondo y se ordenan en mosaico ---------- */
  const depth = $('.depth');
  const phs = depth ? $$('.ph', depth) : [];
  let phPos = [];
  const layoutDepth = () => {
    if (!phs.length) return;
    const pin = $('.depth-pin', depth), vw = pin.clientWidth, vh = pin.clientHeight;
    const mobile = vw < 900, tw = phs[0].offsetWidth, th = phs[0].offsetHeight, gap = mobile ? 10 : 14;
    const band = $('.depth-t h2', depth).offsetHeight + (mobile ? 28 : 56);
    const cx = vw / 2, cy = vh * .48, slots = [];
    const row = (n, y) => { const total = n * tw + (n - 1) * gap; for (let i = 0; i < n; i++) slots.push({ x: cx - total / 2 + i * (tw + gap), y }); };
    if (mobile) { row(3, cy - band / 2 - 2 * th - gap); row(3, cy - band / 2 - th); row(3, cy + band / 2); row(2, cy + band / 2 + th + gap); }
    else { row(6, cy - band / 2 - th); row(5, cy + band / 2); }
    phPos = phs.map(el => {
      const sl = slots[+el.dataset.slot] || slots[0];
      return { x0: parseFloat(el.style.getPropertyValue('--x')) / 100 * vw - tw / 2, y0: parseFloat(el.style.getPropertyValue('--y')) / 100 * vh - th / 2, x: sl.x, y: sl.y };
    });
  };
  const depthTick = () => {
    if (!phPos.length) return;
    const r = depth.getBoundingClientRect(), span = depth.offsetHeight - w.innerHeight;
    const p = reduce ? 1 : clamp(-r.top / span);
    $('.depth-pin', depth).style.setProperty('--p', p.toFixed(4));
    phs.forEach((el, i) => {
      const q = phPos[i], t = clamp((p - +el.dataset.s) / .38), e = 1 - Math.pow(1 - t, 3);
      if (t <= 0) { el.style.opacity = 0; el.style.visibility = 'hidden'; return; }
      el.style.visibility = 'visible';
      const x = q.x0 + (q.x - q.x0) * e, y = q.y0 + (q.y - q.y0) * e, z = -1600 * (1 - e), rot = (+el.dataset.r || 0) * (1 - e);
      const blur = t < .4 ? (1 - t / .4) * 10 : 0;
      el.style.opacity = clamp(t * 3).toFixed(3);
      el.style.filter = blur > .2 ? `blur(${blur.toFixed(1)}px)` : 'none';
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(0)}px) rotate(${rot.toFixed(2)}deg)`;
      el.style.setProperty('--cap', clamp((t - .9) * 10).toFixed(2));
    });
  };

  /* ---------- proceso: una palabra encendida cada vez ---------- */
  const procs = $$('[data-proc]').map(el => ({ el, items: $$('.proc-item', el) }));
  // la letra se ajusta a la palabra más larga de cada bloque para que la foto nunca pise el texto
  const layoutProc = () => procs.forEach(({ el }) => {
    const list = $('.proc-list', el), words = $$('.proc-word', el);
    if (!list || !words.length || w.innerWidth <= 900) return;
    const fs0 = parseFloat(getComputedStyle(words[0]).fontSize) || 1;
    const emMax = Math.max(...words.map(h => { const r = d.createRange(); r.selectNodeContents(h.firstChild); return r.getBoundingClientRect().width / fs0; }));
    const fs = Math.max(30, Math.min((list.clientWidth - 300) / (emMax + 2.82), w.innerHeight * .105, 96));
    $('.proc-in', el).style.setProperty('--wf', fs.toFixed(1) + 'px');
  });
  const procTick = () => procs.forEach(({ el, items }) => {
    const live = !reduce && w.innerWidth > 900;
    el.classList.toggle('is-live', live);
    if (!live) return;
    const r = el.getBoundingClientRect(), span = el.offsetHeight - w.innerHeight;
    const k = Math.min(items.length - 1, Math.floor(clamp(-r.top / span) * items.length));
    items.forEach((it, i) => it.classList.toggle('is-on', i === k));
  });

  /* ---------- pasos: foto fija y acordeón que avanza con el scroll (clic en móvil) ---------- */
  const steps = $$('[data-steps]').map(el => ({ el, items: $$('.step', el), imgs: $$('.steps-img', el), k: -1 }));
  const setStep = (s, k) => {
    if (s.k === k) return;
    $('.steps-list', s.el).classList.toggle('is-up', k < s.k);
    s.k = k;
    s.items.forEach((it, i) => { it.classList.toggle('is-on', i === k); $('.step-btn', it).setAttribute('aria-expanded', i === k); });
    s.imgs.forEach((im, i) => { im.classList.toggle('is-on', i === k); im.classList.toggle('is-shown', i <= k); });
  };
  const stepsTick = () => steps.forEach(s => {
    const live = !reduce && w.innerWidth > 900;
    s.el.classList.toggle('is-live', live);
    if (!live) return;
    const r = s.el.getBoundingClientRect(), span = s.el.offsetHeight - w.innerHeight;
    setStep(s, Math.min(s.items.length - 1, Math.floor(clamp(-r.top / span) * s.items.length)));
  });
  steps.forEach(s => {
    setStep(s, 0);
    s.items.forEach((it, i) => $('.step-btn', it).addEventListener('click', () => {
      if (!s.el.classList.contains('is-live')) return setStep(s, i);
      // en escritorio el clic lleva el scroll al tramo de ese paso
      const top = s.el.getBoundingClientRect().top + w.scrollY, span = s.el.offsetHeight - w.innerHeight;
      smoothTo(top + span * (i + .5) / s.items.length);
    }));
  });

  /* ---------- título del hero interior: entra por líneas ---------- */
  const phH1 = $('.ph-hero:not(.ph-plain) .ph-in h1');
  if (phH1 && !reduce) {
    const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const words = phH1.textContent.trim().split(/\s+/);
    phH1.innerHTML = words.map(t => `<span class="wd">${esc(t)}</span>`).join(' ');
    const lines = []; let top = null;
    $$('.wd', phH1).forEach(sp => { if (sp.offsetTop !== top) { lines.push([]); top = sp.offsetTop; } lines[lines.length - 1].push(esc(sp.textContent)); });
    phH1.innerHTML = lines.map((l, i) => `<span class="ln"><span style="--i:${i}">${l.join(' ')}</span></span>`).join(' ');
  }

  /* ---------- bucle de scroll ---------- */
  let ticking = false;
  const frame = () => { ticking = false; chrome(); heroTick(); wordsTick(); growTick(); parTick(); phTick(); depthTick(); procTick(); stepsTick(); };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  w.addEventListener('scroll', onScroll, { passive: true });
  w.addEventListener('resize', () => { layoutHero(); layoutDepth(); layoutProc(); onScroll(); });
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => { layoutHero(); layoutDepth(); layoutProc(); onScroll(); });
  layoutHero(); layoutDepth(); layoutProc(); frame();

  /* ---------- apariciones y contadores ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const t = e.target;
    if (t.classList.contains('lnr')) { numberLines(t); setTimeout(() => t.classList.add('done'), 2600); }
    t.classList.add('in'); io.unobserve(t);
    if (e.target.dataset.count) countUp(e.target);
  }), { rootMargin: '0px 0px -12% 0px' });
  // titulares: cada palabra en su caja; al aparecer se numeran las líneas para escalonarlas
  const heads = reduce ? [] : $$('main h2[class], main .serif-xl').filter(h => !h.closest('.talk, .dw, .hx, .depth, .proc, [data-words]'));
  const wrapWords = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const f = d.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(t => {
        if (!t) return;
        if (/^\s+$/.test(t)) { f.append(' '); return; }
        const sp = d.createElement('span'); sp.className = 'lw'; sp.textContent = t; f.append(sp);
      });
      n.replaceWith(f);
    } else if (n.nodeType === 1 && !n.matches('br, svg, img, small')) wrapWords(n);
  });
  const numberLines = h => {
    let top = null, li = -1;
    $$('.lw', h).forEach(sp => {
      const t = sp.offsetTop + sp.offsetHeight / 2;
      if (top === null || t > top + sp.offsetHeight * .5) { li++; top = t; }
      sp.style.setProperty('--li', li);
    });
  };
  heads.forEach(h => { h.removeAttribute('data-reveal'); wrapWords(h); h.classList.add('lnr'); });
  // cabeceras, rejillas y listas aparecen escalonadas sin tener que marcarlas una a una
  const mark = (c, i) => {
    if (c.matches('.hp, script, .lnr')) { if (c.classList.contains('lnr')) c.style.setProperty('--rd', (Math.min(i, 6) * .08).toFixed(2) + 's'); return; }
    if (c.querySelector('.lnr')) { [...c.children].forEach((cc, j) => mark(cc, i + j)); return; }
    if (!c.hasAttribute('data-reveal')) c.setAttribute('data-reveal', '');
    c.style.setProperty('--d', (Math.min(i, 6) * .08).toFixed(2) + 's');
  };
  ['.sec-head', '.proc-head', '.steps-head', '.intro', '.feats', '.cards', '.faq', '.contact-opts', '.two', '.split'].forEach(sel => $$(sel).forEach(g => [...g.children].forEach(mark)));
  // las fotos de tarjetas, galerías y bloques partidos se acercan despacio al entrar
  if (!reduce) $$('.card-img, .shot-img, .split-img, .aud-media').forEach(el => el.classList.add('rv-img'));
  $$('[data-reveal], [data-count], .lnr, .rv-img').forEach(el => io.observe(el));

  /* ---------- botones: el texto rueda y la flecha sale y vuelve a entrar ---------- */
  $$('.menu-nav a').forEach((a, i) => a.style.setProperty('--mi', i));
  $$('.btn, .link, .pill-cta, .mbar-main, .menu-nav a > span:first-child, .menu-side a').forEach(b => [...b.childNodes].forEach(n => {
    if (n.nodeType === 3 && n.textContent.trim()) {
      const t = d.createElement('span'); t.className = 'tr';
      const inner = d.createElement('span'); inner.textContent = n.textContent.trim();
      if (b.matches('.menu-nav a > span:first-child')) inner.dataset.text = inner.textContent;
      t.append(inner);
      n.replaceWith(t);
    } else if (n.nodeType === 1 && n.matches('svg.i') && /#i-arrow$/.test(($('use', n) || n).getAttribute('href') || '')) {
      const a = d.createElement('span'); a.className = 'ar'; n.replaceWith(a); a.append(n);
    }
  }));
  function countUp(el) {
    const end = +el.dataset.count, pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    if (reduce) { el.textContent = pre + end + suf; return; }
    const t0 = performance.now(), dur = 1400;
    const step = t => { const k = clamp((t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = pre + Math.round(end * e) + suf; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ---------- calculadora de gestión de alquiler (7 %) ---------- */
  // separador de miles a mano: es-ES no agrupa los números de cuatro cifras (1116 en vez de 1.116)
  const eur = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';
  // las cifras corren hasta el valor nuevo en vez de saltar
  const tween = (el, to) => {
    if (reduce || el._cur == null) { el._cur = to; el.textContent = eur(to); return; }
    cancelAnimationFrame(el._raf);
    const from = el._cur, t0 = performance.now(), dur = 380;
    const step = t => {
      const k = clamp((t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el._cur = from + (to - from) * e; el.textContent = eur(el._cur);
      if (k < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
  };
  $$('[data-calc]').forEach(c => {
    const range = $('input[type=range]', c), num = $('input[type=number]', c);
    const fee = $('[data-fee]', c), net = $('[data-net]', c), rate = +c.dataset.calc / 100;
    const set = (v, from) => {
      v = clamp(Math.round(+v || 0), 0, 20000);
      if (from !== 'num') num.value = v;
      if (from !== 'range') range.value = Math.min(v, +range.max);
      range.style.setProperty('--v', ((Math.min(v, +range.max) - range.min) / (range.max - range.min) * 100) + '%');
      tween(fee, v * rate); tween(net, v - v * rate);
    };
    range.addEventListener('input', () => set(range.value, 'range'));
    num.addEventListener('input', () => set(num.value, 'num'));
    num.addEventListener('blur', () => set(num.value));
    let used = false;
    c.addEventListener('input', () => { if (!used) { used = true; track('calculadora_uso'); } });
    set(range.value);
  });

  /* ---------- formularios ---------- */
  const LABELS = { propietarios: 'Gestión de alquiler', empresas: 'Mantenimiento para empresa', reformas: 'Reforma', inquilinos: 'Búsqueda de inquilino', otro: 'Otra consulta' };
  // ¿está configurado el envío por correo? (api/lead responde {configured:true} si hay RESEND_API_KEY)
  let endpoint = null;
  const firstForm = $('[data-form]');
  if (firstForm) fetch(firstForm.getAttribute('action'), { method: 'GET' }).then(r => r.ok ? r.json() : { configured: false })
    .then(j => { endpoint = !!j.configured; }).catch(() => { endpoint = false; });
  $$('[data-form]').forEach(form => {
    const msg = $('[data-msg]', form);
    const radios = $$('[name=servicio]', form);
    const svc = () => (radios.find(r => r.checked) || {}).value || '';
    const qs = new URLSearchParams(location.search).get('servicio');
    const pre = (qs && LABELS[qs]) ? qs : ''; // sin opción marcada salvo que venga en la URL
    radios.forEach(r => { r.checked = r.value === pre; });
    const Q2 = { propietarios: 'Cuéntanos de tu vivienda', inquilinos: 'Cuéntanos de tu vivienda', empresas: 'Cuéntanos de tu empresa', reformas: '¿Qué quieres reformar?' };
    const q2 = $('[data-onb-q2]', form);
    const sync = () => {
      $$('[data-when]', form).forEach(g => g.classList.toggle('show', g.dataset.when.split(' ').includes(svc())));
      if (q2 && Q2[svc()]) q2.textContent = Q2[svc()];
    };
    const optsBox = $('.onb-opts', form);
    radios.forEach(r => r.addEventListener('change', () => { sync(); if (optsBox) optsBox.classList.remove('bad'); })); sync();
    let started = false;
    form.addEventListener('focusin', () => { if (!started) { started = true; track('formulario_inicio', { servicio: svc() }); } });

    // valida los obligatorios de un tramo del formulario
    const check = scope => {
      let ok = true;
      $$('[required]', scope).forEach(f => {
        const bad = f.type === 'checkbox' ? !f.checked : !f.value.trim() || (f.name === 'telefono' && f.value.replace(/\D/g, '').length < 9);
        (f.closest('.f') || f.closest('.check')).classList.toggle('bad', bad);
        if (bad) ok = false;
      });
      const box = $('.onb-opts', scope), noSvc = !!box && !svc();
      if (box) box.classList.toggle('bad', noSvc);
      const em = $('[name=email]', scope);
      if (em && em.value && !/^\S+@\S+\.\S+$/.test(em.value)) { em.closest('.f').classList.add('bad'); ok = false; }
      if (noSvc) ok = false;
      msg.textContent = ok ? '' : noSvc ? 'Elige qué necesitas para seguir.' : 'Revisa los campos marcados, por favor.';
      msg.className = 'form-msg' + (ok ? '' : ' err');
      return ok;
    };

    /* por pasos, como un onboarding (sin JS se ve entero y funciona igual) */
    const steps = $$('.onb-step', form);
    const talk = form.closest('[data-talk]');
    const count = $('[data-onb-count]', form), bar = $('[data-onb-bar]', form), prev = $('[data-prev]', form), next = $('[data-next]', form), submit = $('[data-submit]', form);
    let cur = 0;
    const usable = i => !steps[i].hasAttribute('data-optional-step') || !svc() || $$('[data-when].show', steps[i]).length > 0;
    const order = () => steps.map((_, i) => i).filter(usable);
    // formulario de la página: al cambiar de paso, el alto pasa del anterior al nuevo con suavidad
    // (va centrado en su columna, así que todo el bloque se recoloca sin saltos)
    const morph = !reduce && !!talk && !!form.animate;
    let ready = false, hAnim = null;
    const go = (i, focus) => {
      const h0 = morph && ready ? form.getBoundingClientRect().height : 0;
      if (hAnim) { hAnim.cancel(); hAnim = null; }
      cur = i;
      const o = order(), pos = o.indexOf(i), last = pos === o.length - 1;
      steps.forEach((st, k) => st.classList.toggle('on', k === i));
      if (count) count.textContent = `Paso ${pos + 1} de ${o.length}`;
      if (bar) {
        if (bar.children.length !== o.length) bar.innerHTML = '<i></i>'.repeat(o.length);
        [...bar.children].forEach((b, k) => b.classList.toggle('on', k <= pos));
      }
      prev.hidden = pos === 0; next.hidden = last || pos === 0; submit.hidden = !last;
      form.classList.toggle('at-start', pos === 0);
      if (talk) talk.dataset.svc = pos > 0 ? svc() : '';
      if (focus) { const f = $('input:checked, input:not([name=web]), select, textarea', steps[i]); if (f) f.focus({ preventScroll: true }); }
      if (h0) {
        const h1 = form.getBoundingClientRect().height;
        if (Math.abs(h1 - h0) > 2) {
          form.style.overflowY = 'clip';
          hAnim = form.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 650, easing: 'cubic-bezier(.65,0,.35,1)' });
          hAnim.onfinish = hAnim.oncancel = () => { form.style.overflowY = ''; hAnim = null; };
        }
      }
      ready = true;
    };
    const move = dir => {
      const o = order(), n = o[o.indexOf(cur) + dir];
      if (n === undefined || (dir > 0 && !check(steps[cur]))) return;
      if (dir < 0) { msg.textContent = ''; msg.className = 'form-msg'; }
      form.dataset.dir = dir < 0 ? 'b' : 'f';
      go(n, true);
    };
    if (steps.length && prev && next && submit) {
      form.classList.add('is-steps');
      next.addEventListener('click', () => move(1));
      prev.addEventListener('click', () => move(-1));
      // elegir el servicio con el ratón o el dedo ya pasa al siguiente paso
      $$('.opt, .opt-other', form).forEach(o => o.addEventListener('pointerup', () => setTimeout(() => { if (cur === 0) move(1); }, 280)));
      form.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return;
        if (!submit.hidden) return; // último paso: Enter envía
        e.preventDefault(); move(1);
      });
      go(0, false);
      // el panel puede abrirse con un servicio ya elegido (p. ej. desde la calculadora)
      form.snPreset = s => {
        if (!LABELS[s] || (svc() && cur !== 0)) return;
        radios.forEach(r => { r.checked = r.value === s; }); sync();
        form.dataset.dir = 'f'; go(order()[1], false);
      };
    }

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (form.classList.contains('is-steps')) {
        for (const i of order()) if (!check(steps[i])) { go(i, true); return; }
      } else if (!check(form)) return;
      if (form.web.value) return; // trampa para bots

      const data = Object.fromEntries(new FormData(form));
      $$('[data-when]:not(.show) [name]', form).forEach(f => delete data[f.name]);
      data.pagina = location.pathname; data.servicio_texto = LABELS[data.servicio];
      track('formulario_envio', { servicio: data.servicio });
      const thanks = via => '/gracias/?servicio=' + encodeURIComponent(data.servicio) + (via ? '&via=' + via : '');
      const waUrl = () => {
        const lines = [`Hola, soy ${data.nombre}. ${data.servicio_texto}.`];
        if (data.zona) lines.push(`Zona: ${data.zona}`);
        if (data.renta) lines.push(`Renta: ${data.renta}`);
        if (data.empresa || data.tipo_empresa) lines.push(`Empresa: ${[data.empresa, data.tipo_empresa].filter(Boolean).join(' · ')}`);
        if (data.tipo_reforma || data.metros) lines.push(`Reforma: ${[data.tipo_reforma, data.metros].filter(Boolean).join(', ')}`);
        if (data.mensaje) lines.push(data.mensaje);
        lines.push(`Teléfono: ${data.telefono}${data.email ? ' · ' + data.email : ''}`);
        return $('.form-alt', form).href.split('?')[0] + '?text=' + encodeURIComponent(lines.join('\n'));
      };
      // sin servidor de correo configurado: la solicitud sale por WhatsApp (en el mismo clic, para que no la bloquee el navegador)
      if (endpoint === false) {
        track('lead', { servicio: data.servicio, canal: 'whatsapp' });
        w.open(waUrl(), '_blank', 'noopener');
        location.href = thanks('whatsapp');
        return;
      }
      form.classList.add('sending');
      try {
        const r = await fetch(form.getAttribute('action'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        if (!r.ok) throw new Error(r.status);
        track('lead', { servicio: data.servicio, canal: 'formulario' });
        location.href = thanks();
      } catch (err) {
        track('lead', { servicio: data.servicio, canal: 'whatsapp' });
        location.href = waUrl();
      } finally { form.classList.remove('sending'); }
    });
    form.addEventListener('input', e => { const f = e.target.closest('.f, .check'); if (f) f.classList.remove('bad'); });
  });

  /* ---------- panel de presupuesto: los CTA lo abren en vez de llevar al formulario ---------- */
  const dw = $('[data-drawer]');
  if (dw) {
    const card = $('.dw-card', dw), dform = $('[data-form]', dw);
    let back = null, hideT = 0;
    const isOpen = () => dw.classList.contains('is-open');
    const open = s => {
      clearTimeout(hideT);
      back = d.activeElement;
      if (menuOpen) setMenu(false);
      dw.hidden = false;
      root.classList.add('dw-lock'); d.body.classList.add('dw-open');
      if (s && dform && dform.snPreset) dform.snPreset(s);
      requestAnimationFrame(() => requestAnimationFrame(() => dw.classList.add('is-open')));
      // foco en la tarjeta, no en la primera opción: que no parezca ya elegida
      setTimeout(() => card.focus({ preventScroll: true }), 80);
      track('formulario_panel', { servicio: s || '' });
    };
    const close = () => {
      dw.classList.remove('is-open');
      root.classList.remove('dw-lock'); d.body.classList.remove('dw-open');
      hideT = setTimeout(() => { dw.hidden = true; }, 600);
      if (back && back.focus) back.focus({ preventScroll: true });
    };
    d.addEventListener('click', e => {
      const a = e.target.closest('[data-lead]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
      e.preventDefault();
      open(a.dataset.lead);
    });
    $$('[data-dw-close]', dw).forEach(b => b.addEventListener('click', close));
    d.addEventListener('keydown', e => {
      if (!isOpen()) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      // el foco no sale del panel
      const f = $$('button, a[href], input:not([type=hidden]):not([name=web]), select, textarea', card).filter(x => x.offsetParent !== null && !x.disabled);
      if (!f.length) return;
      if (e.shiftKey && d.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && d.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
  }

  /* ---------- preguntas frecuentes: abren y cierran con suavidad ---------- */
  $$('.faq-item').forEach(it => {
    const sum = $('summary', it), body = $('.faq-a', it);
    if (!sum || !body || reduce || !body.animate) return;
    const ease = 'cubic-bezier(.2,.7,.2,1)';
    sum.addEventListener('click', e => {
      e.preventDefault();
      if (it.classList.contains('is-closing')) return;
      if (it.open) {
        it.classList.add('is-closing');
        body.animate([{ height: body.scrollHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 360, easing: ease })
          .onfinish = () => { it.open = false; it.classList.remove('is-closing'); };
      } else {
        it.open = true;
        body.animate([{ height: '0px', opacity: 0 }, { height: body.scrollHeight + 'px', opacity: 1 }], { duration: 440, easing: ease });
      }
    });
  });

  /* ---------- mapa que solo carga si se pulsa ---------- */
  $$('[data-map]').forEach(b => b.addEventListener('click', () => {
    const f = d.createElement('iframe');
    f.src = b.dataset.map; f.title = 'Mapa de la oficina de SN Solutions'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    b.parentElement.appendChild(f); b.remove();
  }));
})();
