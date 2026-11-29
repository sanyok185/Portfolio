// Анімації: лише появи при скролі та невеликі деталі. Якщо користувач просить менше руху, нічого не вмикаємо.
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const html = document.documentElement;
  html.classList.add('fx');
  const lerp = (a, b, t) => a + (b - a) * t;

  // Заголовки секцій: слова виїжджають з-під маски
  document.querySelectorAll('.h2, .final-h').forEach((el) => {
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    let i = 0;
    const split = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.append(' ');
            const m = document.createElement('span');
            m.className = 'fx-wm';
            m.setAttribute('aria-hidden', 'true');
            const w = document.createElement('span');
            w.className = 'fx-wi';
            w.style.setProperty('--i', i++);
            w.textContent = part;
            m.append(w);
            frag.append(m);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) split(n);
      });
    };
    split(el);
    el.classList.add('fx-split');
  });

  // Велике слово у футері: літери виїжджають знизу
  const word = document.querySelector('.word');
  if (word) {
    let i = 0;
    const out = document.createDocumentFragment();
    word.childNodes.forEach((n) => {
      const cls = n.nodeType === 1 ? n.className : '';
      [...n.textContent].forEach((c) => {
        const s = document.createElement('span');
        s.className = 'fx-l' + (cls ? ' ' + cls : '');
        s.style.setProperty('--i', i++);
        s.textContent = c;
        out.append(s);
      });
    });
    word.replaceChildren(out);
  }

  // Поява блоків при скролі
  const groups = ['.ps > .ps-row', '.wins > .win', '.prices > .price', '.extras-list > .extra', '.timeline > .tl', '.faq-list > .faq-item', '.ab2 > *', '.faq-side'];
  groups.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el, k) => {
      el.classList.add('rv');
      el.style.setProperty('--d', k % 6);
    });
  });
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        el.classList.add('fx-in');
        io.unobserve(el);
        // Після появи прибираємо затримки, щоб ховери реагували одразу
        if (el.classList.contains('rv')) {
          const d = parseFloat(el.style.getPropertyValue('--d')) || 0;
          setTimeout(() => el.classList.remove('rv'), 900 + d * 70);
        }
      }),
    { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
  );
  document.querySelectorAll('.rv, .fx-split, .timeline, .word').forEach((el) => io.observe(el));

  // Біжучий рядок трохи прискорюється від швидкості скролу
  const track = document.querySelector('.marquee-track');
  const marqueeAnim = track?.getAnimations?.()[0];
  if (marqueeAnim) {
    let lastY = window.scrollY;
    let vel = 0;
    const onFrame = () => {
      const y = window.scrollY;
      vel = lerp(vel, y - lastY, 0.12);
      lastY = y;
      const rate = 1 + Math.min(Math.abs(vel) * 0.2, 4);
      marqueeAnim.playbackRate = vel < -0.5 ? -rate : rate;
      requestAnimationFrame(onFrame);
    };
    requestAnimationFrame(onFrame);
  }
})();
