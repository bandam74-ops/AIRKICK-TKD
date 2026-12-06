// AK 인터랙션 — 출석 · AK 포인트 · 청소 · 운행 · 단원 프로필
// 데이터는 이 브라우저(localStorage)에만 저장되는 시연용입니다.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('ak.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ak.' + k, JSON.stringify(v)); } catch (e) { } }
  };
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = ymd(new Date());
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const toast = msg => {
    let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2200);
  };

  // ---------- 수련생 데이터 ----------
  const seed = () => [
    { id: 1, name: '예시 수련생 A', cls: '초등A', days: [1, 3, 5], points: 120, log: [], att: {} },
    { id: 2, name: '예시 수련생 B', cls: '초등B', days: [1, 2, 3, 4, 5], points: 540, log: [], att: {} },
    { id: 3, name: '예시 수련생 C', cls: '중고등', days: [2, 4], points: 1320, log: [], att: {} },
    { id: 4, name: '예시 수련생 D', cls: '선수단', days: [1, 2, 3, 4, 5], points: 2450, log: [], att: {} },
    { id: 5, name: '예시 수련생 E', cls: '시범단', days: [1, 3, 5], points: 60, log: [], att: {} }
  ];
  let students = store.get('students', null) || seed();
  const save = () => { store.set('students', students); document.dispatchEvent(new Event('ak:update')); };
  const byId = id => students.find(s => s.id === +id);
  const addPoints = (s, pt, label) => { s.points += pt; s.log.unshift({ d: new Date().toISOString(), label, pt }); };

  // student <select>s
  const fillSelects = () => $$('select[data-students]').forEach(sel => {
    const v = sel.value;
    sel.innerHTML = '<option value="">수련생 선택</option>' + students.map(s => `<option value="${s.id}">${esc(s.name)} · ${esc(s.cls)}</option>`).join('');
    if (v && byId(v)) sel.value = v;
  });
  fillSelects();
  document.addEventListener('ak:update', fillSelects);

  const tierBadge = p => { const t = AK.tierOf(p); return `<span class="tier" style="--c:${t.color}">${t.name}</span>`; };

  // ---------- 수련생: 직접 출석 체크 ----------
  const selfBox = $('#self-checkin');
  if (selfBox) {
    const sel = $('select', selfBox), btn = $('button.checkin', selfBox), out = $('.checkin-result', selfBox);
    const render = () => {
      const s = byId(sel.value);
      if (!s) { out.innerHTML = '<p class="muted">이름을 선택하면 오늘 출석 상태와 AK 포인트가 표시됩니다.</p>'; btn.disabled = true; return; }
      const st = s.att[today];
      btn.disabled = !!st;
      btn.textContent = st ? '오늘 출석 완료' : '출석 체크';
      out.innerHTML = `<div class="score">
        <div class="pt"><span>오늘</span><b>${st ? (st === 'late' ? '출석(18시 이후)' : '출석') : '미출석'}</b></div>
        <div class="pt plus"><span>AK 포인트</span><b>${s.points.toLocaleString()}</b></div>
        <div class="pt"><span>등급</span><b>${tierBadge(s.points)}</b></div></div>`;
    };
    sel.addEventListener('change', render);
    btn.addEventListener('click', () => {
      const s = byId(sel.value); if (!s || s.att[today]) return;
      const late = new Date().getHours() >= 18;
      s.att[today] = late ? 'late' : 'in';
      addPoints(s, late ? -5 : 5, late ? '18시 이후 출석' : '출석');
      save(); render();
      toast(late ? '출석 완료 · 18시 이후 출석으로 AK 포인트 -5' : '출석 완료 · AK 포인트 +5');
    });
    document.addEventListener('ak:update', render);
    render();
  }

  // ---------- 지도자: 출석부 ----------
  const roll = $('#roll');
  if (roll) {
    let cur = null, view = new Date();
    const summary = $('#roll-summary'), list = $('#roll-list'), detail = $('#roll-detail');
    const scheduledToday = s => s.days.includes(new Date().getDay());
    const render = () => {
      const present = students.filter(s => s.att[today]).length;
      summary.innerHTML = `<div class="pt"><span>총원</span><b>${students.length}</b></div>
        <div class="pt plus"><span>현재 출석</span><b>${present}</b></div>
        <div class="pt minus"><span>결석 (오늘 수업 대상)</span><b>${students.filter(s => !s.att[today] && scheduledToday(s)).length}</b></div>`;
      list.innerHTML = students.map(s => {
        const st = s.att[today];
        return `<li class="${cur === s.id ? 'on' : ''}" data-id="${s.id}">
          <span class="nm">${esc(s.name)}<small>${esc(s.cls)} · ${s.days.map(d => DOW[d]).join('')}</small></span>
          <span class="st ${st ? 'ok' : ''}">${st ? (st === 'late' ? '출석(지각)' : '출석') : '미출석'}</span>
          ${st ? `<button class="mini" data-cancel="${s.id}">취소</button>` : `<button class="mini" data-mark="${s.id}">출석</button>`}
        </li>`;
      }).join('');
      renderDetail();
    };
    const renderDetail = () => {
      const s = byId(cur);
      if (!s) { detail.innerHTML = '<p class="muted pad">왼쪽 명단에서 수련생을 클릭하면 월간 출석표가 열립니다.</p>'; return; }
      const y = view.getFullYear(), m = view.getMonth();
      const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
      let cells = DOW.map(d => `<div class="dow">${d}</div>`).join('');
      for (let i = 0; i < first; i++) cells += '<div class="d empty"></div>';
      let cnt = 0, plan = 0;
      for (let d = 1; d <= days; d++) {
        const key = `${y}-${pad(m + 1)}-${pad(d)}`, dow = (first + d - 1) % 7;
        const sched = s.days.includes(dow), st = s.att[key];
        if (sched) plan++; if (st) cnt++;
        cells += `<div class="d${sched ? ' sched' : ''}${st ? ' att' : ''}${key === today ? ' today' : ''}"><b>${d}</b>${st ? `<span class="ev">${st === 'late' ? '지각' : '출석'}</span>` : ''}</div>`;
      }
      detail.innerHTML = `<div class="cal-head"><button class="mini" data-mv="-1">‹</button><strong>${esc(s.name)} · ${y}. ${pad(m + 1)}</strong><button class="mini" data-mv="1">›</button></div>
        <p class="muted" style="margin:0 0 10px;font-size:13px">수업 요일 <span class="key sched"></span> · 출석 <span class="key att"></span> · 이번 달 ${cnt} / ${plan}회</p>
        <div class="cal att-cal">${cells}</div>`;
    };
    roll.addEventListener('click', e => {
      const t = e.target;
      if (t.dataset.mark) { const s = byId(t.dataset.mark); s.att[today] = new Date().getHours() >= 18 ? 'late' : 'in'; addPoints(s, s.att[today] === 'late' ? -5 : 5, '출석 (지도자 입력)'); save(); return; }
      if (t.dataset.cancel) {
        const s = byId(t.dataset.cancel); const was = s.att[today]; delete s.att[today];
        addPoints(s, was === 'late' ? 5 : -5, '출석 취소 (지도자 확인)'); save(); return;
      }
      if (t.dataset.mv) { view = new Date(view.getFullYear(), view.getMonth() + +t.dataset.mv, 1); renderDetail(); return; }
      const li = t.closest('li[data-id]'); if (li) { cur = +li.dataset.id; view = new Date(); render(); }
    });
    // 신규 등록
    const form = $('#new-student');
    form && form.addEventListener('submit', e => {
      e.preventDefault();
      const name = form.elements.name.value.trim(); if (!name) return toast('이름을 입력하세요');
      const days = $$('input[name=day]:checked', form).map(i => +i.value);
      if (!days.length) return toast('수업 요일을 하나 이상 선택하세요');
      const s = { id: Date.now(), name, cls: form.elements.cls.value || '미지정', days, points: 0, log: [], att: {},
        birth: form.elements.birth.value, school: form.elements.school.value };
      students.push(s); cur = s.id; form.reset(); save(); toast(`${name} 등록 완료 · 주 ${days.length}회`);
    });
    document.addEventListener('ak:update', render);
    render();
  }

  // ---------- 상벌 포인트 계산기 ----------
  const calc = $('#point-calc');
  if (calc) {
    const sel = $('select', calc), totalBox = $('.pc-total', calc), logBox = $('.pc-log', calc), pick = $('.pc-pick', calc);
    let mode = 'merits';
    const lock = $('#leader-lock');
    const isLeader = () => !lock || lock.checked;
    const render = () => {
      const s = byId(sel.value);
      totalBox.innerHTML = s ? `<span>현재 총점</span><b>${s.points.toLocaleString()}</b>${tierBadge(s.points)}` : '<span>현재 총점</span><b>—</b>';
      logBox.innerHTML = s && s.log.length ? s.log.slice(0, 12).map(l =>
        `<li><span>${esc(l.label)}</span><em>${new Date(l.d).toLocaleDateString('ko-KR')}</em><b class="${l.pt < 0 ? 'neg' : 'pos'}">${l.pt > 0 ? '+' : ''}${l.pt}</b></li>`).join('')
        : '<li class="muted">기록이 없습니다.</li>';
      const data = AK[mode];
      pick.innerHTML = Object.keys(data).map(cat => `<details ${cat === Object.keys(data)[0] ? 'open' : ''}><summary>${cat}<small>${data[cat].length}항목</small></summary><ul>` +
        data[cat].map(([label, pt], i) => `<li><button class="pc-item" data-cat="${cat}" data-i="${i}" ${typeof pt !== 'number' ? 'disabled' : ''}>
          <span>${esc(label)}</span><b class="${typeof pt === 'number' && pt < 0 ? 'neg' : 'pos'}">${typeof pt === 'number' ? (pt > 0 ? '+' : '') + pt : pt}</b></button></li>`).join('') + '</ul></details>').join('');
      calc.classList.toggle('locked', !isLeader());
    };
    $$('.pc-mode button', calc).forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mode; $$('.pc-mode button', calc).forEach(x => x.classList.toggle('active', x === b)); render();
    }));
    pick.addEventListener('click', e => {
      const b = e.target.closest('.pc-item'); if (!b) return;
      if (!isLeader()) return toast('지도자 전용 입력입니다');
      const s = byId(sel.value); if (!s) return toast('먼저 수련생을 선택하세요');
      const [label, pt] = AK[mode][b.dataset.cat][b.dataset.i];
      addPoints(s, pt, `[${b.dataset.cat}] ${label}`); save(); toast(`${s.name} ${pt > 0 ? '+' : ''}${pt}점`);
    });
    const custom = $('.pc-custom', calc);
    custom && custom.addEventListener('submit', e => {
      e.preventDefault(); if (!isLeader()) return toast('지도자 전용 입력입니다');
      const s = byId(sel.value); if (!s) return toast('먼저 수련생을 선택하세요');
      const pt = parseInt(custom.elements.pt.value, 10); if (!pt) return;
      addPoints(s, pt, custom.elements.reason.value || '직접 입력'); custom.reset(); save();
    });
    sel.addEventListener('change', render); lock && lock.addEventListener('change', render);
    document.addEventListener('ak:update', render);
    render();
  }

  // ---------- 개인 데이터 카드 (선택 시 이름 채우기) ----------
  const prof = $('#profile-form');
  if (prof) {
    const sel = $('select[data-students]', prof);
    sel.addEventListener('change', () => {
      const s = byId(sel.value); if (!s) return;
      prof.elements.pname.value = s.name; if (s.birth) prof.elements.pbirth.value = s.birth; if (s.school) prof.elements.pschool.value = s.school;
      const box = $('.pf-points', prof); if (box) box.innerHTML = `${s.points.toLocaleString()}점 ${tierBadge(s.points)}`;
    });
  }

  // ---------- 랭킹 / 명예의 전당 ----------
  $$('[data-ranking]').forEach(box => {
    const render = () => {
      const n = +box.dataset.ranking || 10;
      const list = [...students].sort((a, b) => b.points - a.points).slice(0, n);
      box.innerHTML = list.map((s, i) => `<li class="r${i + 1}"><span class="rk">${i + 1}</span><span class="nm">${esc(s.name)}<small>${esc(s.cls)}</small></span>${tierBadge(s.points)}<b>${s.points.toLocaleString()}</b></li>`).join('');
    };
    document.addEventListener('ak:update', render); render();
  });

  // tiers table
  $$('[data-tiers]').forEach(box => {
    box.innerHTML = AK.tiers.map((t, i) => {
      const next = AK.tiers[i + 1];
      return `<div class="tier-card" style="--c:${t.color}"><i></i><b>${t.name}</b><span>${t.min.toLocaleString()}${next ? ' ~ ' + (next.min - 1).toLocaleString() : ' 이상'}</span></div>`;
    }).join('');
  });

  // ---------- 운행: 수업 시작 시간 → 정류장 시간 자동 계산 ----------
  const route = $('#route-elementary');
  if (route) {
    const input = $('input[type=time]', route), body = $('tbody', route);
    const render = () => {
      const [h, m] = (input.value || '16:00').split(':').map(Number);
      body.innerHTML = AK.routes.elementary.stops.map(([name, before], i) => {
        const t = new Date(2000, 0, 1, h, m - before);
        return `<tr><td class="c">${i + 1 === AK.routes.elementary.stops.length ? '🏁' : i + 1}</td><td>${esc(name)}</td><td class="c">${before ? `수업 ${before}분 전` : '수업 시작'}</td><td class="c"><b>${pad(t.getHours())}:${pad(t.getMinutes())}</b></td></tr>`;
      }).join('');
    };
    input.addEventListener('input', render); render();
  }

  // ---------- 청소 매뉴얼 ----------
  const clean = $('#cleaning');
  if (clean) {
    let parts = store.get('cleaning', null) || AK.cleaning.map(([name, n, loc]) => ({ name, loc, people: Array(n).fill(''), desc: '' }));
    const body = $('.cl-list', clean);
    const saveC = () => store.set('cleaning', parts);
    const render = () => {
      body.innerHTML = parts.map((p, i) => `<div class="cl-item" data-i="${i}">
        <div class="cl-top"><span class="cl-no">${pad(i + 1)}</span>
          <input class="cl-name" value="${esc(p.name)}" data-f="name">
          <span class="cl-loc">📍 <input value="${esc(p.loc)}" data-f="loc" placeholder="위치"></span>
          <span class="cl-count">${p.people.length}명</span>
          <button class="mini" data-act="del" title="파트 삭제">✕</button></div>
        <div class="cl-people">${p.people.map((n, j) => `<span class="slot"><input value="${esc(n)}" data-j="${j}" placeholder="담당자 ${j + 1}"><button data-act="rm" data-j="${j}" title="인원 삭제">−</button></span>`).join('')}
          <button class="mini add" data-act="add">+ 인원</button></div>
        <div class="cl-desc"><input value="${esc(p.desc || '')}" data-f="desc" placeholder="청소 내용 · 방법 (예: 매트 틈까지 빗자루로 쓸기)">
          <label class="mini photo">📷 사진<input type="file" accept="image/*" hidden data-act="photo"></label></div>
        ${p.photo ? `<img class="cl-photo" src="${p.photo}" alt="${esc(p.name)} 위치 사진">` : ''}
      </div>`).join('');
      $('.cl-total', clean).textContent = `${parts.length}개 파트 · 총 ${parts.reduce((a, p) => a + p.people.length, 0)}명`;
    };
    body.addEventListener('input', e => {
      const it = e.target.closest('.cl-item'); if (!it) return; const p = parts[it.dataset.i];
      if (e.target.dataset.f) p[e.target.dataset.f] = e.target.value;
      else if (e.target.dataset.j !== undefined) p.people[e.target.dataset.j] = e.target.value;
      saveC();
    });
    body.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b || b.dataset.act === 'photo') return;
      const p = parts[b.closest('.cl-item').dataset.i];
      if (b.dataset.act === 'add') p.people.push('');
      if (b.dataset.act === 'rm') p.people.splice(b.dataset.j, 1);
      if (b.dataset.act === 'del') { if (!confirm(`'${p.name}' 파트를 삭제할까요?`)) return; parts.splice(parts.indexOf(p), 1); }
      saveC(); render();
    });
    body.addEventListener('change', e => {
      if (e.target.dataset.act !== 'photo' || !e.target.files[0]) return;
      const p = parts[e.target.closest('.cl-item').dataset.i];
      const img = new Image(), r = new FileReader();
      r.onload = () => { img.onload = () => { // 축소 저장
        const c = document.createElement('canvas'), k = Math.min(1, 480 / img.width);
        c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        p.photo = c.toDataURL('image/jpeg', .7); saveC(); render(); }; img.src = r.result; };
      r.readAsDataURL(e.target.files[0]);
    });
    $('.cl-add', clean).addEventListener('click', () => { parts.push({ name: '새 파트', loc: '', people: [''], desc: '' }); saveC(); render(); });
    $('.cl-reset', clean).addEventListener('click', () => { if (!confirm('기본 청소 배분으로 되돌릴까요?')) return; localStorage.removeItem('ak.cleaning'); parts = AK.cleaning.map(([name, n, loc]) => ({ name, loc, people: Array(n).fill(''), desc: '' })); render(); });
    render();
  }

  // ---------- 시범단 단원 프로필 모달 ----------
  const modal = $('#member-modal');
  if (modal) {
    $$('[data-member]').forEach(card => card.addEventListener('click', () => {
      const m = JSON.parse(card.dataset.member);
      $('.mm-body', modal).innerHTML = `
        <div class="mm-head"><div class="mm-ph">${m.photo ? `<img src="${m.photo}" alt="">` : 'PHOTO'}</div>
          <div><div class="mm-badges">${(m.badges || []).map(b => `<span class="badge-mark ${b === '국가대표' ? 'nat' : b === '아이돌' ? 'idol' : ''}">${b}</span>`).join('')}</div>
          <h3>${esc(m.name)}</h3><p class="mm-slogan">“${esc(m.slogan)}”</p>
          ${m.sns ? `<a class="chip" target="_blank" rel="noopener" href="https://instagram.com/${m.sns.replace('@', '')}">${esc(m.sns)}</a>` : ''}</div></div>
        <div class="mm-video">▶ 개인 하이라이트 영상<small>영상 링크를 연결하세요</small></div>
        ${['경력', '수상', '활동'].map(k => m[k] && m[k].length ? `<h4>${k}</h4><ul class="mm-list">${m[k].map(x => `<li><span class="mm-thumb">사진</span>${esc(x)}</li>`).join('')}</ul>` : '').join('')}`;
      modal.showModal();
    }));
    modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('.mm-close')) modal.close(); });
  }

  // ---------- 규칙 표 (상점 / 벌점) ----------
  $$('[data-rule-table]').forEach(tbl => {
    const data = AK[tbl.dataset.ruleTable];
    tbl.innerHTML = `<thead><tr><th>항목</th><th>내용</th><th>${tbl.dataset.ruleTable === 'merits' ? '상점' : '감점'}</th></tr></thead><tbody>` +
      Object.keys(data).map(cat => data[cat].map(([label, pt], i) =>
        `<tr>${i === 0 ? `<td class="cat" rowspan="${data[cat].length}">${cat}</td>` : ''}<td>${esc(label)}</td>` +
        `<td class="pt ${typeof pt === 'number' ? (pt < 0 ? 'neg' : 'pos') : 'txt'}">${typeof pt === 'number' ? (pt > 0 ? '+' : '') + pt : pt}</td></tr>`).join('')).join('') + '</tbody>';
  });

  // ---------- AK 포인트 스탬프 ----------
  const STAMPS = [
    { k: 'run', name: '러닝 5km', unit: '1회 = 스탬프 1개', goal: 5, pt: 100 },
    { k: 'good', name: '도장 내 선행', unit: '지도진 확인 1건 = 스탬프 1개', goal: 5, pt: 50 },
    { k: 'att', name: '출석', unit: '정규 훈련 1회 = 스탬프 1개', goal: 10, pt: 100 }
  ];
  $$('.stamp-grid').forEach(grid => {
    const card = grid.closest('.form-card'), sel = $('select[data-students]', card), total = $('.st-total', card);
    const ro = grid.hasAttribute('data-readonly');
    const render = () => {
      const s = byId(sel.value);
      total.innerHTML = s ? `<span>AK 포인트</span><b>${s.points.toLocaleString()}</b>${tierBadge(s.points)}` : '<span>AK 포인트</span><b>—</b>';
      const st = (s && s.stamps) || {};
      grid.innerHTML = STAMPS.map(a => {
        const n = st[a.k] || 0, done = (s && s.stampDone && s.stampDone[a.k]) || 0;
        let cells = ''; for (let i = 0; i < a.goal; i++) cells += `<button class="stamp${i < n ? ' on' : ''}" data-k="${a.k}" data-i="${i}" ${ro || !s ? 'disabled' : ''} aria-label="${a.name} ${i + 1}번째 칸">${i < n ? 'AK' : i + 1}</button>`;
        return `<div class="stamp-card"><header><b>${a.name}</b><span>${a.unit}</span></header>
          <div class="stamp-cells" style="--n:${Math.min(a.goal, 5)}">${cells}</div>
          <footer><span>${n} / ${a.goal}</span><em>${a.goal}개 달성 → +${a.pt} AK</em>${done ? `<small>달성 ${done}회</small>` : ''}</footer></div>`;
      }).join('');
    };
    grid.addEventListener('click', e => {
      const b = e.target.closest('.stamp'); if (!b || ro) return;
      const s = byId(sel.value); if (!s) return toast('먼저 수련생을 선택하세요');
      const a = STAMPS.find(x => x.k === b.dataset.k), i = +b.dataset.i;
      s.stamps = s.stamps || {}; s.stampDone = s.stampDone || {};
      const n = s.stamps[a.k] || 0;
      if (i === n - 1) { s.stamps[a.k] = n - 1; save(); return toast(`${a.name} 스탬프 1개 취소`); }
      if (i !== n) return toast('스탬프는 순서대로 찍어 주세요');
      if (n + 1 >= a.goal) {
        s.stamps[a.k] = 0; s.stampDone[a.k] = (s.stampDone[a.k] || 0) + 1;
        addPoints(s, a.pt, `[스탬프] ${a.name} ${a.goal}개 달성`); save();
        toast(`${s.name} ${a.name} 목표 달성! +${a.pt} AK`);
      } else { s.stamps[a.k] = n + 1; save(); toast(`${a.name} 스탬프 ${n + 1} / ${a.goal}`); }
    });
    sel.addEventListener('change', render);
    document.addEventListener('ak:update', render);
    render();
  });

  // reset demo data
  $$('[data-reset-demo]').forEach(b => b.addEventListener('click', () => {
    if (!confirm('시연용 수련생 데이터를 초기화할까요?')) return;
    students = seed(); save(); toast('초기화되었습니다');
  }));
})();
