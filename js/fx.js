// Анімації: лише появи при скролі та невеликі деталі. Якщо користувач просить менше руху, нічого не вмикаємо.
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const html = document.documentElement;
  html.classList.add('fx');

  // Прелоадер: блоки смуги заповнюються по одному, далі екран піднімається
  const pl = document.querySelector('.pl');
  if (pl && html.classList.contains('fx-pl')) {
    const segs = [...pl.querySelectorAll('.pl-bar i')];
    let k = 0;
    let loaded = document.readyState === 'complete';
    window.addEventListener('load', () => (loaded = true));
    const tick = () => {
      // поки сторінка вантажиться, зупиняємось на передостанньому блоці
      if (k < segs.length - 1 || loaded) segs[k++]?.classList.add('on');
      if (k < segs.length) return setTimeout(tick, 90);
      setTimeout(() => {
        pl.classList.add('pl-out');
        html.classList.remove('fx-pl');
        setTimeout(() => pl.remove(), 600);
      }, 180);
      try {
        sessionStorage.setItem('pl', '1');
      } catch (e) {}
    };
    setTimeout(tick, 150);
  } else {
    pl?.remove();
  }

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
  const groups = ['.head', '.ps > .ps-row', '.wins > .win', '.prices > .price', '.extras-list > .extra', '.timeline > .tl', '.faq-list > .faq-item', '.ab2 > *', '.faq-side'];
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
          setTimeout(() => el.classList.remove('rv'), 1000 + d * 130);
        }
      }),
    { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
  );
  document.querySelectorAll('.rv, .fx-split, .timeline, .word').forEach((el) => io.observe(el));

})();
