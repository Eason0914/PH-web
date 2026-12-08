(() => {
  'use strict';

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
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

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
    } catch { /* private mode */ }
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
    } catch { /* private mode */ }
  };

  let fav = loadSet('study:fav');
  let done = loadSet('study:done');
  let mySubjects = loadSet('study:my-subjects');
  let siteStats = null;

  for (const id of [...mySubjects]) {
    if (!SUBJ_MAP[id]) mySubjects.delete(id);
  }

  // ---------- Theme Engine (flagship | light | dark) ----------
  const THEME_ORDER = ['flagship', 'light', 'dark'];
  const THEME_META = {
    flagship: {
      label: '光影旗舰模式',
      metaColor: '#090712',
      icon: `<svg class="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75"><circle cx="10" cy="10" r="6.5"/><path d="M10 3.5V16.5A6.5 6.5 0 0 1 10 3.5Z" fill="currentColor"/></svg>`,
    },
    light: {
      label: '晴空白昼模式',
      metaColor: '#fff1e6',
      icon: `<svg class="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75"><circle cx="10" cy="10" r="3.6"/><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" stroke-linecap="round"/></svg>`,
    },
    dark: {
      label: '暗夜 Pro 模式',
      metaColor: '#090712',
      icon: `<svg class="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M15.6 12.6A6.4 6.4 0 0 1 7.4 4.4a6.6 6.6 0 1 0 8.2 8.2Z" stroke-linejoin="round"/></svg>`,
    },
  };

  let themeMode = THEME_ORDER.includes(loadStr('study:theme')) ? loadStr('study:theme') : 'flagship';
  let readerThemeOverride = loadStr('study:reader-theme'); // '' | 'light' | 'dark'

  function resolvedReaderTheme() {
    if (readerThemeOverride === 'dark' || readerThemeOverride === 'light') return readerThemeOverride;
    return themeMode === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(announce = false) {
    document.documentElement.dataset.theme = themeMode;
    const heroStage = $('heroStage');
    if (heroStage) heroStage.classList.toggle('is-light-hero', themeMode === 'light');
    const meta = THEME_META[themeMode] || THEME_META.flagship;
    const metaEl = $('metaThemeColor');
    if (metaEl) metaEl.setAttribute('content', meta.metaColor);
    const ic = $('themeIcon');
    if (ic) ic.innerHTML = meta.icon;
    const btn = $('themeBtn');
    if (btn) btn.title = `当前：${meta.label}（点击切换）`;
    updateNavPolarity();
    syncIframeTheme();
    updateReaderThemeButton();
    if (announce) showToast(`已切换至${meta.label}`);
  }

  // ---------- Toast ----------
  let toastTimer = null;
  function showToast(msg) {
    const el = $('glassToast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2000);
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
        num: '待定',
        unit: '',
        subUnit: '',
        dateLabel: '时间待定',
        relLabel: '',
        urgency: 'calm',
        statusText: '',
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
        subUnit: '',
        dateLabel,
        relLabel: '已完成',
        urgency: 'over',
        statusText: '本期已完考',
      };
    }

    const relLabel =
      diffDays === 0 ? '今日开考' :
      diffDays === 1 ? '明日开考' :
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
        statusText: diffDays === 0 ? '今日开考 · 终极冲刺' : '48 小时倒计时',
      };
    }

    const urgency = diffDays <= 7 ? 'urgent' : diffDays <= 18 ? 'soon' : 'calm';
    const statusText =
      diffDays <= 3 ? `最后 ${diffDays} 天冲刺` :
      diffDays <= 7 ? `冲刺倒计时 · 剩 ${diffDays} 天` :
      diffDays <= 21 ? `稳步推进 · 剩 ${diffDays} 天` :
      `从容备考 · 剩 ${diffDays} 天`;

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
      statusText,
    };
  }

  function cleanExamShort(ex) {
    if (!ex) return '考期';
    const s = String(ex.short || ex.name || '');
    return s.replace(/篇$/, '');
  }

  function cleanExamName(ex) {
    if (!ex) return '冬季冲刺';
    return String(ex.name || ex.short || '').replace(/篇$/, '');
  }

  function pickInitialExam() {
    const saved = loadStr('study:exam');
    if (saved && EXAM_MAP[saved]) return saved;
    if (!EXAMS.length) return '';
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
      const start = Math.max(0, idx - 20);
      const end = Math.min(text.length, idx + needle.length + 44);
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
    if (type === 'pdf') return 'PDF 讲义';
    if (type === 'link') return '外部精选';
    return '交互讲义';
  }

  function prettyDate(iso) {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00');
    if (Number.isNaN(d.getTime())) return iso;
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  }

  // ---------- Apple Activity Mastery Ring SVG ----------
  function renderRingSvg(pct, size = 44, stroke = 3.5, useDawnGrad = false) {
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, pct));
    const offset = c * (1 - clamped / 100);
    const strokeAttr = useDawnGrad ? ' style="stroke:url(#grad-dawn-ring)"' : '';
    return `<svg class="ring-svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <circle class="ring-track" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"/>
      <circle class="ring-fill" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"${strokeAttr}/>
    </svg>`;
  }

  // ---------- FLIP Spring-Sliding Segmented Control Thumb ----------
  function syncSegThumb(container, instant = false) {
    if (!container || container.hidden) return;
    let thumb = container.querySelector(':scope > .seg-thumb');
    if (!thumb) {
      thumb = document.createElement('span');
      thumb.className = 'seg-thumb';
      thumb.setAttribute('aria-hidden', 'true');
      container.prepend(thumb);
    }
    const active = container.querySelector('[aria-selected="true"], [aria-pressed="true"]');
    if (!active) {
      thumb.style.opacity = '0';
      return;
    }
    const left = active.offsetLeft;
    const width = active.offsetWidth;
    if (instant || prefersReducedMotion) {
      thumb.style.transition = 'none';
      thumb.style.width = `${width}px`;
      thumb.style.transform = `translate3d(${left}px, 0, 0)`;
      thumb.style.opacity = '1';
      void thumb.offsetWidth;
      thumb.style.transition = '';
    } else {
      thumb.style.opacity = '1';
      thumb.style.width = `${width}px`;
      thumb.style.transform = `translate3d(${left}px, 0, 0)`;
    }
  }

  function syncMobileDockThumb(activeKey, instant = false) {
    const dock = $('mobileDock');
    const thumb = $('mobileDockThumb');
    if (!dock || !thumb) return;
    const items = [...dock.querySelectorAll('.md-item')];
    items.forEach((b) => b.classList.toggle('is-active', b.dataset.md === activeKey));
    const target = dock.querySelector(`.md-item[data-md="${activeKey}"]`);
    if (!target) return;
    const left = target.offsetLeft;
    const width = target.offsetWidth;
    if (instant || prefersReducedMotion) {
      thumb.style.transition = 'none';
      thumb.style.width = `${width}px`;
      thumb.style.transform = `translate3d(${left}px, 0, 0)`;
      void thumb.offsetWidth;
      thumb.style.transition = '';
    } else {
      thumb.style.width = `${width}px`;
      thumb.style.transform = `translate3d(${left}px, 0, 0)`;
    }
  }

  // ---------- Render Floating Nav Island & Hero Copy ----------
  let examSegInitialized = false;
  let subjSegInitialized = false;

  function renderChrome() {
    const curExam = EXAM_MAP[activeExam] || EXAMS[0] || {};
    const examTitle = cleanExamName(curExam);
    document.title = `PH Study · ${examTitle}`;

    // My Subjects buttons & indicators
    const msBtn = $('mySubjectsBtn');
    const msBadge = $('mySubjectsBadge');
    const mobileSubjDot = $('mobileSubjDot');
    const hasMulti = SUBJECTS.length > 1;
    if (msBtn) msBtn.hidden = !hasMulti;
    if (msBadge) {
      msBadge.hidden = !mySubjects.size;
      msBadge.textContent = String(mySubjects.size);
    }
    if (mobileSubjDot) mobileSubjDot.hidden = !mySubjects.size;

    // Season Switcher inside Top Floating Liquid Glass Island
    const sw = $('examSwitch');
    const prevHtmlKeys = [...sw.querySelectorAll('[data-exam]')].map((b) => b.dataset.exam).join(',');
    const nextHtmlKeys = EXAMS.map((e) => e.id).join(',');

    if (prevHtmlKeys !== nextHtmlKeys) {
      sw.innerHTML = `<span class="seg-thumb" aria-hidden="true"></span>` + EXAMS.map((ex) => {
        const topSubj = sortedSubjectsForExam(ex.id)[0];
        const st = topSubj ? calcExamStatus(topSubj.exams?.[ex.id]) : null;
        const chip = st && !st.unset
          ? `<span class="seg-chip">${st.over ? '已完' : `${st.num}${st.unit}`}</span>`
          : '';
        return `<button class="seg-btn" role="tab" type="button" data-exam="${esc(ex.id)}" aria-selected="${ex.id === activeExam}">
          <span>${esc(cleanExamShort(ex))}</span>${chip}
        </button>`;
      }).join('');

      sw.querySelectorAll('[data-exam]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (activeExam === btn.dataset.exam) return;
          activeExam = btn.dataset.exam;
          saveStr('study:exam', activeExam);
          renderAll();
        });
      });
      examSegInitialized = false;
    } else {
      sw.querySelectorAll('[data-exam]').forEach((btn) => {
        const exId = btn.dataset.exam;
        btn.setAttribute('aria-selected', String(exId === activeExam));
        const topSubj = sortedSubjectsForExam(exId)[0];
        const st = topSubj ? calcExamStatus(topSubj.exams?.[exId]) : null;
        const chipEl = btn.querySelector('.seg-chip');
        if (chipEl && st && !st.unset) {
          chipEl.textContent = st.over ? '已完' : `${st.num}${st.unit}`;
        }
      });
    }

    requestAnimationFrame(() => {
      syncSegThumb(sw, !examSegInitialized);
      examSegInitialized = true;
    });

    // Hero Eyebrow, Title & Subtitle — pure factual Apple typography, zero filler prose
    const subs = sortedSubjectsForExam(activeExam);
    const allOver = subs.length > 0 && subs.every((s) => calcExamStatus(s.exams?.[activeExam]).over);

    $('heroEyebrowText').textContent = allOver ? '2026 冬季 · 已结束' : '2026 冬季';
    $('heroTitle').textContent = examTitle;

    const names = visibleSubjects().map((s) => s.name);
    $('heroSubtitle').textContent = names.join(' · ');
  }

  // ---------- Render Hero Bento Stage (Countdown Crystal + Subject Radar Dock) ----------
  function renderHero() {
    const subs = sortedSubjectsForExam(activeExam);
    const seasonMats = materialsInSeason(activeExam);
    const curExam = EXAM_MAP[activeExam] || {};

    if (!subs.length) {
      $('heroSpread').innerHTML = `<div class="hero-crystal lg-glass"><p>暂无已配置科目。</p></div>`;
      return;
    }

    const doneTotal = seasonMats.filter((m) => done.has(m.id)).length;
    const totalPct = seasonMats.length ? Math.round((doneTotal / seasonMats.length) * 100) : 0;

    // Pick primary spotlight subject (first upcoming, else first)
    const boss = subs[0];
    const bst = calcExamStatus(boss.exams?.[activeExam]);
    const bossMats = seasonMats.filter((m) => m.subject === boss.id);
    const firstEssential =
      bossMats.find((m) => m.pinned) ||
      bossMats.find((m) => m.essential) ||
      seasonMats.find((m) => m.pinned) ||
      seasonMats.find((m) => m.essential) ||
      seasonMats[0];

    const allOver = subs.every((s) => calcExamStatus(s.exams?.[activeExam]).over);
    const altExam = EXAMS.find((e) => e.id !== activeExam && SUBJECTS.some((s) => {
      const st = calcExamStatus(s.exams?.[e.id]);
      return !st.over && !st.unset;
    }));

    const countdownBlock = bst.over
      ? `<div class="crystal-countdown"><span class="cd-num is-text">已完成</span></div>`
      : bst.unset
        ? `<div class="crystal-countdown"><span class="cd-num is-text">待定</span></div>`
        : `<div class="crystal-countdown">
            <span class="cd-num">${esc(bst.num)}</span>
            <span class="cd-unit">${esc(bst.unit)}</span>
            ${bst.subUnit ? `<span class="cd-sub">${esc(bst.subUnit)}</span>` : ''}
          </div>`;

    const primaryActionHtml = allOver && altExam
      ? `<button class="lg-btn hero-glass-cta" type="button" data-jump-exam="${esc(altExam.id)}">前往${esc(cleanExamName(altExam))}</button>`
      : firstEssential
        ? `<button class="lg-btn hero-glass-cta" type="button" data-quick-open="${esc(firstEssential.id)}">开始复习</button>`
        : `<a class="lg-btn hero-glass-cta" href="#deck">浏览资料</a>`;

    const secondaryActionHtml = `<button class="lg-btn ghost" type="button" data-scroll-deck>全部 ${seasonMats.length} 份</button>`;

    const crystalHtml = `
      <article class="hero-crystal lg-glass" data-color="${esc(boss.color || 'cobalt')}">
        <div class="crystal-aura" aria-hidden="true"></div>
        <div class="crystal-top">
          <span class="crystal-subj-badge">
            <span class="crystal-subj-dot" aria-hidden="true"></span>
            <span>${esc(boss.code || boss.id.toUpperCase())}</span>
          </span>
          <span class="crystal-status-tag">${esc(bst.dateLabel)}</span>
        </div>

        <div class="crystal-mid">
          <div class="crystal-subject-block">
            <h2 class="crystal-name">${esc(boss.name)}</h2>
            <p class="crystal-en">${esc(boss.en || '')}</p>
          </div>
          ${countdownBlock}
        </div>

        <div class="crystal-foot">
          <div class="crystal-ctas">
            ${primaryActionHtml}
            ${secondaryActionHtml}
          </div>
        </div>
      </article>
    `;

    // Right Column: Multi-Subject Radar Dock OR Solo Subject Timeline + Arsenal
    let sideHtml = '';
    if (subs.length === 1) {
      const s = subs[0];
      const mine = seasonMats.filter((m) => m.subject === s.id);
      const totals = mine.reduce(
        (acc, m) => {
          acc.sections += m.stats?.sections || (m.heads?.length || 0);
          acc.quizzes += m.stats?.quizzes || 0;
          acc.labs += m.stats?.labs || 0;
          return acc;
        },
        { sections: 0, quizzes: 0, labs: 0 }
      );
      const routeHtml = EXAMS.map((ex) => {
        const est = calcExamStatus(s.exams?.[ex.id]);
        const isAct = ex.id === activeExam;
        const md = s.exams?.[ex.id] ? formatMD(new Date(s.exams[ex.id])) : '待定';
        const rem = est.over ? '已完成' : est.unset ? '待设定' : `剩 ${est.num}${est.unit}`;
        return `<button class="route-pill${isAct ? ' is-active' : ''}" type="button" data-jump-exam="${esc(ex.id)}">
          <span class="route-pill-tag">${esc(cleanExamShort(ex))}</span>
          <span class="route-pill-date">${esc(md)}</span>
          <span class="route-pill-rem">${esc(rem)}</span>
        </button>`;
      }).join('');

      sideHtml = `
        <div class="solo-side" data-color="${esc(s.color || 'cobalt')}">
          <div class="solo-card lg-glass">
            <div class="solo-kicker"><span>考期</span></div>
            <div class="route-row">${routeHtml}</div>
          </div>
          <div class="solo-card lg-glass">
            <div class="solo-kicker"><span>资料概览</span></div>
            <div class="arsenal-metrics">
              <div class="am-cell"><b>${mine.length}</b><span>讲义</span></div>
              <div class="am-cell"><b>${totals.sections}</b><span>专题</span></div>
              <div class="am-cell"><b>${totals.quizzes}</b><span>自测</span></div>
              <div class="am-cell"><b>${totals.labs}</b><span>实验</span></div>
            </div>
          </div>
        </div>
      `;
    } else {
      const tiles = subs.map((s) => {
        const st = calcExamStatus(s.exams?.[activeExam]);
        const sm = seasonMats.filter((m) => m.subject === s.id);
        const sg = sm.filter((m) => done.has(m.id)).length;
        const spct = sm.length ? Math.round((sg / sm.length) * 100) : 0;
        const sel = subjectFilter === s.id;
        const cdHtml = st.over
          ? `<span class="rt-cd is-done-state">已完成</span>`
          : st.unset
            ? `<span class="rt-cd is-tbd">待定</span>`
            : `<span class="rt-cd">${esc(st.num)}<small>${esc(st.unit)}</small></span>`;
        const metaStr = sg > 0 ? `${sm.length} 份 · 已掌握 ${sg}` : `${sm.length} 份讲义`;

        return `<button class="radar-tile lg-glass${sel ? ' is-selected' : ''}" type="button" data-color="${esc(s.color || 'cobalt')}" data-pick-subj="${esc(s.id)}">
          <div class="rt-left">
            <div class="rt-ring-wrap">
              ${renderRingSvg(spct, 44, 3.2)}
              <span class="rt-glyph">${esc(s.glyph || s.code || '')}</span>
            </div>
            <div class="rt-info">
              <span class="rt-name">${esc(s.name)}</span>
              <span class="rt-sub">${metaStr}</span>
            </div>
          </div>
          <div class="rt-right">
            ${cdHtml}
            ${st.relLabel ? `<span class="rt-rel">${esc(st.relLabel)}</span>` : ''}
          </div>
        </button>`;
      }).join('');

      sideHtml = `<div class="radar-dock">${tiles}</div>`;
    }

    $('heroSpread').innerHTML = `<div class="hero-grid">${crystalHtml}${sideHtml}</div>`;

    // Wire hero interactions
    $('heroSpread').querySelectorAll('[data-jump-exam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeExam = btn.dataset.jumpExam;
        saveStr('study:exam', activeExam);
        renderAll();
      });
    });
    $('heroSpread').querySelectorAll('[data-quick-open]').forEach((btn) => {
      btn.addEventListener('click', () => openMaterialById(btn.dataset.quickOpen));
    });
    $('heroSpread').querySelectorAll('[data-scroll-deck]').forEach((btn) => {
      btn.addEventListener('click', () => $('deck').scrollIntoView({ behavior: 'smooth' }));
    });
    $('heroSpread').querySelectorAll('[data-pick-subj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        subjectFilter = subjectFilter === btn.dataset.pickSubj ? 'all' : btn.dataset.pickSubj;
        renderHero();
        renderFilters();
        renderMaterials();
        $('deck').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  // ---------- Render Subject Tabs, Quick Filters & Mastery Summary ----------
  function renderFilters() {
    const subs = visibleSubjects();
    const seasonMats = materialsInSeason(activeExam);

    // Gallery Header Mastery Pill
    const doneTotal = seasonMats.filter((m) => done.has(m.id)).length;
    const pct = seasonMats.length ? Math.round((doneTotal / seasonMats.length) * 100) : 0;
    const mp = $('masteryPill');
    if (mp) {
      mp.innerHTML = `
        <div class="mp-ring-box">
          ${renderRingSvg(pct, 36, 3.2, true)}
          <span class="mp-pct">${pct}%</span>
        </div>
        <div class="mp-meta">
          <span class="mp-val">${doneTotal} / ${seasonMats.length}</span>
          <span class="mp-lbl">已掌握</span>
        </div>
      `;
    }

    // Subject Segmented Control with FLIP sliding pill
    const subNav = $('subjectTabs');
    if (subs.length > 1) {
      subNav.hidden = false;
      const items = [
        { id: 'all', name: '全部科目', color: '', count: seasonMats.length },
        ...subs.map((s) => ({
          id: s.id,
          name: s.name,
          color: s.color || 'cobalt',
          count: seasonMats.filter((m) => m.subject === s.id).length,
        })),
      ];
      const prevIds = [...subNav.querySelectorAll('[data-sf]')].map((b) => b.dataset.sf).join(',');
      const nextIds = items.map((i) => i.id).join(',');

      if (prevIds !== nextIds) {
        subNav.innerHTML = `<span class="seg-thumb" aria-hidden="true"></span>` + items
          .map(
            (it) =>
              `<button class="seg-btn" type="button" ${it.color ? `data-color="${esc(it.color)}"` : ''} data-sf="${esc(it.id)}" aria-pressed="${subjectFilter === it.id}">
                ${it.color ? '<span class="seg-dot" aria-hidden="true"></span>' : ''}
                <span>${esc(it.name)}</span>
                <span class="seg-chip">${it.count}</span>
              </button>`
          )
          .join('');
        subNav.querySelectorAll('[data-sf]').forEach((b) => {
          b.addEventListener('click', () => {
            if (subjectFilter === b.dataset.sf) return;
            subjectFilter = b.dataset.sf;
            renderHero();
            renderFilters();
            renderMaterials();
          });
        });
        subjSegInitialized = false;
      } else {
        subNav.querySelectorAll('[data-sf]').forEach((b) => {
          const it = items.find((x) => x.id === b.dataset.sf);
          b.setAttribute('aria-pressed', String(subjectFilter === b.dataset.sf));
          const ch = b.querySelector('.seg-chip');
          if (ch && it) ch.textContent = String(it.count);
        });
      }

      requestAnimationFrame(() => {
        syncSegThumb(subNav, !subjSegInitialized);
        subjSegInitialized = true;
      });
    } else {
      subNav.hidden = true;
      subjectFilter = 'all';
    }

    // Quick Filters
    const scoped = seasonMats.filter((m) => subjectFilter === 'all' || m.subject === subjectFilter);
    const presentTypes = new Set(scoped.map((m) => m.type));
    const chips = [
      { id: 'all', label: '全部', count: scoped.length },
      { id: 'essential', label: '考前必读', count: scoped.filter((m) => m.essential).length },
    ];
    if (presentTypes.size > 1) {
      if (presentTypes.has('html')) chips.push({ id: 'html', label: '交互讲义', count: scoped.filter((m) => m.type === 'html').length });
      if (presentTypes.has('pdf')) chips.push({ id: 'pdf', label: 'PDF', count: scoped.filter((m) => m.type === 'pdf').length });
      if (presentTypes.has('link')) chips.push({ id: 'link', label: '外链', count: scoped.filter((m) => m.type === 'link').length });
    }
    chips.push(
      { id: 'fav', label: '已收藏', count: scoped.filter((m) => fav.has(m.id)).length },
      { id: 'todo', label: '待复习', count: scoped.filter((m) => !done.has(m.id)).length }
    );

    $('filterBar').innerHTML = chips
      .map(
        (c) =>
          `<button class="f-chip" type="button" data-qf="${c.id}" aria-pressed="${quickFilter === c.id}">
            <span>${esc(c.label)}</span><small>${c.count}</small>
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

  // ---------- Card Template (Sculptural Apple Bento Card) ----------
  const ICON_STAR_EMPTY = `<svg class="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="M10 3.2l2.1 4.25 4.7.68-3.4 3.31.8 4.68L10 13.9l-4.2 2.22.8-4.68-3.4-3.31 4.7-.68L10 3.2Z" stroke-linejoin="round"/></svg>`;
  const ICON_STAR_FILL = `<svg class="ic" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 2.8l2.24 4.54 5.01.73-3.63 3.54.86 5L10 14.25l-4.48 2.36.86-5L2.75 8.07l5.01-.73L10 2.8Z"/></svg>`;
  const ICON_CHECK = `<svg class="ic" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5.2 10.4l3.1 3.1 6.6-6.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const ICON_TOC = `<svg class="ic-xs" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2.5 4h11M2.5 8h8M2.5 12h9.5" stroke-linecap="round"/></svg>`;

  function buildCardHtml({ m, hit }, featured = false) {
    const subj = SUBJ_MAP[m.subject] || { name: m.subject, code: m.subject.toUpperCase(), color: 'cobalt' };
    const isFav = fav.has(m.id);
    const isDone = done.has(m.id);
    const isLink = m.type === 'link';
    const sections = Array.isArray(m.sections) ? m.sections.filter((s) => s.title) : [];

    // Minimalist single-line metrics
    const metrics = [];
    const ms = siteStats?.materials?.[m.id];
    if (ms && ms.views > 0) {
      const tip = `共 ${ms.readers} 位同学读过，累计打开 ${ms.views} 次${ms.today_views ? `（今日 ${ms.today_views} 次）` : ''}`;
      metrics.push(`<span class="mc-heat" title="${esc(tip)}">${ms.readers} 人读过 · ${ms.views} 次</span>`);
    }
    const detailParts = [];
    if (m.stats?.sections || sections.length) detailParts.push(`${m.stats?.sections || sections.length} 个专题`);
    if (m.stats?.quizzes) detailParts.push(`${m.stats.quizzes} 道自测`);
    if (m.stats?.labs) detailParts.push(`${m.stats.labs} 个实验台`);
    if (m.author) detailParts.push(m.author);
    if (detailParts.length) {
      metrics.push(`<span>${detailParts.map(esc).join(' <span class="mc-dot-sep">·</span> ')}</span>`);
    }

    // Search match chip (clickable directly to matched section anchor!)
    let hitHtml = '';
    if (query && hit.hit) {
      const hitLabel = hit.where === 'section' ? '命中章节' : hit.where === 'tag' ? '命中标签' : '命中正文';
      if (hit.where === 'section' && hit.anchor && !isLink) {
        hitHtml = `<button class="mc-hit is-clickable" type="button" data-act="open" data-anchor="${esc(hit.anchor)}">
          <span class="mc-hit-label">${hitLabel}</span>
          <span>${highlight(hit.hit, query)}</span>
        </button>`;
      } else {
        hitHtml = `<div class="mc-hit">
          <span class="mc-hit-label">${hitLabel}</span>
          <span>${highlight(hit.hit, query)}</span>
        </div>`;
      }
    }

    const titleHtml = isLink
      ? `<a class="mc-title-trigger" href="${esc(m.url)}" target="_blank" rel="noopener"><h3 class="mc-title">${query ? highlight(m.title, query) : esc(m.title)}</h3></a>`
      : `<button class="mc-title-trigger" type="button" data-act="open"><h3 class="mc-title">${query ? highlight(m.title, query) : esc(m.title)}</h3></button>`;

    const openCta = isLink
      ? `<a class="mc-open-btn" href="${esc(m.url)}" target="_blank" rel="noopener">前往外链 ↗</a>`
      : `<button class="mc-open-btn" type="button" data-act="open">${m.type === 'pdf' ? '打开 PDF' : '阅读'}</button>`;

    const tocTrigger = !isLink && sections.length
      ? `<button class="mc-toc-btn" type="button" data-act="toc" data-id="${esc(m.id)}" aria-haspopup="menu" aria-expanded="false">
          ${ICON_TOC}
          <span>目录 · ${sections.length}</span>
        </button>`
      : '';

    const extraTypeTag = m.type === 'pdf'
      ? '<span class="mc-type">PDF</span>'
      : m.type === 'link'
        ? '<span class="mc-type">外链</span>'
        : '';

    return `<article class="m-card lg-glass${featured ? ' is-featured' : ''}${isDone ? ' is-done' : ''}" data-id="${esc(m.id)}" data-color="${esc(subj.color || 'cobalt')}">
      <div class="m-card-aura" aria-hidden="true"></div>

      <div class="mc-top">
        <div class="mc-badges">
          <span class="mc-subj"><span class="mc-subj-dot" aria-hidden="true"></span>${esc(subj.code || subj.name)}</span>
          ${m.essential ? '<span class="mc-ess">必读</span>' : ''}
          ${extraTypeTag}
        </div>
        <div class="mc-right-meta">
          ${isDone ? '<span class="mc-done-tag">✓ 已掌握</span>' : ''}
          ${m.date ? `<span class="mc-date">${esc(prettyDate(m.date))}</span>` : ''}
        </div>
      </div>

      <div class="mc-body">
        ${titleHtml}
        ${m.summary ? `<p class="mc-summary">${esc(m.summary)}</p>` : ''}
        ${hitHtml}
        ${metrics.length ? `<div class="mc-metrics">${metrics.join('')}</div>` : ''}
      </div>

      <div class="mc-foot">
        <div class="mc-foot-left">
          ${openCta}
          ${tocTrigger}
        </div>
        <div class="mc-foot-right">
          <button class="icon-action is-fav" type="button" data-act="fav" aria-pressed="${isFav}" title="${isFav ? '取消收藏' : '收藏讲义'}" aria-label="${isFav ? '取消收藏' : '收藏讲义'}">
            ${isFav ? ICON_STAR_FILL : ICON_STAR_EMPTY}
          </button>
          <button class="icon-action is-done" type="button" data-act="done" aria-pressed="${isDone}" title="${isDone ? '取消已掌握' : '标记为已掌握'}" aria-label="${isDone ? '取消已掌握' : '标记为已掌握'}">
            ${ICON_CHECK}
          </button>
        </div>
      </div>
    </article>`;
  }

  // ---------- Scroll Reveal Observer for Bento Cards ----------
  let revealObserver = null;
  function observeReveals(root) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) return;
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (en.isIntersecting) {
              en.target.classList.remove('reveal-pending');
              en.target.classList.add('is-revealed');
              revealObserver.unobserve(en.target);
            }
          });
        },
        { rootMargin: '0px 0px -30px 0px', threshold: 0.04 }
      );
    }
    const cards = [...root.querySelectorAll('.m-card')];
    cards.forEach((card, i) => {
      const rect = card.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) return;
      card.classList.add('reveal-pending');
      card.style.transitionDelay = `${Math.min(i * 45, 220)}ms`;
      revealObserver.observe(card);
    });
  }

  // ---------- Render Material Bento Gallery ----------
  function renderMaterials() {
    closeChapterPopover();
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
    const gTitle = $('galleryTitle');
    if (gTitle) gTitle.textContent = `${cleanExamName(curExam)}讲义`;

    const featSec = $('featuredSection');
    const featList = $('featuredList');
    const catSub = $('catalogSubhead');
    const listEl = $('materialList');

    if (!filtered.length) {
      featSec.hidden = true;
      catSub.hidden = true;
      listEl.classList.remove('is-single');

      let title = '暂无匹配讲义';
      let desc = '';
      if (query) {
        title = `未找到「${esc(query)}」`;
      } else if (quickFilter === 'fav') {
        title = '暂无收藏';
      } else if (quickFilter === 'todo') {
        title = '已全部掌握';
      } else if (quickFilter === 'essential') {
        title = '暂无必读讲义';
      }
      listEl.innerHTML = `<div class="empty-card lg-glass"><h3>${title}</h3>${desc ? `<p>${desc}</p>` : ''}</div>`;
      return;
    }

    // Show Featured Spotlight Row on default unfiltered view when >= 4 materials exist
    const showFeatured = subjectFilter === 'all' && quickFilter === 'all' && !query && filtered.length >= 4;
    let featuredItems = [];
    let restItems = filtered;

    if (showFeatured) {
      featuredItems = filtered.filter((x) => x.m.pinned).slice(0, 2);
      if (featuredItems.length < 2) {
        for (const x of filtered) {
          if (featuredItems.length >= 2) break;
          if (x.m.essential && !featuredItems.includes(x)) featuredItems.push(x);
        }
      }
      const featIds = new Set(featuredItems.map((x) => x.m.id));
      restItems = filtered.filter((x) => !featIds.has(x.m.id));
    }

    if (featuredItems.length) {
      featSec.hidden = false;
      catSub.hidden = false;
      featList.innerHTML = featuredItems.map((x) => buildCardHtml(x, true)).join('');
      observeReveals(featList);
    } else {
      featSec.hidden = true;
      catSub.hidden = true;
      featList.innerHTML = '';
    }

    listEl.classList.toggle('is-single', restItems.length === 1);
    listEl.innerHTML = restItems.map((x) => buildCardHtml(x, false)).join('');
    observeReveals(listEl);
  }

  // ---------- Card Action Delegation (Featured + Main Grid) ----------
  function handleGalleryClick(e) {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const card = btn.closest('.m-card');
    if (!card) return;
    const id = card.dataset.id;
    const act = btn.dataset.act;

    if (act === 'open') {
      closeChapterPopover();
      openMaterialById(id, btn.dataset.anchor || '');
    } else if (act === 'toc') {
      e.stopPropagation();
      if (activePopoverId === id && popoverPinned) {
        closeChapterPopover();
      } else {
        openChapterPopover(id, btn, true);
      }
    } else if (act === 'fav') {
      const on = toggleSet(fav, 'study:fav', id);
      renderFilters();
      renderMaterials();
      pulseCardButton(id, 'fav');
      showToast(on ? '已加入收藏' : '已取消收藏');
    } else if (act === 'done') {
      const on = toggleSet(done, 'study:done', id);
      renderHero();
      renderFilters();
      renderMaterials();
      pulseCardButton(id, 'done');
      showToast(on ? '已标记为掌握' : '已移回待复习');
    }
  }

  function pulseCardButton(id, act) {
    const card = [...document.querySelectorAll('.m-card')].find((c) => c.dataset.id === id);
    const btn = card?.querySelector(`[data-act="${act}"]`);
    if (!btn) return;
    btn.classList.add('just-toggled');
    setTimeout(() => btn.classList.remove('just-toggled'), 460);
  }

  $('featuredList').addEventListener('click', handleGalleryClick);
  $('materialList').addEventListener('click', handleGalleryClick);

  function toggleSet(set, key, id) {
    const on = !set.has(id);
    on ? set.add(id) : set.delete(id);
    saveSet(key, set);
    return on;
  }

  // ---------- iOS 26 Floating Liquid Glass Chapter Quick-Preview Popover ----------
  let activePopoverId = '';
  let activePopoverTrigger = null;
  let popoverPinned = false;
  let hoverOpenTimer = null;
  let hoverCloseTimer = null;

  function openChapterPopover(id, triggerEl, pinned = false) {
    clearTimeout(hoverOpenTimer);
    clearTimeout(hoverCloseTimer);
    const m = ALL_ITEMS.find((x) => x.id === id);
    if (!m || !Array.isArray(m.sections) || !m.sections.length) return;

    const subj = SUBJ_MAP[m.subject] || { color: 'cobalt' };
    const pop = $('chapPopover');
    const backdrop = $('chapPopoverBackdrop');

    if (activePopoverTrigger && activePopoverTrigger !== triggerEl) {
      activePopoverTrigger.classList.remove('is-open');
      activePopoverTrigger.setAttribute('aria-expanded', 'false');
    }

    activePopoverId = id;
    activePopoverTrigger = triggerEl;
    popoverPinned = pinned;
    triggerEl.classList.add('is-open');
    triggerEl.setAttribute('aria-expanded', 'true');

    pop.dataset.color = subj.color || 'cobalt';
    $('cpTitle').textContent = m.title;
    $('cpCount').textContent = `${m.sections.length} 节`;
    $('cpList').innerHTML = m.sections
      .map(
        (sec, idx) =>
          `<button class="cp-item" type="button" role="menuitem" data-jump-id="${esc(m.id)}" data-jump-anchor="${esc(sec.id || '')}">
            <span class="cp-num">${String(idx + 1).padStart(2, '0')}</span>
            <span class="cp-item-txt">${esc(sec.title)}</span>
            <svg class="ic-xs cp-arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 3.5L10.5 8L6 12.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>`
      )
      .join('');

    pop.hidden = false;
    backdrop.hidden = !pinned;

    // Smart viewport positioning on desktop
    if (window.innerWidth > 768) {
      const rect = triggerEl.getBoundingClientRect();
      const popW = Math.min(370, window.innerWidth - 24);
      const popH = Math.min(pop.offsetHeight || 340, window.innerHeight * 0.64);
      let left = rect.left;
      if (left + popW > window.innerWidth - 14) {
        left = window.innerWidth - popW - 14;
      }
      left = Math.max(12, left);

      const spaceBelow = window.innerHeight - rect.bottom - 14;
      const spaceAbove = rect.top - 14;
      let top = rect.bottom + 8;
      let origin = 'top left';
      if (spaceBelow < popH && spaceAbove > spaceBelow) {
        top = Math.max(12, rect.top - popH - 8);
        origin = 'bottom left';
      }
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;
      pop.style.transformOrigin = origin;
    } else {
      pop.style.left = '';
      pop.style.top = '';
      pop.style.transformOrigin = '';
    }
  }

  function closeChapterPopover() {
    clearTimeout(hoverOpenTimer);
    clearTimeout(hoverCloseTimer);
    const pop = $('chapPopover');
    const backdrop = $('chapPopoverBackdrop');
    if (pop) pop.hidden = true;
    if (backdrop) backdrop.hidden = true;
    if (activePopoverTrigger) {
      activePopoverTrigger.classList.remove('is-open');
      activePopoverTrigger.setAttribute('aria-expanded', 'false');
      activePopoverTrigger = null;
    }
    activePopoverId = '';
    popoverPinned = false;
  }

  $('chapPopoverBackdrop').addEventListener('click', closeChapterPopover);
  $('chapPopover').addEventListener('click', (e) => {
    const item = e.target.closest('[data-jump-id]');
    if (!item) return;
    const id = item.dataset.jumpId;
    const anchor = item.dataset.jumpAnchor || '';
    closeChapterPopover();
    openMaterialById(id, anchor);
  });

  // Desktop hover-intent for Chapter Quick-Preview Popover
  if (isFinePointer) {
    const handleHoverOver = (e) => {
      const trigger = e.target.closest('.mc-toc-btn');
      if (!trigger) return;
      clearTimeout(hoverCloseTimer);
      if (activePopoverId === trigger.dataset.id) return;
      clearTimeout(hoverOpenTimer);
      hoverOpenTimer = setTimeout(() => {
        openChapterPopover(trigger.dataset.id, trigger, false);
      }, 130);
    };
    const handleHoverOut = (e) => {
      const trigger = e.target.closest('.mc-toc-btn');
      if (!trigger) return;
      clearTimeout(hoverOpenTimer);
      if (popoverPinned) return;
      hoverCloseTimer = setTimeout(() => {
        closeChapterPopover();
      }, 200);
    };
    ['featuredList', 'materialList'].forEach((listId) => {
      $(listId).addEventListener('pointerover', handleHoverOver);
      $(listId).addEventListener('pointerout', handleHoverOut);
    });
    $('chapPopover').addEventListener('pointerenter', () => {
      clearTimeout(hoverCloseTimer);
    });
    $('chapPopover').addEventListener('pointerleave', () => {
      if (popoverPinned) return;
      hoverCloseTimer = setTimeout(closeChapterPopover, 160);
    });
  }

  // ---------- Spotlight Global Command Search ----------
  let spotlightItems = [];
  let spotlightActiveIdx = 0;

  function openSpotlight() {
    closeChapterPopover();
    const modal = $('spotlightModal');
    modal.hidden = false;
    const input = $('spotlightInput');
    input.value = query;
    $('spotlightClear').hidden = !input.value;
    renderSpotlightResults(input.value.trim());
    requestAnimationFrame(() => {
      input.focus();
      input.select();
    });
  }

  function closeSpotlight() {
    $('spotlightModal').hidden = true;
  }

  function renderSpotlightResults(q) {
    const container = $('spotlightResults');
    const stat = $('spotlightStat');
    spotlightItems = [];
    spotlightActiveIdx = 0;

    if (!q) {
      // Quick curated suggestions when empty
      const seasonMats = materialsInSeason(activeExam);
      const picks = seasonMats.filter((m) => m.pinned || m.essential).slice(0, 5);
      const fallbackPicks = picks.length ? picks : seasonMats.slice(0, 5);

      fallbackPicks.forEach((m) => {
        spotlightItems.push({ kind: 'mat', m, anchor: '' });
      });

      const html = `<div class="sp-group-title">推荐</div>` + spotlightItems
        .map((it, idx) => {
          const subj = SUBJ_MAP[it.m.subject] || { name: it.m.subject, code: it.m.subject, color: 'cobalt' };
          return `<button class="sp-item${idx === 0 ? ' is-active' : ''}" type="button" role="option" data-sp-idx="${idx}" data-color="${esc(subj.color || 'cobalt')}">
            <span class="sp-item-dot" aria-hidden="true"></span>
            <span class="sp-item-body">
              <span class="sp-item-title">${esc(it.m.title)}</span>
              <span class="sp-item-sub">${esc(subj.name)} · ${(it.m.sections || []).length} 个专题</span>
            </span>
            <span class="sp-item-tag">${esc(subj.code || '')}</span>
          </button>`;
        })
        .join('');

      container.innerHTML = html || `<div class="sp-empty">无结果</div>`;
      stat.textContent = `${ALL_ITEMS.length} 份讲义`;
      return;
    }

    const needle = q.toLowerCase();
    const sectionHits = [];
    const matHits = [];

    for (const m of ALL_ITEMS) {
      const inSeason = !activeExam || !Array.isArray(m.exams) || !m.exams.length || m.exams.includes(activeExam);
      // Direct chapter hits (up to 2 per material)
      let secCount = 0;
      for (const sec of m.sections || []) {
        if (sec.id && String(sec.title || '').toLowerCase().includes(needle)) {
          sectionHits.push({ kind: 'sec', m, sec, inSeason });
          secCount += 1;
          if (secCount >= 2) break;
        }
      }
      const match = matchItem(m, q);
      if (match.ok) {
        matHits.push({ kind: 'mat', m, match, inSeason });
      }
    }

    // Prioritize current season matches first
    sectionHits.sort((a, b) => Number(b.inSeason) - Number(a.inSeason));
    matHits.sort((a, b) => Number(b.inSeason) - Number(a.inSeason));

    const parts = [];
    if (sectionHits.length) {
      parts.push(`<div class="sp-group-title">直达章节</div>`);
      sectionHits.slice(0, 6).forEach((entry) => {
        const idx = spotlightItems.length;
        spotlightItems.push({ kind: 'sec', m: entry.m, anchor: entry.sec.id });
        const subj = SUBJ_MAP[entry.m.subject] || { name: entry.m.subject, code: entry.m.subject, color: 'cobalt' };
        parts.push(`<button class="sp-item${idx === 0 ? ' is-active' : ''}" type="button" role="option" data-sp-idx="${idx}" data-color="${esc(subj.color || 'cobalt')}">
          <span class="sp-item-dot" aria-hidden="true"></span>
          <span class="sp-item-body">
            <span class="sp-item-title">${highlight(entry.sec.title, q)}</span>
            <span class="sp-item-sub">${esc(entry.m.title)}</span>
          </span>
          <span class="sp-item-tag">章节直达</span>
        </button>`);
      });
    }

    if (matHits.length) {
      parts.push(`<div class="sp-group-title">匹配讲义</div>`);
      matHits.slice(0, 8).forEach((entry) => {
        const idx = spotlightItems.length;
        const anchor = entry.match.where === 'section' ? (entry.match.anchor || '') : '';
        spotlightItems.push({ kind: 'mat', m: entry.m, anchor });
        const subj = SUBJ_MAP[entry.m.subject] || { name: entry.m.subject, code: entry.m.subject, color: 'cobalt' };
        const subText = entry.match.hit ? highlight(entry.match.hit, q) : esc(entry.m.summary || subj.name);
        parts.push(`<button class="sp-item${idx === 0 ? ' is-active' : ''}" type="button" role="option" data-sp-idx="${idx}" data-color="${esc(subj.color || 'cobalt')}">
          <span class="sp-item-dot" aria-hidden="true"></span>
          <span class="sp-item-body">
            <span class="sp-item-title">${highlight(entry.m.title, q)}</span>
            <span class="sp-item-sub">${subText}</span>
          </span>
          <span class="sp-item-tag">${esc(subj.code || '')}</span>
        </button>`);
      });
    }

    if (!spotlightItems.length) {
      container.innerHTML = `<div class="sp-empty">未找到「<b>${esc(q)}</b>」</div>`;
      stat.textContent = '0 条结果';
      return;
    }

    container.innerHTML = parts.join('');
    stat.textContent = `${spotlightItems.length} 条结果`;
  }

  function updateSpotlightSelection(nextIdx) {
    if (!spotlightItems.length) return;
    spotlightActiveIdx = (nextIdx + spotlightItems.length) % spotlightItems.length;
    const rows = [...$('spotlightResults').querySelectorAll('[data-sp-idx]')];
    rows.forEach((r) => {
      const active = Number(r.dataset.spIdx) === spotlightActiveIdx;
      r.classList.toggle('is-active', active);
      if (active) r.scrollIntoView({ block: 'nearest' });
    });
  }

  function activateSpotlightItem(idx) {
    const it = spotlightItems[idx];
    if (!it) return;
    closeSpotlight();
    openMaterialById(it.m.id, it.anchor || '');
  }

  $('spotlightBtn').addEventListener('click', openSpotlight);
  $('footSearchBtn')?.addEventListener('click', openSpotlight);
  $('spotlightModal').querySelectorAll('[data-close-spotlight]').forEach((el) => {
    el.addEventListener('click', closeSpotlight);
  });
  $('spotlightInput').addEventListener('input', (e) => {
    const val = e.target.value;
    $('spotlightClear').hidden = !val;
    renderSpotlightResults(val.trim());
  });
  $('spotlightClear').addEventListener('click', () => {
    const inp = $('spotlightInput');
    inp.value = '';
    $('spotlightClear').hidden = true;
    renderSpotlightResults('');
    inp.focus();
  });
  $('spotlightInput').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      updateSpotlightSelection(spotlightActiveIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      updateSpotlightSelection(spotlightActiveIdx - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      activateSpotlightItem(spotlightActiveIdx);
    }
  });
  $('spotlightResults').addEventListener('click', (e) => {
    const row = e.target.closest('[data-sp-idx]');
    if (!row) return;
    activateSpotlightItem(Number(row.dataset.spIdx));
  });

  // ---------- Immersive Sanctuary Reader ----------
  let activeReaderId = '';
  let pendingAnchor = '';
  let readerCollapsed = false;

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

  function syncIframeTheme() {
    const t = resolvedReaderTheme();
    const readerEl = $('reader');
    if (readerEl) readerEl.dataset.readerTheme = t;
    const frame = $('rFrame');
    if (!frame || $('reader').hidden) return;
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.documentElement) return;
      doc.documentElement.dataset.theme = t;
      const metaScheme = doc.querySelector('meta[name="color-scheme"]');
      if (metaScheme) metaScheme.setAttribute('content', t);
    } catch { /* pdf or cross-origin */ }
  }

  function updateReaderThemeButton() {
    const ic = $('rThemeIcon');
    if (!ic) return;
    const t = resolvedReaderTheme();
    ic.innerHTML = t === 'dark' ? THEME_META.light.icon : THEME_META.dark.icon;
  }

  function wireIframeHelpers() {
    const frame = $('rFrame');
    try {
      const doc = frame.contentDocument;
      if (!doc) return;
      doc.documentElement.classList.add('in-study-reader');
      const m = ALL_ITEMS.find((x) => x.id === activeReaderId);
      const subj = m && SUBJ_MAP[m.subject];
      if (subj?.color) doc.documentElement.dataset.subjectColor = subj.color;
      syncIframeTheme();
      doc.querySelectorAll('a[href="../index.html"], a[href="./index.html"]').forEach((a) => {
        a.addEventListener('click', (ev) => {
          ev.preventDefault();
          location.hash = '';
        });
      });
    } catch { /* cross-origin or pdf */ }
  }

  $('rFrame').addEventListener('load', () => {
    wireIframeHelpers();
    if (pendingAnchor) {
      const target = pendingAnchor;
      pendingAnchor = '';
      scrollIframeToAnchor(target);
    }
  });

  function setReaderCollapsed(collapsed) {
    readerCollapsed = collapsed;
    $('reader').classList.toggle('is-collapsed', collapsed);
    $('readerBar').hidden = collapsed;
    $('readerMiniPill').hidden = !collapsed;
    if (collapsed) closeTocMenu();
  }

  function updateReaderButtons(id) {
    const isFav = fav.has(id);
    const isDone = done.has(id);
    const favBtn = $('rFav');
    const doneBtn = $('rDone');

    favBtn.innerHTML = `${isFav ? ICON_STAR_FILL : ICON_STAR_EMPTY}<span class="rb-lbl">${isFav ? '已收藏' : '收藏'}</span>`;
    favBtn.setAttribute('aria-pressed', String(isFav));
    doneBtn.innerHTML = `${ICON_CHECK}<span class="rb-lbl">${isDone ? '已掌握' : '标记掌握'}</span>`;
    doneBtn.setAttribute('aria-pressed', String(isDone));

    const pos = lastFilteredIds.indexOf(id);
    const hasMulti = lastFilteredIds.length > 1 && pos >= 0;
    $('rNavGroup').hidden = !hasMulti;
    if (hasMulti) {
      $('rPrev').disabled = pos <= 0;
      $('rNext').disabled = pos >= lastFilteredIds.length - 1;
    }
    updateReaderThemeButton();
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
        setReaderCollapsed(false);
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

    closeChapterPopover();
    closeSpotlight();
    const subj = SUBJ_MAP[m.subject] || { name: m.subject, code: m.subject.toUpperCase(), color: 'cobalt' };
    $('readerChrome').dataset.color = subj.color || 'cobalt';
    $('rSubj').textContent = subj.name;
    $('rTitle').textContent = m.title;
    $('rEss').hidden = !m.essential;

    const baseUrl = fileUrl(m.file);
    const url = m.v ? `${baseUrl}?v=${encodeURIComponent(m.v)}` : baseUrl;
    $('rOpen').href = url;
    $('rPdfBar').hidden = m.type !== 'pdf';
    if (m.type === 'pdf') $('rPdfLink').href = url;

    const secs = Array.isArray(m.sections) ? m.sections.filter((s) => s.id) : [];
    $('rTocWrap').hidden = secs.length === 0;
    closeTocMenu();
    if (secs.length) {
      $('rTocMenu').innerHTML = secs
        .map(
          (s, i) =>
            `<button class="r-toc-item" type="button" data-toc-id="${esc(s.id)}">
              <span class="cp-num">${String(i + 1).padStart(2, '0')}</span>
              <span>${esc(s.title)}</span>
            </button>`
        )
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

    setReaderCollapsed(false);
    updateReaderButtons(m.id);
    $('reader').hidden = false;
    document.body.style.overflow = 'hidden';
    $('rBack').focus();
  }

  $('rBack').addEventListener('click', () => { location.hash = ''; });
  $('rMiniBack').addEventListener('click', () => { location.hash = ''; });
  $('rCollapse').addEventListener('click', () => setReaderCollapsed(true));
  $('rExpand').addEventListener('click', () => setReaderCollapsed(false));
  $('rFav').addEventListener('click', () => {
    if (!activeReaderId) return;
    const on = toggleSet(fav, 'study:fav', activeReaderId);
    updateReaderButtons(activeReaderId);
    showToast(on ? '已收藏讲义' : '已取消收藏');
  });
  $('rDone').addEventListener('click', () => {
    if (!activeReaderId) return;
    const on = toggleSet(done, 'study:done', activeReaderId);
    updateReaderButtons(activeReaderId);
    showToast(on ? '已标记为掌握' : '已移回待复习');
  });
  $('rThemeToggle').addEventListener('click', () => {
    const next = resolvedReaderTheme() === 'dark' ? 'light' : 'dark';
    readerThemeOverride = next;
    saveStr('study:reader-theme', next);
    syncIframeTheme();
    updateReaderThemeButton();
    showToast(next === 'dark' ? '讲义已切换暗色护眼' : '讲义已切换日间纯净');
  });
  $('rPrev').addEventListener('click', () => {
    const pos = lastFilteredIds.indexOf(activeReaderId);
    if (pos > 0) openMaterialById(lastFilteredIds[pos - 1]);
  });
  $('rNext').addEventListener('click', () => {
    const pos = lastFilteredIds.indexOf(activeReaderId);
    if (pos >= 0 && pos < lastFilteredIds.length - 1) openMaterialById(lastFilteredIds[pos + 1]);
  });
  $('rTocBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    const open = $('rTocMenu').hidden;
    $('rTocMenu').hidden = !open;
    $('rTocBtn').setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => {
    if (!$('rTocMenu').hidden && !e.target.closest('#rTocWrap')) closeTocMenu();
  });

  // ---------- My Schedule Sheet ----------
  function openSubjectModal() {
    closeChapterPopover();
    const modal = $('subjectModal');
    const selected = mySubjects.size ? mySubjects : new Set(SUBJECTS.map((s) => s.id));
    $('subjectPickerGrid').innerHTML = SUBJECTS.map(
      (s) =>
        `<label class="pick-tile" data-color="${esc(s.color || 'cobalt')}">
          <input type="checkbox" value="${esc(s.id)}"${selected.has(s.id) ? ' checked' : ''}>
          <span class="pt-left">
            <span class="pt-dot" aria-hidden="true"></span>
            <span class="pt-info">
              <span class="pt-name">${esc(s.name)}</span>
              <span class="pt-en">${esc(s.en || s.code || '')}</span>
            </span>
          </span>
          <span class="pt-check" aria-hidden="true">
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3.5 8.5l3 3 6-6.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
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
    showToast('已显示全部科目');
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
    showToast(mySubjects.size ? `已聚焦 ${mySubjects.size} 门科目` : '已显示全部科目');
  });

  // ---------- Inline Search ----------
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

  // ---------- Anonymous Device ID + Live Class Sprint Pulse ----------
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
    } catch { /* ignore */ }
  }

  function renderStatsBadge() {
    const btn = $('statsBtn');
    const txt = $('statsBtnText');
    const heroPulseBar = $('heroPulseBar');
    const heroPulseTxt = $('heroPulseText');
    const mobileLiveDot = $('mobileLiveDot');

    if (!siteStats || Number(siteStats.visitors_total || 0) <= 0) {
      if (btn) btn.hidden = true;
      if (heroPulseBar) heroPulseBar.hidden = true;
      if (mobileLiveDot) mobileLiveDot.hidden = true;
      return;
    }

    const uv = Number(siteStats.visitors_total || 0);
    const pv = Number(siteStats.views_total || 0);
    const active = Number(siteStats.active_15m || 0);

    if (btn && txt) {
      btn.hidden = false;
      txt.textContent = active > 0 ? `${active} 人在线` : `${uv} 人 · ${pv} 次`;
    }
    if (mobileLiveDot) {
      mobileLiveDot.hidden = active <= 0;
    }
    if (heroPulseBar && heroPulseTxt) {
      heroPulseBar.hidden = false;
      const livePart = active > 0 ? ` · 近 15 分钟 ${active} 人在线` : '';
      heroPulseTxt.textContent = `${uv} 人冲刺 · ${pv} 次阅读${livePart}`;
    }
  }

  function renderStatsModal() {
    const body = $('statsModalBody');
    const note = $('statsUpdatedNote');
    if (!body) return;

    if (!siteStats) {
      body.innerHTML = `<div class="empty-card lg-glass"><h3>暂无实时统计数据</h3></div>`;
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
      <div class="s-kpi">
        <span class="s-kpi-lbl">累计独立设备</span>
        <span class="s-kpi-num">${uvTotal}</span>
        <span class="s-kpi-sub">读过讲义 ${readersTotal} · 近24h ${Number(s.visitors_24h || 0)}</span>
      </div>
      <div class="s-kpi">
        <span class="s-kpi-lbl">今日来访设备</span>
        <span class="s-kpi-num">${uvToday}</span>
        <span class="s-kpi-sub">今日读讲义 ${readersToday} · ${Number(s.views_today || 0)} 次浏览</span>
      </div>
      <div class="s-kpi">
        <span class="s-kpi-lbl">讲义累计打开</span>
        <span class="s-kpi-num">${matPvTotal}</span>
        <span class="s-kpi-sub">今日 ${matPvToday} 次 · 全站 ${pvTotal} 次</span>
      </div>
      <div class="s-kpi is-live-kpi">
        <span class="s-kpi-lbl"><span class="pulse-dot" aria-hidden="true"></span>近 15 分钟在线</span>
        <span class="s-kpi-num">${active15m}</span>
        <span class="s-kpi-sub">实时活跃</span>
      </div>
    </div>`;

    const hours = Array.isArray(s.hourly_today) && s.hourly_today.length === 24 ? s.hourly_today : new Array(24).fill(0);
    const maxHr = Math.max(1, ...hours);
    const nowCstHour = new Date(Date.now() + 8 * 3600e3).getUTCHours();
    const dev = s.devices || { mobile: 0, desktop: 0, tablet: 0 };
    const devTotal = (dev.mobile || 0) + (dev.desktop || 0) + (dev.tablet || 0);
    const pctStr = (n) => (devTotal > 0 ? `${Math.round((n / devTotal) * 100)}%` : '0%');

    const hoursHtml = `<div class="stats-block">
      <div class="stats-sec-head">
        <span class="stats-sec-title">今日 24 小时访问</span>
        <span class="stats-sec-hint" id="hourReadout">${String(nowCstHour).padStart(2, '0')}:00 · ${hours[nowCstHour] || 0} 次</span>
      </div>
      <div class="hours-card">
        <div class="hours-bars">
          ${hours
            .map((v, h) => {
              const ht = v > 0 ? Math.max(10, Math.round((v / maxHr) * 100)) : 5;
              const cls = (h === nowCstHour ? ' is-now' : '') + (v === 0 ? ' is-zero' : '');
              const label = `${String(h).padStart(2, '0')}:00–${String(h).padStart(2, '0')}:59 · ${v} 次浏览`;
              return `<div class="hr-col${cls}" data-hr-label="${esc(label)}" title="${esc(label)}"><span class="hr-bar" style="height:${ht}%"></span></div>`;
            })
            .join('')}
        </div>
        <div class="hours-axis"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span></div>
        <div class="hours-foot">
          <span>手机 ${dev.mobile || 0} (${pctStr(dev.mobile || 0)}) · 电脑 ${dev.desktop || 0} (${pctStr(dev.desktop || 0)})${dev.tablet ? ` · 平板 ${dev.tablet} (${pctStr(dev.tablet)})` : ''}</span>
          <span>统计起点：${esc(s.since || '刚刚')}</span>
        </div>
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
    const rankHtml = `<div class="stats-block">
      <div class="stats-sec-head">
        <span class="stats-sec-title">讲义热度</span>
      </div>
      <div class="rank-list">
        ${rankList
          .map((item, idx) => {
            const subj = SUBJ_MAP[item.m.subject] || { code: item.m.subject, color: 'cobalt' };
            const pct = item.views > 0 ? Math.max(5, Math.round((item.views / maxViews) * 100)) : 0;
            const topCls = idx === 0 ? 'top1' : idx === 1 ? 'top2' : idx === 2 ? 'top3' : '';
            const numText = item.views > 0
              ? `${item.readers} 人 · ${item.views} 次${item.today > 0 ? ` (+${item.today})` : ''}`
              : '等待首刷';
            return `<button class="rank-row" type="button" data-open-id="${esc(item.m.id)}" data-color="${esc(subj.color || 'cobalt')}">
              <div class="rank-top">
                <div class="rank-left">
                  <span class="rank-no ${topCls}">${idx + 1}</span>
                  <span class="rank-name">${esc(item.m.title)}</span>
                </div>
                <span class="rank-nums">${esc(numText)}</span>
              </div>
              <div class="rank-track"><span class="rank-fill" style="width:${pct}%"></span></div>
            </button>`;
          })
          .join('')}
      </div>
    </div>`;

    body.innerHTML = kpiHtml + hoursHtml + rankHtml;

    const readout = $('hourReadout');
    body.querySelectorAll('[data-hr-label]').forEach((col) => {
      const update = () => {
        if (readout) readout.textContent = col.dataset.hrLabel;
      };
      col.addEventListener('pointerenter', update);
      col.addEventListener('click', update);
    });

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
    closeChapterPopover();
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
    } catch { /* local dev without stats.json */ } finally {
      if (isManual && btn) {
        btn.disabled = false;
        btn.textContent = '刷新数据';
      }
    }
  }

  $('statsBtn').addEventListener('click', openStatsModal);
  $('heroPulseBtn').addEventListener('click', () => {
    if (siteStats) openStatsModal();
    else $('deck').scrollIntoView({ behavior: 'smooth' });
  });
  $('statsModal').querySelectorAll('[data-close-stats]').forEach((el) => el.addEventListener('click', closeStatsModal));
  $('statsRefreshBtn').addEventListener('click', () => fetchStats(true));

  // ---------- Theme Toggle ----------
  $('themeBtn').addEventListener('click', () => {
    const idx = THEME_ORDER.indexOf(themeMode);
    themeMode = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    saveStr('study:theme', themeMode);
    applyTheme(true);
  });

  // ---------- Mobile iOS 26 Floating Dock Interactions ----------
  $('mobileDock').addEventListener('click', (e) => {
    const btn = e.target.closest('.md-item');
    if (!btn) return;
    const act = btn.dataset.md;
    if (act === 'home') {
      syncMobileDockThumb('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (act === 'deck') {
      syncMobileDockThumb('deck');
      $('deck').scrollIntoView({ behavior: 'smooth' });
    } else if (act === 'search') {
      openSpotlight();
    } else if (act === 'stats') {
      openStatsModal();
    } else if (act === 'subjects') {
      openSubjectModal();
    }
  });

  // ---------- Pointer-Tracking Liquid Glass Specular Sheen (rAF Throttled) ----------
  if (isFinePointer && !prefersReducedMotion) {
    let pendingPointer = null;
    document.addEventListener(
      'pointermove',
      (e) => {
        const glass = e.target.closest('.lg-glass');
        if (!glass) return;
        pendingPointer = { glass, x: e.clientX, y: e.clientY };
        requestAnimationFrame(() => {
          if (!pendingPointer) return;
          const { glass: g, x, y } = pendingPointer;
          pendingPointer = null;
          const rect = g.getBoundingClientRect();
          g.style.setProperty('--mx', `${Math.round(x - rect.left)}px`);
          g.style.setProperty('--my', `${Math.round(y - rect.top)}px`);
        });
      },
      { passive: true }
    );
  }

  // ---------- Scroll Choreography: Dynamic Nav Island Polarity + Hero Depth ----------
  let scrollRaf = 0;
  function updateNavPolarity() {
    const navWrap = $('navWrap');
    const mobileDockWrap = $('mobileDockWrap');
    const heroStage = $('heroStage');
    if (!navWrap || !heroStage) return;
    if (themeMode === 'dark') {
      navWrap.dataset.polarity = 'dark';
      if (mobileDockWrap) mobileDockWrap.dataset.polarity = 'dark';
      return;
    }
    if (themeMode === 'light') {
      navWrap.dataset.polarity = 'light';
      if (mobileDockWrap) mobileDockWrap.dataset.polarity = 'light';
      return;
    }
    // Flagship dual-stage: smoothly transition polarity right at the Hero -> Gallery threshold
    const rect = heroStage.getBoundingClientRect();
    navWrap.dataset.polarity = rect.bottom > 108 ? 'dark' : 'light';
    if (mobileDockWrap) {
      mobileDockWrap.dataset.polarity = rect.bottom > window.innerHeight - 64 ? 'dark' : 'light';
    }
  }

  function onScrollFrame() {
    scrollRaf = 0;
    updateNavPolarity();

    const heroStage = $('heroStage');
    const heroInner = heroStage?.querySelector('.hero-inner');
    if (heroStage && heroInner && !prefersReducedMotion && window.innerWidth > 768) {
      const h = heroStage.offsetHeight || 720;
      const p = Math.max(0, Math.min(1, window.scrollY / (h * 0.92)));
      heroInner.style.transform = `translate3d(0, ${(p * 28).toFixed(1)}px, 0) scale(${(1 - p * 0.035).toFixed(4)})`;
      heroInner.style.opacity = String(Math.max(0.28, 1 - p * 0.78).toFixed(3));
    } else if (heroInner) {
      heroInner.style.transform = '';
      heroInner.style.opacity = '';
    }

    // Sync mobile bottom dock highlight between overview & deck
    if (window.innerWidth <= 768) {
      const deckRect = $('deck').getBoundingClientRect();
      syncMobileDockThumb(deckRect.top < window.innerHeight * 0.45 ? 'deck' : 'home');
    }
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(onScrollFrame);
      if (activePopoverId && !popoverPinned) closeChapterPopover();
    },
    { passive: true }
  );

  window.addEventListener('resize', () => {
    updateNavPolarity();
    syncSegThumb($('examSwitch'), true);
    syncSegThumb($('subjectTabs'), true);
    syncMobileDockThumb(
      $('deck').getBoundingClientRect().top < window.innerHeight * 0.45 ? 'deck' : 'home',
      true
    );
    if (activePopoverId) closeChapterPopover();
  });

  // ---------- Keyboard Shortcuts (⌘K, /, Esc) ----------
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (!$('reader').hidden) return;
      if ($('spotlightModal').hidden) openSpotlight();
      else closeSpotlight();
      return;
    }

    if (e.key === 'Escape') {
      if (!$('chapPopover').hidden) return closeChapterPopover();
      if (!$('rTocMenu').hidden) return closeTocMenu();
      if (!$('spotlightModal').hidden) return closeSpotlight();
      if (!$('statsModal').hidden) return closeStatsModal();
      if (!$('subjectModal').hidden) return closeSubjectModal();
      if (!$('reader').hidden) location.hash = '';
      return;
    }

    if (
      e.key === '/' &&
      $('reader').hidden &&
      $('spotlightModal').hidden &&
      $('subjectModal').hidden &&
      $('statsModal').hidden &&
      document.activeElement?.tagName !== 'INPUT' &&
      document.activeElement?.tagName !== 'TEXTAREA'
    ) {
      e.preventDefault();
      openSpotlight();
    }
  });

  // ---------- Hash & Cross-Tab Storage Sync ----------
  window.addEventListener('hashchange', syncRoute);
  window.addEventListener('storage', () => {
    fav = loadSet('study:fav');
    done = loadSet('study:done');
    mySubjects = loadSet('study:my-subjects');
    renderAll();
    if (activeReaderId) updateReaderButtons(activeReaderId);
  });

  // ---------- Boot ----------
  function renderAll() {
    renderChrome();
    renderHero();
    renderFilters();
    renderMaterials();
    renderStatsBadge();
  }

  applyTheme(false);
  renderAll();
  updateNavPolarity();
  requestAnimationFrame(() => updateNavPolarity());
  syncMobileDockThumb('home', true);
  sendPing('home');
  syncRoute();
  fetchStats();

  setInterval(() => {
    renderChrome();
    renderHero();
  }, 60e3);
  setInterval(() => fetchStats(), 120e3);
})();
