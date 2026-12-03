(() => {
  // 自动清理旧版 ClassFlow 残留在浏览器里的离线 Service Worker 和缓存，避免拦截 iframe / 页面
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      if (!regs.length) return;
      const hadController = !!navigator.serviceWorker.controller;
      Promise.all(regs.map((r) => r.unregister()))
        .then(() => ('caches' in window ? caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))) : null))
        .then(() => {
          if (hadController && !sessionStorage.getItem('study:sw-purged')) {
            sessionStorage.setItem('study:sw-purged', '1');
            location.reload();
          }
        });
    }).catch(() => {});
  }

  const CFG = window.STUDY_CONFIG || { site: {}, exams: [], subjects: [] };
  const ALL_ITEMS = Array.isArray(window.STUDY_CATALOG) ? window.STUDY_CATALOG : [];
  const EXAMS = Array.isArray(CFG.exams) ? CFG.exams : [];
  const SUBJECTS = Array.isArray(CFG.subjects) ? CFG.subjects : [];
  const SUBJ_MAP = Object.fromEntries(SUBJECTS.map((s) => [s.id, s]));
  const EXAM_MAP = Object.fromEntries(EXAMS.map((e) => [e.id, e]));

  const $ = (id) => document.getElementById(id);
  const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[c]));

  // ---------- Storage ----------
  const loadSet = (k) => {
    try {
      const parsed = JSON.parse(localStorage.getItem(k) || '[]');
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  };
  const saveSet = (k, set) => {
    try {
      localStorage.setItem(k, JSON.stringify([...set]));
    } catch {
      /* private browsing */
    }
  };
  const loadStr = (k) => {
    try {
      return localStorage.getItem(k) || '';
    } catch {
      return '';
    }
  };
  const saveStr = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* private browsing */
    }
  };

  let fav = loadSet('study:fav');
  let done = loadSet('study:done');
  let mySubjects = loadSet('study:my-subjects'); // empty means show all
  let siteStats = null;

  // Drop stale subject IDs no longer in config
  for (const id of [...mySubjects]) {
    if (!SUBJ_MAP[id]) mySubjects.delete(id);
  }

  // ---------- Time & Urgency Helpers ----------
  const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const formatMD = (d) => `${d.getMonth() + 1}月${d.getDate()}日`;
  const formatTime = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

  function calcExamStatus(iso) {
    if (!iso) {
      return {
        unset: true,
        over: false,
        ms: Number.POSITIVE_INFINITY,
        days: Number.POSITIVE_INFINITY,
        num: '—',
        unit: '',
        dateLabel: '待定时间',
        relLabel: '时间待定',
        urgency: 'calm',
        sfx: '📌 时间待更新',
      };
    }
    const exam = new Date(iso);
    if (Number.isNaN(exam.getTime())) return calcExamStatus('');
    const now = new Date();
    const ms = exam - now;
    const diffDays = Math.round((dayStart(exam) - dayStart(now)) / 864e5);
    const dateLabel = `${formatMD(exam)} ${WEEK[exam.getDay()]} · ${formatTime(exam)}`;

    if (ms <= 0) {
      return {
        unset: false,
        over: true,
        ms,
        days: diffDays,
        num: formatMD(exam),
        unit: '',
        dateLabel,
        relLabel: '已考完',
        urgency: 'over',
        sfx: '🏆 本期已通关',
      };
    }

    const relLabel =
      diffDays === 0 ? '今天开考' :
      diffDays === 1 ? '明天开考' :
      diffDays === 2 ? '后天开考' :
      `${formatMD(exam)} ${WEEK[exam.getDay()]}`;

    if (ms <= 48 * 36e5) {
      const hours = Math.floor(ms / 36e5);
      const mins = Math.floor(ms / 6e4) % 60;
      return {
        unset: false,
        over: false,
        ms,
        days: diffDays,
        num: String(hours),
        unit: '小时',
        subUnit: `${mins} 分`,
        dateLabel,
        relLabel,
        urgency: 'critical',
        sfx: diffDays === 0 ? '🔥 今日决战！' : '🔥 终极倒计时！',
      };
    }

    const urgency = diffDays <= 7 ? 'urgent' : diffDays <= 18 ? 'soon' : 'calm';
    const sfx =
      diffDays <= 3 ? `🔥 决战倒计时 ${diffDays} 天！` :
      diffDays <= 7 ? `⚡ 紧急雷达 · 剩 ${diffDays} 天` :
      diffDays <= 21 ? `🎯 冲刺蓄力 · 剩 ${diffDays} 天` :
      `📅 提前布局 · 剩 ${diffDays} 天`;

    return {
      unset: false,
      over: false,
      ms,
      days: diffDays,
      num: String(diffDays),
      unit: '天',
      subUnit: '',
      dateLabel,
      relLabel,
      urgency,
      sfx,
    };
  }

  function pickInitialExam() {
    const saved = loadStr('study:exam');
    if (saved && EXAM_MAP[saved]) return saved;
    if (!EXAMS.length) return '';
    // Pick earliest exam with an upcoming subject
    let best = EXAMS[0].id;
    let bestMs = Number.POSITIVE_INFINITY;
    for (const ex of EXAMS) {
      for (const s of SUBJECTS) {
        const st = calcExamStatus(s.exams?.[ex.id]);
        if (!st.over && !st.unset && st.ms < bestMs) {
          bestMs = st.ms;
          best = ex.id;
        }
      }
    }
    return best;
  }

  // ---------- App State ----------
  let activeExam = pickInitialExam();
  let subjectFilter = 'all';
  let quickFilter = 'all'; // all | essential | html | pdf | link | fav | todo
  let query = '';
  let lastFilteredIds = [];

  function visibleSubjects() {
    if (!mySubjects.size || SUBJECTS.length <= 1) return SUBJECTS;
    const filtered = SUBJECTS.filter((s) => mySubjects.has(s.id));
    return filtered.length ? filtered : SUBJECTS;
  }

  function sortedSubjectsForExam(examId, list = visibleSubjects()) {
    return [...list].sort((a, b) => {
      const sa = calcExamStatus(a.exams?.[examId]);
      const sb = calcExamStatus(b.exams?.[examId]);
      if (sa.over !== sb.over) return sa.over ? 1 : -1;
      if (sa.unset !== sb.unset) return sa.unset ? 1 : -1;
      return sa.ms - sb.ms;
    });
  }

  function materialsInSeason(examId = activeExam) {
    const allowed = new Set(visibleSubjects().map((s) => s.id));
    return ALL_ITEMS.filter((m) => {
      if (allowed.size && SUBJ_MAP[m.subject] && !allowed.has(m.subject)) return false;
      if (!examId) return true;
      if (!Array.isArray(m.exams) || !m.exams.length) return true;
      return m.exams.includes(examId);
    });
  }

  function matchItem(m, q) {
    if (!q) return { ok: true };
    const needle = q.toLowerCase();
    if (String(m.title || '').toLowerCase().includes(needle)) return { ok: true, where: 'title' };
    const secHit = (m.sections || []).find((s) => String(s.title || '').toLowerCase().includes(needle));
    if (secHit) return { ok: true, where: 'section', hit: secHit.title, anchor: secHit.id };
    const tagHit = (m.tags || []).find((t) => String(t).toLowerCase().includes(needle));
    if (tagHit) return { ok: true, where: 'tag', hit: tagHit };
    const text = String(m.searchText || m.summary || '');
    const idx = text.toLowerCase().indexOf(needle);
    if (idx >= 0) {
      const start = Math.max(0, idx - 22);
      const end = Math.min(text.length, idx + needle.length + 46);
      const snippet = (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
      return { ok: true, where: 'body', hit: snippet };
    }
    return { ok: false };
  }

  function highlight(text, q) {
    const src = String(text ?? '');
    if (!q) return esc(src);
    const i = src.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return esc(src);
    return (
      esc(src.slice(0, i)) +
      '<mark>' +
      esc(src.slice(i, i + q.length)) +
      '</mark>' +
      esc(src.slice(i + q.length))
    );
  }

  const fileUrl = (p) => String(p || '').split('/').map(encodeURIComponent).join('/');

  function typeLabel(type) {
    if (type === 'pdf') return '📄 PDF 讲义';
    if (type === 'link') return '🔗 外部精选';
    return '🌐 交互网页 HTML';
  }

  function prettyDate(iso) {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00');
    if (Number.isNaN(d.getTime())) return iso;
    return `${d.getMonth() + 1}月${d.getDate()}日整理`;
  }

  // ---------- Render Chrome & Season Switcher ----------
  function renderMasthead() {
    const site = CFG.site || {};
    const curExam = EXAM_MAP[activeExam] || EXAMS[0] || {};
    document.body.dataset.seasonAccent = curExam.accent || 'magenta';

    $('siteIssue').textContent = site.issue || 'ISSUE #01';
    $('siteSub').textContent = site.subtitle || 'PH 考神特刊';
    $('siteTitle').textContent = site.title || '考前大作战！';
    $('siteTagline').textContent = curExam.desc || site.tagline || '';
    $('examTagBadge').textContent = curExam.tag || curExam.name || '复习特刊';
    document.title = `${site.title || '考前大作战！'} · ${curExam.short || '复习特刊'}`;

    // Next urgent alert in ticker
    const ranked = sortedSubjectsForExam(activeExam);
    const nextUp = ranked.find((s) => {
      const st = calcExamStatus(s.exams?.[activeExam]);
      return !st.over && !st.unset;
    });
    if (nextUp) {
      const st = calcExamStatus(nextUp.exams?.[activeExam]);
      const el = $('nextAlert');
      el.hidden = false;
      el.classList.toggle('is-hot', st.urgency === 'critical' || st.urgency === 'urgent');
      el.textContent = `⚡ 最近开考：${nextUp.name} · 剩 ${st.num}${st.unit}`;
    } else {
      $('nextAlert').hidden = true;
    }

    // Show "My Subjects" button whenever 2+ subjects exist
    const msBtn = $('mySubjectsBtn');
    msBtn.hidden = SUBJECTS.length <= 1;
    if (!msBtn.hidden) {
      const activeCount = mySubjects.size;
      msBtn.classList.toggle('is-active', activeCount > 0);
      msBtn.textContent = activeCount > 0
        ? `🎯 我的课表 (${activeCount}/${SUBJECTS.length})`
        : '🎯 筛选我的课表';
    }

    // Exam season switcher buttons
    $('examSwitch').innerHTML = EXAMS.map((ex) => {
      const topSubj = sortedSubjectsForExam(ex.id)[0];
      const st = topSubj ? calcExamStatus(topSubj.exams?.[ex.id]) : null;
      const chip = st && !st.unset
        ? `<span class="sb-days">${st.over ? '已完' : `${st.num}${st.unit}`}</span>`
        : '';
      return `<button class="season-btn" role="tab" type="button" data-exam="${esc(ex.id)}" aria-selected="${ex.id === activeExam}">
        <span>${esc(ex.short || ex.name)}</span>${chip}
      </button>`;
    }).join('');

    $('examSwitch').querySelectorAll('[data-exam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeExam = btn.dataset.exam;
        saveStr('study:exam', activeExam);
        renderAll();
      });
    });
  }

  // ---------- Render Manga Spread Hero ----------
  function renderHero() {
    const subs = sortedSubjectsForExam(activeExam);
    const seasonMats = materialsInSeason(activeExam);
    const curExam = EXAM_MAP[activeExam] || {};

    const doneCount = seasonMats.filter((m) => done.has(m.id)).length;
    const essCount = seasonMats.filter((m) => m.essential).length;
    $('spreadStatus').textContent = `${curExam.name || ''} · 共 ${seasonMats.length} 份资料 · 已搞定 ${doneCount}/${seasonMats.length}`;

    if (!subs.length) {
      $('heroSpread').innerHTML = `<div class="empty-box"><p>还没有配置科目，运行本地工作台 <code>node tools/studio.mjs</code> 添加科目吧。</p></div>`;
      return;
    }

    // MODE 1: Single-Subject Special Cover Spread (epic 3-panel manga layout for Chemistry right now!)
    if (subs.length === 1) {
      const s = subs[0];
      const st = calcExamStatus(s.exams?.[activeExam]);
      const mine = seasonMats.filter((m) => m.subject === s.id);
      const got = mine.filter((m) => done.has(m.id)).length;
      const pct = mine.length ? Math.round((got / mine.length) * 100) : 0;

      // Aggregate real content stats across all materials in this season
      const totals = mine.reduce(
        (acc, m) => {
          acc.sections += m.stats?.sections || (m.heads?.length || 0);
          acc.quizzes += m.stats?.quizzes || 0;
          acc.labs += m.stats?.labs || 0;
          return acc;
        },
        { sections: 0, quizzes: 0, labs: 0 }
      );
      const firstEssential = mine.find((m) => m.essential) || mine[0];

      // Build dual-exam route timeline nodes
      const routeHtml = EXAMS.map((ex, idx) => {
        const est = calcExamStatus(s.exams?.[ex.id]);
        const active = ex.id === activeExam;
        const shortDate = s.exams?.[ex.id] ? formatMD(new Date(s.exams[ex.id])) : '待定';
        const rem = est.over ? '已通关 ✓' : est.unset ? '待设定' : `剩 ${est.num} ${est.unit}`;
        const arrow = idx < EXAMS.length - 1 ? '<div class="route-arrow" aria-hidden="true">➜</div>' : '';
        return `<button class="route-node${active ? ' is-active' : ''}" type="button" data-jump-exam="${esc(ex.id)}">
          <span class="rn-tag">${esc(ex.short || ex.name)}</span>
          <span class="rn-date">${esc(shortDate)}</span>
          <span class="rn-rem">${esc(rem)}</span>
        </button>${arrow}`;
      }).join('');

      const countBlock = st.over
        ? `<div class="boss-count"><span class="boss-num" style="font-size:clamp(46px,6vw,72px)">考完啦</span></div>`
        : `<div class="boss-count">
            <span class="boss-num">${esc(st.num)}</span>
            <span class="boss-unit">${esc(st.unit)}${st.subUnit ? ` ${esc(st.subUnit)}` : ''}</span>
          </div>`;

      $('heroSpread').innerHTML = `
        <div class="spread-solo">
          <article class="manga-boss" data-color="${esc(s.color || 'magenta')}">
            <span class="boss-glyph" aria-hidden="true">${esc(s.glyph || s.code || '')}</span>
            <div class="boss-top">
              <span class="code-tag">${esc(s.code || s.id.toUpperCase())} · SPECIAL ISSUE</span>
              <span class="radar-sfx ${st.urgency === 'urgent' || st.urgency === 'critical' ? 'is-urgent' : st.over ? 'is-over' : ''}">${esc(st.sfx)}</span>
            </div>
            <div class="boss-mid">
              <h2 class="boss-name">${esc(s.name)}</h2>
              <p class="boss-en">${esc(s.en || '')}</p>
              <div class="boss-countdown-row">
                ${countBlock}
                <span class="boss-date-pill">📅 ${esc(st.dateLabel)} · ${esc(curExam.short || '')}</span>
              </div>
            </div>
            <div class="boss-foot">
              <div class="prog-wrap">
                <div class="prog-label">
                  <span>复习通关进度</span>
                  <span>${got} / ${mine.length} 份 (${pct}%)</span>
                </div>
                <div class="prog-bar"><i style="width:${pct}%" data-empty="${pct === 0}"></i></div>
              </div>
              ${firstEssential
                ? `<button class="comic-btn" type="button" data-quick-open="${esc(firstEssential.id)}">⚡ 立即冲刺必背 →</button>`
                : `<a class="comic-btn" href="#deck">看资料库 ↓</a>`}
            </div>
          </article>

          <aside class="side-panel">
            <div class="panel-kicker">
              <span>🗓️ 双考期作战航线</span>
              <small>EXAM TIMELINE</small>
            </div>
            <div class="exam-route">${routeHtml}</div>
            <p class="route-tip">点击节点随时切换考期；月考整理的精华资料会自动复用到期末复习池，备考不走弯路。</p>
          </aside>

          <aside class="side-panel is-cyan">
            <div class="panel-kicker">
              <span>⚡ 本期弹药库总览</span>
              <small>STUDY ARSENAL</small>
            </div>
            <div class="arsenal-grid">
              <div class="stat-cell"><b>${mine.length}</b><span>份资料</span></div>
              <div class="stat-cell"><b>${totals.sections}</b><span>个专题</span></div>
              <div class="stat-cell"><b>${totals.quizzes}</b><span>道自测</span></div>
              <div class="stat-cell"><b>${totals.labs}</b><span>个实验台</span></div>
            </div>
            <div class="arsenal-foot">
              <span class="sfx-badge">🔥 必背精华 ${essCount} 份</span>
              <button class="comic-btn ghost" style="padding:6px 12px;font-size:13px" type="button" id="heroEssBtn">只看必背精华</button>
            </div>
          </aside>
        </div>
      `;

      $('heroSpread').querySelectorAll('[data-jump-exam]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeExam = btn.dataset.jumpExam;
          saveStr('study:exam', activeExam);
          renderAll();
        });
      });
      const qo = $('heroSpread').querySelector('[data-quick-open]');
      if (qo) {
        qo.addEventListener('click', () => openMaterialById(qo.dataset.quickOpen));
      }
      const heb = $('heroEssBtn');
      if (heb) {
        heb.addEventListener('click', () => {
          quickFilter = quickFilter === 'essential' ? 'all' : 'essential';
          renderFilters();
          renderMaterials();
          $('deck').scrollIntoView({ behavior: 'smooth' });
        });
      }
      return;
    }

    // MODE 2: Multi-Subject Urgency Radar Spread (2–12+ subjects)
    const [boss, ...others] = subs;
    const bst = calcExamStatus(boss.exams?.[activeExam]);
    const bossMats = seasonMats.filter((m) => m.subject === boss.id);
    const bossGot = bossMats.filter((m) => done.has(m.id)).length;
    const bossPct = bossMats.length ? Math.round((bossGot / bossMats.length) * 100) : 0;

    const othersHtml = others.map((s) => {
      const st = calcExamStatus(s.exams?.[activeExam]);
      const sm = seasonMats.filter((m) => m.subject === s.id);
      const sg = sm.filter((m) => done.has(m.id)).length;
      const sel = subjectFilter === s.id;
      const numHtml = st.over
        ? '通关'
        : st.unset
          ? '待定'
          : `${esc(st.num)}<small>${esc(st.unit)}${st.subUnit ? ` ${esc(st.subUnit)}` : ''}</small>`;
      return `<button class="mini-panel${sel ? ' is-selected' : ''}${st.over ? ' is-over' : ''}" type="button" data-color="${esc(s.color || 'cobalt')}" data-pick-subj="${esc(s.id)}">
        <div class="mp-top">
          <span class="mp-name">${esc(s.name)}</span>
          <span class="mp-date">${esc(st.relLabel)}</span>
        </div>
        <div class="mp-num">${numHtml}</div>
        <div class="mp-foot">
          <span>${esc(s.code || '')} · ${esc(s.en || '')}</span>
          <span>已复习 ${sg}/${sm.length}</span>
        </div>
      </button>`;
    }).join('');

    $('heroSpread').innerHTML = `
      <div class="spread-multi">
        <article class="manga-boss" data-color="${esc(boss.color || 'magenta')}">
          <span class="boss-glyph" aria-hidden="true">${esc(boss.glyph || boss.code || '')}</span>
          <div class="boss-top">
            <span class="code-tag">🔥 最紧迫 TOP 1 · ${esc(boss.code || '')}</span>
            <span class="radar-sfx ${bst.urgency === 'urgent' || bst.urgency === 'critical' ? 'is-urgent' : bst.over ? 'is-over' : ''}">${esc(bst.sfx)}</span>
          </div>
          <div class="boss-mid">
            <h2 class="boss-name">${esc(boss.name)}</h2>
            <p class="boss-en">${esc(boss.en || '')}</p>
            <div class="boss-countdown-row">
              <div class="boss-count">
                <span class="boss-num">${bst.over ? '通关' : esc(bst.num)}</span>
                ${bst.over ? '' : `<span class="boss-unit">${esc(bst.unit)}${bst.subUnit ? ` ${esc(bst.subUnit)}` : ''}</span>`}
              </div>
              <span class="boss-date-pill">📅 ${esc(bst.dateLabel)}</span>
            </div>
          </div>
          <div class="boss-foot">
            <div class="prog-wrap">
              <div class="prog-label"><span>本季复习进度</span><span>${bossGot}/${bossMats.length} (${bossPct}%)</span></div>
              <div class="prog-bar"><i style="width:${bossPct}%" data-empty="${bossPct === 0}"></i></div>
            </div>
            <button class="comic-btn" type="button" data-pick-subj="${esc(boss.id)}">看 ${esc(boss.name)} 资料 ↓</button>
          </div>
        </article>
        <div class="multi-grid" data-count="${others.length}">${othersHtml}</div>
      </div>
    `;

    $('heroSpread').querySelectorAll('[data-pick-subj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        subjectFilter = subjectFilter === btn.dataset.pickSubj ? 'all' : btn.dataset.pickSubj;
        renderFilters();
        renderMaterials();
        $('deck').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  // ---------- Render Subject Tabs & Quick Filter Chips ----------
  function renderFilters() {
    const subs = visibleSubjects();
    const seasonMats = materialsInSeason(activeExam);

    // Subject Tabs (only shown when 2+ subjects exist)
    const subNav = $('subjectTabs');
    if (subs.length > 1) {
      subNav.hidden = false;
      const items = [
        { id: 'all', name: '全部科目', color: '', count: seasonMats.length },
        ...subs.map((s) => ({
          id: s.id,
          name: s.name,
          color: s.color || 'magenta',
          count: seasonMats.filter((m) => m.subject === s.id).length,
        })),
      ];
      subNav.innerHTML = items
        .map(
          (it) =>
            `<button class="sub-tab" type="button" ${it.color ? `data-color="${esc(it.color)}"` : ''} data-sf="${esc(it.id)}" aria-pressed="${subjectFilter === it.id}">
              ${esc(it.name)}<small>${it.count}</small>
            </button>`
        )
        .join('');
      subNav.querySelectorAll('[data-sf]').forEach((b) => {
        b.addEventListener('click', () => {
          subjectFilter = b.dataset.sf;
          renderFilters();
          renderMaterials();
        });
      });
    } else {
      subNav.hidden = true;
      subjectFilter = 'all';
    }

    // Scoped materials (after subject filter, before quick filter)
    const scoped = seasonMats.filter((m) => subjectFilter === 'all' || m.subject === subjectFilter);
    const presentTypes = new Set(scoped.map((m) => m.type));

    const chips = [
      { id: 'all', label: '全部资料', count: scoped.length, cls: '' },
      { id: 'essential', label: '⚡ 必背精华', count: scoped.filter((m) => m.essential).length, cls: 'is-ess' },
    ];
    if (presentTypes.size > 1) {
      if (presentTypes.has('html')) chips.push({ id: 'html', label: '🌐 交互 HTML', count: scoped.filter((m) => m.type === 'html').length, cls: '' });
      if (presentTypes.has('pdf')) chips.push({ id: 'pdf', label: '📄 PDF 讲义', count: scoped.filter((m) => m.type === 'pdf').length, cls: '' });
      if (presentTypes.has('link')) chips.push({ id: 'link', label: '🔗 外部精选', count: scoped.filter((m) => m.type === 'link').length, cls: '' });
    }
    chips.push(
      { id: 'fav', label: '★ 我的收藏', count: scoped.filter((m) => fav.has(m.id)).length, cls: '' },
      { id: 'todo', label: '○ 还没复习', count: scoped.filter((m) => !done.has(m.id)).length, cls: '' }
    );

    $('filterBar').innerHTML = chips
      .map(
        (c) =>
          `<button class="f-chip ${c.cls}" type="button" data-qf="${c.id}" aria-pressed="${quickFilter === c.id}">
            ${esc(c.label)}<small>${c.count}</small>
          </button>`
      )
      .join('');

    $('filterBar').querySelectorAll('[data-qf]').forEach((b) => {
      b.addEventListener('click', () => {
        quickFilter = b.dataset.qf;
        renderFilters();
        renderMaterials();
      });
    });
  }

  // ---------- Render Manga Material Cards ----------
  function renderMaterials() {
    const seasonMats = materialsInSeason(activeExam);
    const curExam = EXAM_MAP[activeExam] || {};

    const filtered = seasonMats
      .filter((m) => subjectFilter === 'all' || m.subject === subjectFilter)
      .filter((m) => {
        if (quickFilter === 'essential') return !!m.essential;
        if (quickFilter === 'fav') return fav.has(m.id);
        if (quickFilter === 'todo') return !done.has(m.id);
        if (quickFilter === 'html' || quickFilter === 'pdf' || quickFilter === 'link') return m.type === quickFilter;
        return true;
      })
      .map((m) => ({ m, hit: matchItem(m, query) }))
      .filter((x) => x.hit.ok);

    lastFilteredIds = filtered.filter((x) => x.m.type !== 'link').map((x) => x.m.id);

    $('deckCount').textContent = `${filtered.length} 份`;
    $('deckNote').textContent =
      curExam.id === 'final'
        ? '当前展示适用于期末总攻的资料（包含月考篇可复用精华）'
        : `当前展示适用于「${curExam.name || '本期考试'}」的复习资料，点击卡片或章节直达护眼阅读器`;

    const listEl = $('materialList');
    const isSolo = filtered.length === 1;
    listEl.classList.toggle('is-solo', isSolo);

    if (!filtered.length) {
      let msg = '<p>当前筛选条件下没有资料。</p>';
      if (query) {
        msg = `<p>没有搜到「<b>${esc(query)}</b>」，换个章节词或公式关键词试试（比如「电离」「水解」「三行表」「Hess」）。</p>`;
      } else if (quickFilter === 'fav') {
        msg = '<p>还没有收藏资料。点卡片下方的「☆ 收藏」，考前就能在这里一眼找到重点！</p>';
      } else if (quickFilter === 'todo') {
        msg = '<p>🎉 太强了！当前列表里的资料已经全部标记「搞定!!」了！</p>';
      } else if (quickFilter === 'essential') {
        msg = '<p>本期暂时没有标为「⚡ 必背精华」的资料，先切回「全部资料」看看吧。</p>';
      }
      listEl.innerHTML = `<div class="empty-box">${msg}</div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map(({ m, hit }) => {
        const subj = SUBJ_MAP[m.subject] || { name: m.subject, code: m.subject.toUpperCase(), color: 'magenta' };
        const isFav = fav.has(m.id);
        const isDone = done.has(m.id);
        const isLink = m.type === 'link';

        const examBadges = (m.exams || [])
          .map((eid) => EXAM_MAP[eid]?.short || eid)
          .map((txt) => `<span class="ch-exam">${esc(txt)}</span>`)
          .join('');

        // Build stats pills
        const pills = [];
        const ms = siteStats?.materials?.[m.id];
        if (ms && ms.views > 0) {
          const tip = `共 ${ms.readers} 位同学读过，累计打开 ${ms.views} 次${ms.today_views ? `（今日 ${ms.today_views} 次）` : ''}`;
          pills.push(`<span class="stat-pill is-heat" title="${esc(tip)}">🔥 ${ms.readers} 人读过 · ${ms.views} 次</span>`);
        }
        if (m.stats?.sections) pills.push(`<span class="stat-pill">📚 ${m.stats.sections} 个专题</span>`);
        if (m.stats?.quizzes) pills.push(`<span class="stat-pill">✍️ ${m.stats.quizzes} 道自测</span>`);
        if (m.stats?.labs) pills.push(`<span class="stat-pill">🧪 ${m.stats.labs} 个交互实验</span>`);
        if (m.size) pills.push(`<span class="stat-pill is-plain">${esc(m.size)}</span>`);
        if (m.date) pills.push(`<span class="stat-pill is-plain">${esc(prettyDate(m.date))}</span>`);
        if (m.author) pills.push(`<span class="stat-pill is-plain">整理：${esc(m.author)}</span>`);

        const tagsHtml = (m.tags || [])
          .map((t) => `<span class="c-tag"># ${query ? highlight(t, query) : esc(t)}</span>`)
          .join('');

        // Chapter direct-jump portal
        const sections = Array.isArray(m.sections) ? m.sections : [];
        const maxShown = isSolo ? sections.length : 4;
        const shownSecs = sections.slice(0, maxShown);
        const portalHtml =
          !isLink && shownSecs.length
            ? `<div class="portal">
                <div class="portal-hd">
                  <span>🚀 章节直达传送门（点击任意专题直接跳到对应位置）</span>
                  <span>${sections.length} 节</span>
                </div>
                <div class="portal-grid">
                  ${shownSecs
                    .map(
                      (sec, idx) =>
                        `<button class="chap-pill" type="button" data-act="open" data-anchor="${esc(sec.id || '')}">
                          <span class="chap-num">${String(idx + 1).padStart(2, '0')}</span>
                          <span class="chap-txt">${query ? highlight(sec.title, query) : esc(sec.title)}</span>
                        </button>`
                    )
                    .join('')}
                </div>
              </div>`
            : '';

        const hitBanner =
          query && hit.hit
            ? `<p class="c-hit">${hit.where === 'section' ? '🎯 命中章节：' : hit.where === 'tag' ? '🏷️ 命中标签：' : '🔎 命中内容：'}${highlight(hit.hit, query)}</p>`
            : '';

        const primaryCta = isLink
          ? `<a class="comic-btn primary" href="${esc(m.url)}" target="_blank" rel="noopener">前往外链复习 ↗</a>`
          : `<button class="comic-btn primary" type="button" data-act="open">${m.type === 'pdf' ? '打开 PDF 讲义 →' : '开始沉浸复习 →'}</button>`;

        return `<article class="card" data-id="${esc(m.id)}" data-color="${esc(subj.color || 'magenta')}">
          <div class="card-head">
            <div class="ch-left">
              <span class="ch-subj">${esc(subj.code || subj.name)}</span>
              <span class="ch-type">${esc(typeLabel(m.type))}</span>
              ${examBadges}
            </div>
            <div class="ch-right">
              ${m.essential ? '<span class="ess-sticker">⚡ 必背精华!</span>' : ''}
            </div>
          </div>

          <div class="card-body">
            ${isLink
              ? `<a class="c-title-btn" href="${esc(m.url)}" target="_blank" rel="noopener"><h3 class="c-title">${query ? highlight(m.title, query) : esc(m.title)}</h3></a>`
              : `<button class="c-title-btn" type="button" data-act="open"><h3 class="c-title">${query ? highlight(m.title, query) : esc(m.title)}</h3></button>`}
            ${m.summary ? `<p class="c-summary">${esc(m.summary)}</p>` : ''}
            ${hitBanner}
            <div class="c-meta-row">${pills.join('')}${tagsHtml}</div>
            ${portalHtml}
          </div>

          <div class="card-foot">
            ${primaryCta}
            <div class="cf-acts">
              <button class="mini-chip" type="button" data-act="fav" aria-pressed="${isFav}">${isFav ? '★ 已收藏' : '☆ 收藏'}</button>
              <button class="mini-chip" type="button" data-act="done" aria-pressed="${isDone}">${isDone ? '✓ 已搞定' : '标记搞定'}</button>
            </div>
          </div>

          ${isDone ? '<span class="done-stamp" aria-hidden="true">搞定!!</span>' : ''}
        </article>`;
      })
      .join('');
  }

  // ---------- Card Actions ----------
  $('materialList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const card = btn.closest('.card');
    if (!card) return;
    const id = card.dataset.id;
    const act = btn.dataset.act;

    if (act === 'open') {
      openMaterialById(id, btn.dataset.anchor || '');
    } else if (act === 'fav') {
      toggleSet(fav, 'study:fav', id);
      renderAll();
    } else if (act === 'done') {
      const nowDone = toggleSet(done, 'study:done', id);
      renderAll();
      if (nowDone) slamStamp(id);
    }
  });

  function toggleSet(set, key, id) {
    const on = !set.has(id);
    on ? set.add(id) : set.delete(id);
    saveSet(key, set);
    return on;
  }

  function slamStamp(id) {
    const card = [...document.querySelectorAll('.card')].find((c) => c.dataset.id === id);
    if (!card) return;
    card.querySelector('.done-stamp')?.classList.add('slam');
    card.classList.add('shake');
  }

  // ---------- Calm Immersive Reader ----------
  let activeReaderId = '';
  let pendingAnchor = '';

  function openMaterialById(id, anchor = '') {
    const m = ALL_ITEMS.find((x) => x.id === id);
    if (!m) return;
    if (m.type === 'link' && m.url) {
      window.open(m.url, '_blank', 'noopener');
      return;
    }
    const suffix = anchor ? `@@${encodeURIComponent(anchor)}` : '';
    location.hash = 'read/' + encodeURIComponent(id) + suffix;
  }

  function parseRouteHash() {
    const raw = location.hash.replace(/^#/, '');
    if (!raw.startsWith('read/')) return null;
    const rest = raw.slice(5);
    const sepIdx = rest.indexOf('@@');
    if (sepIdx >= 0) {
      return {
        id: decodeURIComponent(rest.slice(0, sepIdx)),
        anchor: decodeURIComponent(rest.slice(sepIdx + 2)),
      };
    }
    return { id: decodeURIComponent(rest), anchor: '' };
  }

  function scrollIframeToAnchor(anchor) {
    if (!anchor) return;
    const frame = $('rFrame');
    let tries = 0;
    const attempt = () => {
      tries += 1;
      try {
        const doc = frame.contentDocument;
        const target = doc && doc.getElementById(anchor);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      } catch {
        return;
      }
      if (tries < 14) setTimeout(attempt, 120);
    };
    setTimeout(attempt, 120);
  }

  function wireIframeHelpers() {
    const frame = $('rFrame');
    try {
      const doc = frame.contentDocument;
      if (!doc) return;
      // Make class-sum's top-left "../index.html" link cleanly exit back to our catalog instead of 404ing
      doc.querySelectorAll('a[href="../index.html"], a[href="./index.html"]').forEach((a) => {
        a.addEventListener('click', (ev) => {
          ev.preventDefault();
          location.hash = '';
        });
      });
    } catch {
      /* cross-origin or pdf */
    }
  }

  $('rFrame').addEventListener('load', () => {
    wireIframeHelpers();
    if (pendingAnchor) {
      const target = pendingAnchor;
      pendingAnchor = '';
      scrollIframeToAnchor(target);
    }
  });

  function updateReaderButtons(id) {
    const isFav = fav.has(id);
    const isDone = done.has(id);
    $('rFav').textContent = isFav ? '★ 已收藏' : '☆ 收藏';
    $('rFav').setAttribute('aria-pressed', isFav);
    $('rDone').textContent = isDone ? '✓ 已搞定' : '标记搞定';
    $('rDone').setAttribute('aria-pressed', isDone);

    const pos = lastFilteredIds.indexOf(id);
    const hasMulti = lastFilteredIds.length > 1 && pos >= 0;
    $('rPrev').hidden = !hasMulti;
    $('rNext').hidden = !hasMulti;
    if (hasMulti) {
      $('rPrev').disabled = pos <= 0;
      $('rNext').disabled = pos >= lastFilteredIds.length - 1;
    }
  }

  function closeTocMenu() {
    $('rTocMenu').hidden = true;
    $('rTocBtn').setAttribute('aria-expanded', 'false');
  }

  function syncRoute() {
    const parsed = parseRouteHash();
    const m = parsed && ALL_ITEMS.find((x) => x.id === parsed.id && x.type !== 'link');

    if (!m) {
      if (!$('reader').hidden) {
        $('reader').hidden = true;
        closeTocMenu();
        $('rFrame').src = 'about:blank';
        activeReaderId = '';
        pendingAnchor = '';
        document.body.style.overflow = '';
        renderAll();
        fetchStats();
      }
      return;
    }

    const subj = SUBJ_MAP[m.subject] || { name: m.subject, code: m.subject.toUpperCase(), color: 'magenta' };
    $('readerBar').dataset.color = subj.color || 'magenta';
    $('rSubj').textContent = subj.name;
    $('rTitle').textContent = m.title;
    $('rEss').hidden = !m.essential;

    const baseUrl = fileUrl(m.file);
    const url = m.v ? `${baseUrl}?v=${encodeURIComponent(m.v)}` : baseUrl;
    $('rOpen').href = url;
    $('rPdfBar').hidden = m.type !== 'pdf';
    if (m.type === 'pdf') $('rPdfLink').href = url;

    // Populate chapter jump dropdown
    const secs = Array.isArray(m.sections) ? m.sections.filter((s) => s.id) : [];
    $('rTocWrap').hidden = secs.length === 0;
    closeTocMenu();
    if (secs.length) {
      $('rTocMenu').innerHTML = secs
        .map((s, i) => `<button class="r-toc-item" type="button" data-toc-id="${esc(s.id)}">${i + 1}. ${esc(s.title)}</button>`)
        .join('');
      $('rTocMenu').querySelectorAll('[data-toc-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          closeTocMenu();
          scrollIframeToAnchor(btn.dataset.tocId);
        });
      });
    }

    if (activeReaderId !== m.id) {
      activeReaderId = m.id;
      pendingAnchor = parsed.anchor || '';
      $('rFrame').src = m.type === 'pdf' ? `${url}#view=FitH` : url;
      sendPing('mat', m.id);
    } else if (parsed.anchor) {
      scrollIframeToAnchor(parsed.anchor);
    }

    updateReaderButtons(m.id);
    $('reader').hidden = false;
    document.body.style.overflow = 'hidden';
    $('rBack').focus();
  }

  $('rBack').addEventListener('click', () => { location.hash = ''; });
  $('rFav').addEventListener('click', () => {
    if (!activeReaderId) return;
    toggleSet(fav, 'study:fav', activeReaderId);
    updateReaderButtons(activeReaderId);
  });
  $('rDone').addEventListener('click', () => {
    if (!activeReaderId) return;
    toggleSet(done, 'study:done', activeReaderId);
    updateReaderButtons(activeReaderId);
  });
  $('rPrev').addEventListener('click', () => {
    const pos = lastFilteredIds.indexOf(activeReaderId);
    if (pos > 0) openMaterialById(lastFilteredIds[pos - 1]);
  });
  $('rNext').addEventListener('click', () => {
    const pos = lastFilteredIds.indexOf(activeReaderId);
    if (pos >= 0 && pos < lastFilteredIds.length - 1) openMaterialById(lastFilteredIds[pos + 1]);
  });
  $('rTocBtn').addEventListener('click', () => {
    const open = $('rTocMenu').hidden;
    $('rTocMenu').hidden = !open;
    $('rTocBtn').setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => {
    if (!$('rTocMenu').hidden && !e.target.closest('#rTocWrap')) closeTocMenu();
  });

  // ---------- My Subjects Modal ----------
  function openSubjectModal() {
    const modal = $('subjectModal');
    const selected = mySubjects.size ? mySubjects : new Set(SUBJECTS.map((s) => s.id));
    $('subjectPickerGrid').innerHTML = SUBJECTS.map(
      (s) =>
        `<label class="pick-card" data-color="${esc(s.color || 'magenta')}">
          <input type="checkbox" value="${esc(s.id)}"${selected.has(s.id) ? ' checked' : ''}>
          <span class="pick-dot" aria-hidden="true"></span>
          <span>${esc(s.name)}</span>
        </label>`
    ).join('');
    modal.hidden = false;
  }

  function closeSubjectModal() {
    $('subjectModal').hidden = true;
  }

  $('mySubjectsBtn').addEventListener('click', openSubjectModal);
  $('subjectModal').querySelectorAll('[data-close-modal]').forEach((el) => el.addEventListener('click', closeSubjectModal));
  $('pickAllBtn').addEventListener('click', () => {
    mySubjects.clear();
    saveSet('study:my-subjects', mySubjects);
    subjectFilter = 'all';
    closeSubjectModal();
    renderAll();
  });
  $('pickSaveBtn').addEventListener('click', () => {
    const checked = [...$('subjectPickerGrid').querySelectorAll('input:checked')].map((i) => i.value);
    if (!checked.length || checked.length === SUBJECTS.length) {
      mySubjects.clear();
    } else {
      mySubjects = new Set(checked);
    }
    saveSet('study:my-subjects', mySubjects);
    if (subjectFilter !== 'all' && mySubjects.size && !mySubjects.has(subjectFilter)) {
      subjectFilter = 'all';
    }
    closeSubjectModal();
    renderAll();
  });

  // ---------- Search & Keyboard Shortcuts ----------
  $('searchInput').addEventListener('input', (e) => {
    query = e.target.value.trim();
    $('searchClear').hidden = !query;
    if (query && (quickFilter === 'fav' || quickFilter === 'todo')) quickFilter = 'all';
    renderFilters();
    renderMaterials();
  });
  $('searchClear').addEventListener('click', () => {
    query = '';
    $('searchInput').value = '';
    $('searchClear').hidden = true;
    renderFilters();
    renderMaterials();
    $('searchInput').focus();
  });

  // ---------- Anonymous Device ID + Live Site Stats ----------
  let memUid = '';
  function getDeviceUid() {
    if (memUid) return memUid;
    let uid = loadStr('study:uid');
    if (!/^[a-zA-Z0-9_-]{8,36}$/.test(uid)) {
      try {
        const bytes = new Uint8Array(10);
        crypto.getRandomValues(bytes);
        uid = Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 16);
      } catch {
        uid = (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 16);
      }
      saveStr('study:uid', uid);
    }
    memUid = uid;
    return uid;
  }

  function sendPing(type, materialId) {
    if (location.protocol === 'file:') return;
    try {
      const uid = getDeviceUid();
      const params = new URLSearchParams({ u: uid, t: type || 'home' });
      if (materialId) params.set('m', materialId);
      fetch(`./_ping?${params.toString()}`, {
        method: 'GET',
        keepalive: true,
        cache: 'no-store',
      }).catch(() => {});
    } catch {
      /* ignore */
    }
  }

  function renderStatsBadge() {
    const btn = $('statsBtn');
    if (!btn) return;
    if (!siteStats) {
      btn.hidden = true;
      return;
    }
    const uv = Number(siteStats.visitors_total || 0);
    const pv = Number(siteStats.views_total || 0);
    const active = Number(siteStats.active_15m || 0);
    btn.hidden = false;
    if (uv > 0) {
      const dot = active > 0 ? '<span class="live-dot" aria-hidden="true"></span>' : '<span>🔥</span>';
      const extra = active > 0 ? `<span class="t-stat-extra">· 近15分 ${active} 人</span>` : '';
      btn.innerHTML = `${dot}<span>${uv} 人冲刺 · ${pv} 次阅读</span>${extra}`;
    } else {
      btn.innerHTML = '<span class="live-dot" aria-hidden="true"></span><span>冲刺热度统计已开启</span>';
    }
  }

  function renderStatsModal() {
    const body = $('statsModalBody');
    const note = $('statsUpdatedNote');
    if (!body) return;
    if (!siteStats) {
      body.innerHTML = '<div class="empty-box"><p>正在拉取统计数据…</p></div>';
      if (note) note.textContent = '';
      return;
    }

    const s = siteStats;
    const uvTotal = Number(s.visitors_total || 0);
    const uvToday = Number(s.visitors_today || 0);
    const readersTotal = Number(s.readers_total || 0);
    const readersToday = Number(s.readers_today || 0);
    const pvTotal = Number(s.views_total || 0);
    const matPvTotal = Number(s.material_views_total || 0);
    const matPvToday = Number(s.material_views_today || 0);
    const active15m = Number(s.active_15m || 0);

    const kpiHtml = `<div class="stats-kpis">
      <div class="s-kpi k-mag">
        <div class="s-kpi-lbl">累计独立设备</div>
        <div class="s-kpi-num">${uvTotal}</div>
        <div class="s-kpi-sub">读过讲义 ${readersTotal} 人 · 近24h ${Number(s.visitors_24h || 0)}</div>
      </div>
      <div class="s-kpi k-cya">
        <div class="s-kpi-lbl">今日来过设备</div>
        <div class="s-kpi-num">${uvToday}</div>
        <div class="s-kpi-sub">今日读讲义 ${readersToday} 人 · ${Number(s.views_today || 0)} 次浏览</div>
      </div>
      <div class="s-kpi k-lim">
        <div class="s-kpi-lbl">讲义累计打开</div>
        <div class="s-kpi-num">${matPvTotal}</div>
        <div class="s-kpi-sub">今日 ${matPvToday} 次 · 全站 ${pvTotal} 次</div>
      </div>
      <div class="s-kpi k-yel">
        <div class="s-kpi-lbl">近 15 分钟活跃</div>
        <div class="s-kpi-num">${active15m}</div>
        <div class="s-kpi-sub">${active15m > 0 ? '正有人同步冲刺!' : '等你抢占榜首'}</div>
      </div>
    </div>`;

    const matMap = s.materials || {};
    const rankList = ALL_ITEMS
      .filter((m) => m.type !== 'link')
      .map((m) => {
        const st = matMap[m.id] || { views: 0, readers: 0, today_views: 0 };
        return { m, views: Number(st.views || 0), readers: Number(st.readers || 0), today: Number(st.today_views || 0) };
      })
      .sort((a, b) => b.views - a.views || b.readers - a.readers);

    const maxViews = Math.max(1, ...rankList.map((x) => x.views));
    const rankHtml = `<div class="stats-sec-title">
        <span>📚 讲义阅读热度榜</span>
        <span style="font-size:12px;color:var(--ink-soft)">点击任意讲义直接开刷</span>
      </div>
      <div class="stats-rank">
        ${rankList
          .map((item, idx) => {
            const subj = SUBJ_MAP[item.m.subject] || { code: item.m.subject, color: 'magenta' };
            const pct = item.views > 0 ? Math.max(6, Math.round((item.views / maxViews) * 100)) : 0;
            const topCls = idx === 0 ? 'top1' : idx === 1 ? 'top2' : idx === 2 ? 'top3' : '';
            const numText = item.views > 0
              ? `${item.readers} 人 · ${item.views} 次${item.today > 0 ? ` (今+${item.today})` : ''}`
              : '等待首刷';
            return `<button class="s-rank-item" type="button" data-open-id="${esc(item.m.id)}" data-color="${esc(subj.color || 'magenta')}">
              <div class="s-rank-top">
                <div class="s-rank-left">
                  <span class="s-rank-no ${topCls}">${idx + 1}</span>
                  <span class="s-rank-title">${esc(item.m.title)}</span>
                </div>
                <span class="s-rank-nums">${esc(numText)}</span>
              </div>
              <div class="s-rank-bar"><span style="width:${pct}%"></span></div>
            </button>`;
          })
          .join('')}
      </div>`;

    const hours = Array.isArray(s.hourly_today) && s.hourly_today.length === 24 ? s.hourly_today : new Array(24).fill(0);
    const maxHr = Math.max(1, ...hours);
    const nowCstHour = new Date(Date.now() + 8 * 3600e3).getUTCHours();
    const dev = s.devices || { mobile: 0, desktop: 0, tablet: 0 };
    const devTotal = (dev.mobile || 0) + (dev.desktop || 0) + (dev.tablet || 0);
    const pctStr = (n) => (devTotal > 0 ? `${Math.round((n / devTotal) * 100)}%` : '0%');

    const hoursHtml = `<div class="stats-sec-title">
        <span>⏱️ 今日 24 小时冲刺节奏（北京时间）</span>
      </div>
      <div class="stats-hours-wrap">
        <div class="stats-hours">
          ${hours
            .map((v, h) => {
              const ht = v > 0 ? Math.max(10, Math.round((v / maxHr) * 100)) : 5;
              const cls = (h === nowCstHour ? ' is-now' : '') + (v === 0 ? ' is-zero' : '');
              return `<div class="s-hr${cls}" title="${String(h).padStart(2, '0')}:00–${String(h).padStart(2, '0')}:59 · ${v} 次浏览"><span class="s-hr-bar" style="height:${ht}%"></span></div>`;
            })
            .join('')}
        </div>
        <div class="stats-hours-axis"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span></div>
        <div class="stats-dev-row">
          <span>📱 手机 ${dev.mobile || 0} (${pctStr(dev.mobile || 0)}) · 💻 电脑 ${dev.desktop || 0} (${pctStr(dev.desktop || 0)})${dev.tablet ? ` · 📟 平板 ${dev.tablet} (${pctStr(dev.tablet)})` : ''}</span>
          <span style="color:var(--ink-soft)">统计起点：${esc(s.since || '刚刚')}</span>
        </div>
      </div>`;

    body.innerHTML = kpiHtml + rankHtml + hoursHtml;
    body.querySelectorAll('[data-open-id]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.openId;
        closeStatsModal();
        openMaterialById(id);
      });
    });

    if (note) {
      const upd = s.updated_at ? String(s.updated_at).replace('T', ' ').slice(5, 16) : '';
      note.textContent = upd ? `最近汇总：${upd}（每 2 分钟自动更新）` : '每 2 分钟自动更新';
    }
  }

  function openStatsModal() {
    renderStatsModal();
    $('statsModal').hidden = false;
  }

  function closeStatsModal() {
    $('statsModal').hidden = true;
  }

  async function fetchStats(isManual) {
    if (location.protocol === 'file:') return;
    const btn = $('statsRefreshBtn');
    if (isManual && btn) {
      btn.disabled = true;
      btn.textContent = '刷新中…';
    }
    try {
      const res = await fetch(`./stats.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && typeof data === 'object' && 'visitors_total' in data) {
        siteStats = data;
        renderStatsBadge();
        renderMaterials();
        if (!$('statsModal').hidden) renderStatsModal();
      }
    } catch {
      /* ignore offline / local dev without stats.json */
    } finally {
      if (isManual && btn) {
        btn.disabled = false;
        btn.textContent = '↻ 刷新数据';
      }
    }
  }

  $('statsBtn')?.addEventListener('click', openStatsModal);
  $('statsModal')?.querySelectorAll('[data-close-stats]').forEach((el) => el.addEventListener('click', closeStatsModal));
  $('statsRefreshBtn')?.addEventListener('click', () => fetchStats(true));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('rTocMenu').hidden) return closeTocMenu();
      if ($('statsModal') && !$('statsModal').hidden) return closeStatsModal();
      if (!$('subjectModal').hidden) return closeSubjectModal();
      if (!$('reader').hidden) location.hash = '';
      return;
    }
    if (
      e.key === '/' &&
      $('reader').hidden &&
      $('subjectModal').hidden &&
      (!$('statsModal') || $('statsModal').hidden) &&
      document.activeElement?.tagName !== 'INPUT'
    ) {
      e.preventDefault();
      $('searchInput').focus();
    }
  });

  window.addEventListener('hashchange', syncRoute);
  window.addEventListener('storage', () => {
    fav = loadSet('study:fav');
    done = loadSet('study:done');
    mySubjects = loadSet('study:my-subjects');
    renderAll();
    if (activeReaderId) updateReaderButtons(activeReaderId);
  });

  function renderAll() {
    renderMasthead();
    renderHero();
    renderFilters();
    renderMaterials();
    renderStatsBadge();
  }

  renderAll();
  sendPing('home');
  syncRoute();
  fetchStats();
  setInterval(() => {
    renderMasthead();
    renderHero();
  }, 60e3);
  setInterval(() => fetchStats(), 120e3);
})();
