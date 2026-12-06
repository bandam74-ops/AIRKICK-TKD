// AIR KICK — shared interactions
(function () {
  const nav = document.querySelector('.nav');
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');

  if (nav && !nav.classList.contains('solid')) {
    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  if (toggle) {
    toggle.addEventListener('click', () => links.classList.toggle('open'));
    links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => links.classList.remove('open')));
  }

  // reveal on scroll
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // active nav by section (home page only)
  const sections = document.querySelectorAll('section[data-nav]');
  if (sections.length) {
    const navIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const id = e.target.dataset.nav;
          links.querySelectorAll('a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => navIO.observe(s));
  }

  // sub-page tabs (supports #hash deep links)
  const tabBtns = document.querySelectorAll('.side-tabs button');
  if (tabBtns.length) {
    const show = id => {
      tabBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === id));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === id));
      // embedded track sites load only when their tab is opened
      document.querySelectorAll('#' + id + ' iframe[data-src]:not([src])').forEach(f => { f.src = f.dataset.src; });
    };
    document.querySelectorAll('.frame-nav').forEach(nav => nav.addEventListener('click', e => {
      const b = e.target.closest('button[data-src]'); if (!b) return;
      nav.querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
      document.getElementById(nav.dataset.frame).src = b.dataset.src;
    }));
    tabBtns.forEach(b => b.addEventListener('click', () => {
      show(b.dataset.tab);
      history.replaceState(null, '', '#' + b.dataset.tab);
      const top = document.querySelector('.sub-wrap').getBoundingClientRect().top + window.scrollY - 80;
      if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
    }));
    const fromHash = () => { const h = location.hash.slice(1); show(h && document.getElementById(h) ? h : tabBtns[0].dataset.tab); };
    fromHash();
    window.addEventListener('hashchange', fromHash);
  }

  // segmented controls
  document.querySelectorAll('.seg').forEach(seg => {
    seg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      seg.querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
      const target = seg.dataset.target;
      if (target) document.querySelectorAll('[data-seg="' + target + '"]').forEach(p => p.hidden = p.dataset.val !== b.dataset.val);
    }));
  });

  // toast for demo "save" buttons (form submission is not wired up yet)
  const toast = document.createElement('div');
  toast.className = 'toast';
  document.body.appendChild(toast);
  document.querySelectorAll('[data-save]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    const req = b.dataset.require && document.querySelector(b.dataset.require);
    toast.textContent = req && !req.checked ? '개인정보 수집 · 이용에 동의해 주세요.' : '작성 양식 미리보기입니다 — 저장 기능은 준비 중입니다.';
    toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.remove('show'), 2400);
  }));

  // calendar builder: <div class="cal" data-year="2026" data-month="12"></div>
  document.querySelectorAll('.cal[data-year]').forEach(cal => {
    const y = +cal.dataset.year, m = +cal.dataset.month - 1;
    const events = JSON.parse(cal.dataset.events || '{}');
    let html = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(d => `<div class="dow">${d}</div>`).join('');
    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    for (let i = 0; i < first; i++) html += '<div class="d empty"></div>';
    for (let d = 1; d <= days; d++) {
      const dow = (first + d - 1) % 7;
      const ev = (events[d] || []).map(e => `<span class="ev${e.startsWith('!') ? ' r' : ''}">${e.replace(/^!/, '')}</span>`).join('');
      html += `<div class="d${dow === 0 ? ' sun' : dow === 6 ? ' sat' : ''}"><b>${d}</b>${ev}</div>`;
    }
    cal.innerHTML = html;
  });
})();
