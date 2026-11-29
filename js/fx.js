// Анімації: лише появи при скролі та невеликі деталі. Якщо користувач просить менше руху, нічого не вмикаємо.
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const html = document.documentElement;
  html.classList.add('fx');

  // Заголовок першого екрана друкується, як у терміналі, з блимаючим курсором
  const h1 = document.querySelector('.hero .h1');
  const heroCopy = document.querySelector('.hero-copy');
  if (h1) {
    h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
    let i = 0;
    const STEP = 45;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              i++;
              return frag.append(' ');
            }
            const w = document.createElement('span');
            w.className = 'tw-w';
            w.setAttribute('aria-hidden', 'true');
            [...part].forEach((c) => {
              const ch = document.createElement('span');
              ch.className = 'tw-c';
              ch.style.setProperty('--i', i++);
              ch.textContent = c;
              w.append(ch);
            });
            frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) {
          const start = i;
          walk(n);
          // жовта плашка «малюється» блоками, коли надрукувались її слова
          if (n.classList.contains('acc')) {
            n.style.setProperty('--acc-d', `${start * STEP + 200}ms`);
            n.style.setProperty('--acc-len', `${(i - start) * STEP}ms`);
          }
        }
      });
    };
    walk(h1);
    const caret = document.createElement('span');
    caret.className = 'tw-caret';
    caret.setAttribute('aria-hidden', 'true');
    h1.append(caret);
    heroCopy?.style.setProperty('--tw-end', `${i * STEP + 350}ms`);
    h1.classList.add('tw-ready');
  }

  // Заголовки секцій і підписи друкуються по літерах, коли з'являються на екрані
  document.querySelectorAll('.h2, .final-h, .tag').forEach((el) => {
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              i++;
              return frag.append(' ');
            }
            const w = document.createElement('span');
            w.className = 'tw-w';
            w.setAttribute('aria-hidden', 'true');
            [...part].forEach((c) => {
              const ch = document.createElement('span');
              ch.className = 'tw-c';
              ch.style.setProperty('--i', i++);
              ch.textContent = c;
              w.append(ch);
            });
            frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    el.classList.add('fx-split', 'tw-scroll');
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
          setTimeout(() => el.classList.remove('rv'), 1000 + d * 130);
        }
      }),
    { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
  );
  document.querySelectorAll('.rv, .fx-split, .timeline, .word').forEach((el) => io.observe(el));

})();
