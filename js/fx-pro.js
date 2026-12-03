// FX PRO: великі ефекти поверх базових анімацій (fx.js)
(() => {
  const html = document.documentElement;
  if (!html.classList.contains('fx')) return;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isEn = html.lang === 'en';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const vh = () => window.innerHeight;

  /* ---------- Плавний інерційний скрол (Lenis), тільки для миші ---------- */
  let lenis = null;
  if (fine && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 1, anchors: true });
    window.__lenis = lenis;
    const raf = (t) => {
      lenis.raf(t);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
    // Поки йде прелоадер — скрол стоїть
    if (html.classList.contains('fx-pl')) {
      lenis.stop();
      const mo = new MutationObserver(() => {
        if (!html.classList.contains('fx-pl')) {
          lenis.start();
          mo.disconnect();
        }
      });
      mo.observe(html, { attributes: true, attributeFilter: ['class'] });
    }
  }

  /* ---------- Шторка при зміні мови ---------- */
  const wipe = document.createElement('div');
  wipe.className = 'fx-wipe';
  wipe.setAttribute('aria-hidden', 'true');
  wipe.innerHTML = '<span class="fx-wipe-logo">PANCHUK<b>.dev</b></span>';
  document.body.append(wipe);
  if (html.classList.contains('fx-pt')) {
    wipe.classList.add('is-cover');
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        html.classList.remove('fx-pt');
        wipe.classList.add('is-leave');
        setTimeout(() => wipe.classList.remove('is-cover', 'is-leave'), 1100);
      })
    );
  }
  document.querySelectorAll('a.tool[href$="index.html"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      wipe.classList.remove('is-leave');
      wipe.classList.add('is-enter');
      try {
        sessionStorage.setItem('pt', '1');
      } catch (err) {}
      setTimeout(() => (window.location.href = a.href), 650);
    });
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) wipe.classList.remove('is-enter', 'is-cover', 'is-leave');
  });

  /* ---------- Роботи: галерея, яку гортає сам відвідувач ---------- */
  const works = document.getElementById('works');
  const wins = works?.querySelector('.wins');
  const cards = wins ? [...wins.querySelectorAll('.win')] : [];
  const hsQuery = window.matchMedia('(min-width: 992px)');
  if (works && wins && cards.length > 2) {
    const pad2 = (n) => String(n).padStart(2, '0');
    const arr = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const names = cards.map((c) => c.querySelector('.win-name')?.textContent.trim() || '');
    const meta = document.createElement('div');
    meta.className = 'hs-meta';
    meta.innerHTML = `<div class="hs-count" aria-hidden="true"><b class="hs-cur">01</b><span>/ ${pad2(cards.length)}</span></div>
      <div class="hs-rail" aria-hidden="true">${cards.map((_, i) => `<span class="hs-seg" data-i="${i}"><i></i><em>${pad2(i + 1)}</em></span>`).join('')}</div>
      <div class="hs-name" aria-hidden="true"></div>
      <button class="hs-btn" type="button" data-dir="-1" aria-label="${isEn ? 'Previous projects' : 'Попередні проєкти'}">${arr('<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>')}</button>
      <button class="hs-btn" type="button" data-dir="1" aria-label="${isEn ? 'Next projects' : 'Наступні проєкти'}">${arr('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>')}</button>`;
    wins.after(meta);
    wins.setAttribute('data-lenis-prevent-horizontal', '');
    const segs = [...meta.querySelectorAll('.hs-seg')];
    const cur = meta.querySelector('.hs-cur');
    const nameEl = meta.querySelector('.hs-name');
    const rail = meta.querySelector('.hs-rail');
    const [prev, next] = meta.querySelectorAll('.hs-btn');
    const on = () => works.classList.contains('fx-hs');
    const maxX = () => Math.max(0, wins.scrollWidth - wins.clientWidth);
    const stops = () => {
      const base = cards[0].offsetLeft, m = maxX();
      const list = cards.map((c) => Math.min(c.offsetLeft - base, m));
      return [...new Set(list)];
    };
    const nearest = (x) => stops().reduce((best, s) => (Math.abs(s - x) < Math.abs(best - x) ? s : best), 0);

    // Плавний довід до потрібної точки
    let anim = 0;
    const stopAnim = () => { cancelAnimationFrame(anim); anim = 0; };
    const animateTo = (to, dur = 650) => {
      stopAnim();
      const from = wins.scrollLeft;
      to = clamp(to, 0, maxX());
      if (Math.abs(to - from) < 1) return;
      const t0 = performance.now();
      const ease = (t) => 1 - Math.pow(1 - t, 4);
      const tick = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        wins.scrollLeft = from + (to - from) * ease(t);
        anim = t < 1 ? requestAnimationFrame(tick) : 0;
      };
      anim = requestAnimationFrame(tick);
    };
    const go = (dir) => {
      const x = wins.scrollLeft, st = stops();
      const to = dir > 0 ? st.find((s) => s > x + 5) : [...st].reverse().find((s) => s < x - 5);
      animateTo(to ?? (dir > 0 ? maxX() : 0));
    };

    let last = -1;
    const update = () => {
      const view = wins.getBoundingClientRect();
      const right = Math.min(view.right, window.innerWidth);
      let first = -1;
      cards.forEach((c, i) => {
        const r = c.getBoundingClientRect();
        const seen = (Math.min(r.right, right) - Math.max(r.left, view.left)) / r.width;
        const vis = seen > 0.55;
        segs[i].classList.toggle('is-on', vis);
        if (vis && first < 0) first = i;
      });
      if (first < 0) first = 0;
      segs.forEach((s, i) => s.classList.toggle('is-first', i === first));
      if (first !== last) {
        last = first;
        cur.textContent = pad2(first + 1);
        nameEl.textContent = names[first];
        meta.classList.remove('is-tick');
        void meta.offsetWidth;
        meta.classList.add('is-tick');
      }
      prev.disabled = wins.scrollLeft < 4;
      next.disabled = wins.scrollLeft > maxX() - 4;
    };
    wins.addEventListener('scroll', update, { passive: true });
    meta.addEventListener('click', (e) => {
      const b = e.target.closest('.hs-btn');
      if (b) go(Number(b.dataset.dir));
    });

    // Шкала: клік або протягування по сегментах
    const railTo = (clientX, smooth) => {
      const r = rail.getBoundingClientRect();
      const i = clamp(Math.floor(((clientX - r.left) / r.width) * cards.length), 0, cards.length - 1);
      const to = Math.min(cards[i].offsetLeft - cards[0].offsetLeft, maxX());
      if (smooth) animateTo(to, 500); else { stopAnim(); wins.scrollLeft = to; }
    };
    let railDrag = false;
    rail.addEventListener('pointerdown', (e) => { railDrag = true; rail.setPointerCapture(e.pointerId); railTo(e.clientX, true); });
    rail.addEventListener('pointermove', (e) => { if (railDrag) railTo(e.clientX, true); });
    rail.addEventListener('pointerup', () => (railDrag = false));
    rail.addEventListener('pointercancel', () => (railDrag = false));

    // Клавіатура
    wins.addEventListener('keydown', (e) => {
      if (!on()) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(e.key === 'ArrowRight' ? 1 : -1); }
    });

    // Тачпад і Shift+коліщатко: після жесту доводимо до найближчої картки
    let wheelT = 0;
    wins.addEventListener('wheel', (e) => {
      if (!on() || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      stopAnim();
      clearTimeout(wheelT);
      wheelT = setTimeout(() => animateTo(nearest(wins.scrollLeft), 450), 160);
    }, { passive: true });

    // Перетягування мишкою з інерцією
    let drag = null;
    wins.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || !on()) return;
      stopAnim();
      drag = { x: e.clientX, left: wins.scrollLeft, moved: false, v: 0, lx: e.clientX, lt: performance.now() };
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; wins.classList.add('is-drag'); cursor?.classList.add('is-drag'); }
      if (!drag.moved) return;
      const now = performance.now();
      const dt = Math.max(1, now - drag.lt);
      drag.v = 0.8 * ((e.clientX - drag.lx) / dt) + 0.2 * drag.v;
      drag.lx = e.clientX; drag.lt = now;
      wins.scrollLeft = drag.left - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!drag) return;
      const d = drag;
      drag = null;
      cursor?.classList.remove('is-drag');
      if (!d.moved) return;
      wins.classList.remove('is-drag');
      // кидок: проєктуємо, куди доїхала б галерея, і доводимо до картки
      const fresh = performance.now() - d.lt < 80;
      const proj = wins.scrollLeft - (fresh ? d.v : 0) * 260;
      animateTo(nearest(proj), 700);
      const stop = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
      wins.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => wins.removeEventListener('click', stop, { capture: true }), 50);
    });
    wins.addEventListener('dragstart', (e) => e.preventDefault());

    // Жовтий курсор «тягни»
    let cursor = null;
    if (fine) {
      cursor = document.createElement('div');
      cursor.className = 'hs-cursor';
      cursor.setAttribute('aria-hidden', 'true');
      cursor.innerHTML = `<span>←</span><b>${isEn ? 'Drag' : 'Тягни'}</b><span>→</span>`;
      document.body.append(cursor);
      let cx = 0, cy = 0, tx = 0, ty = 0, raf = 0;
      const move = () => {
        cx = lerp(cx, tx, 0.35); cy = lerp(cy, ty, 0.35);
        cursor.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
        raf = Math.abs(cx - tx) + Math.abs(cy - ty) > 0.3 ? requestAnimationFrame(move) : 0;
      };
      wins.addEventListener('pointerenter', (e) => {
        if (!on()) return;
        cx = tx = e.clientX; cy = ty = e.clientY;
        cursor.classList.add('is-on');
        move();
      });
      wins.addEventListener('pointerleave', () => { if (!drag) cursor.classList.remove('is-on'); });
      window.addEventListener('pointermove', (e) => {
        if (!cursor.classList.contains('is-on')) return;
        tx = e.clientX; ty = e.clientY;
        if (!raf) raf = requestAnimationFrame(move);
      });
      const check = () => {
        if (drag || !cursor.classList.contains('is-on')) return;
        if (!wins.contains(document.elementFromPoint(tx, ty))) cursor.classList.remove('is-on');
      };
      window.addEventListener('pointerup', check);
      window.addEventListener('scroll', check, { passive: true });
    }

    const apply = () => {
      works.classList.toggle('fx-hs', hsQuery.matches);
      update();
    };
    apply();
    hsQuery.addEventListener?.('change', apply);
    window.addEventListener('resize', update);
    window.addEventListener('load', update);
  }
  const hsFrame = () => {};

  /* ---------- «Про мене»: слова загоряються під час скролу ---------- */
  const about = document.querySelector('.ab2-body');
  const aboutWords = [];
  if (about) {
    about.querySelectorAll('p').forEach((p) => {
      p.setAttribute('aria-label', p.textContent.replace(/\s+/g, ' ').trim());
      const walk = (node) => {
        [...node.childNodes].forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) return frag.append(' ');
              const w = document.createElement('span');
              w.className = 'fx-sw';
              w.setAttribute('aria-hidden', 'true');
              w.textContent = part;
              aboutWords.push(w);
              frag.append(w);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1) walk(n);
        });
      };
      walk(p);
    });
    about.classList.add('fx-scrub');
  }
  let aboutLit = -1;
  const aboutFrame = () => {
    if (!about || !aboutWords.length) return;
    const r = about.getBoundingClientRect();
    const p = clamp((vh() * 0.82 - r.top) / (r.height + vh() * 0.3), 0, 1);
    const lit = Math.round(p * aboutWords.length);
    if (lit === aboutLit) return;
    aboutLit = lit;
    aboutWords.forEach((w, i) => w.classList.toggle('on', i < lit));
  };

  /* ---------- Ціни: числа набігають ---------- */
  const fmt = (n, spaced) => (spaced && n >= 1000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : String(n));
  const countIO = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        countIO.unobserve(e.target);
        const el = e.target;
        const text = el.textContent;
        const m = text.match(/\d[\d\s ]*\d|\d/);
        if (!m) return;
        const raw = m[0];
        const n = parseInt(raw.replace(/\D/g, ''), 10);
        const spaced = /\s/.test(raw);
        const before = text.slice(0, m.index);
        const after = text.slice(m.index + raw.length);
        const start = performance.now();
        const dur = 1400;
        const step = (now) => {
          const p = Math.min((now - start) / dur, 1);
          const v = Math.round(n * (1 - Math.pow(2, -10 * p)));
          el.textContent = before + fmt(p >= 1 ? n : v, spaced) + after;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
    { threshold: 0.6 }
  );
  document.querySelectorAll('.price-num, .ab-num').forEach((el) => countIO.observe(el));

  /* ---------- Таймлайн: лінія тягнеться за скролом ---------- */
  const timeline = document.querySelector('.timeline');
  const tlSteps = timeline ? [...timeline.querySelectorAll('.tl')] : [];
  const vertical = window.matchMedia('(max-width: 991px)');
  const tlFrame = () => {
    if (!timeline) return;
    const r = timeline.getBoundingClientRect();
    // Горизонтально лінія доходить до кінця, поки блок у середині екрана; вертикально — йде за читанням
    const p = vertical.matches
      ? clamp((vh() * 0.62 - r.top) / r.height, 0, 1)
      : clamp((vh() * 0.8 - r.top) / (vh() * 0.45), 0, 1);
    timeline.style.setProperty('--tl', p.toFixed(3));
    tlSteps.forEach((st) => {
      const pos = vertical.matches ? st.offsetTop / r.height : st.offsetLeft / r.width;
      st.classList.toggle('on', p > 0 && p >= pos - 0.01);
    });
  };

  /* ---------- Розділи сторінки: для активного пункту меню і скролбара ---------- */
  const navLinks = [...document.querySelectorAll('.nav a[href^="#"]')];
  const sections = [{ el: document.body, label: isEn ? 'Top' : 'Початок', top: 0, link: null }];
  navLinks.forEach((a) => {
    const el = document.querySelector(a.getAttribute('href'));
    if (el) sections.push({ el, label: a.dataset.fxText || a.textContent.trim(), top: 0, link: a });
  });
  const contact = document.getElementById('contact');
  if (contact) sections.push({ el: contact, label: isEn ? 'Contact' : 'Контакти', top: 0, link: null });
  let docH = 1;
  const measureSections = () => {
    docH = document.documentElement.scrollHeight;
    sections.forEach((sec, i) => {
      sec.top = i === 0 ? 0 : sec.el.getBoundingClientRect().top + window.scrollY;
    });
    layoutRail();
  };
  let current = -1;
  const spyFrame = () => {
    const y = window.scrollY + vh() * 0.4;
    let idx = 0;
    sections.forEach((sec, i) => {
      if (sec.top <= y) idx = i;
    });
    if (idx === current) return;
    current = idx;
    if (railLabel) {
      railLabel.textContent = sections[idx].label;
    }
  };

  /* ---------- Власний скролбар: градієнтна рейка з точками розділів ---------- */
  let rail = null;
  let railThumb = null;
  let railLabel = null;
  let railTrack = null;
  const marks = [];
  const scrollToY = (y, immediate) => {
    if (lenis) lenis.scrollTo(y, { immediate: !!immediate, duration: 1.2 });
    else window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' });
  };
  function layoutRail() {
    if (!rail) return;
    const h = railTrack.clientHeight;
    sections.forEach((sec, i) => {
      if (!marks[i]) return;
      marks[i].style.top = `${(sec.top / Math.max(docH, 1)) * h}px`;
    });
  }
  if (html.classList.contains('fx-sb') && fine) {
    rail = document.createElement('div');
    rail.className = 'sb';
    rail.setAttribute('aria-hidden', 'true');
    rail.innerHTML = '<div class="sb-track"><div class="sb-thumb"><span class="sb-label"></span></div></div>';
    railTrack = rail.querySelector('.sb-track');
    railThumb = rail.querySelector('.sb-thumb');
    railLabel = rail.querySelector('.sb-label');
    sections.forEach((sec) => {
      const m = document.createElement('button');
      m.type = 'button';
      m.tabIndex = -1;
      m.className = 'sb-mark';
      m.innerHTML = `<span>${sec.label}</span>`;
      m.addEventListener('click', (e) => {
        e.stopPropagation();
        if (sec.el === document.body) scrollToY(0);
        else if (lenis) lenis.scrollTo(sec.el, { duration: 1.4 });
        else sec.el.scrollIntoView({ behavior: 'smooth' });
      });
      railTrack.append(m);
      marks.push(m);
    });
    (document.getElementById('pf') || document.body).append(rail);

    let drag = null;
    const geom = () => {
      const h = railTrack.clientHeight;
      const th = Math.max(48, (vh() / docH) * h);
      return { h, th, max: Math.max(docH - vh(), 1) };
    };
    railThumb.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const r = railThumb.getBoundingClientRect();
      drag = { off: e.clientY - r.top };
      railThumb.setPointerCapture(e.pointerId);
      rail.classList.add('drag');
    });
    railThumb.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const g = geom();
      const tr = railTrack.getBoundingClientRect();
      const pos = clamp(e.clientY - tr.top - drag.off, 0, g.h - g.th);
      scrollToY((pos / (g.h - g.th)) * g.max, true);
    });
    const end = () => {
      drag = null;
      rail.classList.remove('drag');
    };
    railThumb.addEventListener('pointerup', end);
    railThumb.addEventListener('pointercancel', end);
    railTrack.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.sb-mark, .sb-thumb')) return;
      const g = geom();
      const tr = railTrack.getBoundingClientRect();
      const pos = clamp(e.clientY - tr.top - g.th / 2, 0, g.h - g.th);
      scrollToY((pos / (g.h - g.th)) * g.max);
    });
  }
  let railIdle = 0;
  let railLastY = -1;
  const railFrame = () => {
    if (!rail) return;
    const g = (() => {
      const h = railTrack.clientHeight;
      return { h, th: Math.max(48, (vh() / docH) * h), max: Math.max(docH - vh(), 1) };
    })();
    const y = window.scrollY;
    railThumb.style.height = `${g.th}px`;
    railThumb.style.transform = `translateY(${((y / g.max) * (g.h - g.th)).toFixed(1)}px)`;
    // Підпис розділу видно, поки йде скрол
    if (y !== railLastY) {
      railLastY = y;
      railIdle = performance.now();
      rail.classList.add('moving');
    } else if (performance.now() - railIdle > 900) {
      rail.classList.remove('moving');
    }
    marks.forEach((m, i) => m.classList.toggle('on', i <= current));
  };
  measureSections();
  window.addEventListener('resize', measureSections);
  window.addEventListener('load', measureSections);
  document.fonts?.ready.then(measureSections);
  new ResizeObserver(measureSections).observe(document.body);

  const loop = () => {
    hsFrame();
    aboutFrame();
    tlFrame();
    spyFrame();
    railFrame();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
