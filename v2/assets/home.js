/* ==========================================================================
   OpenPH v2 — Home Launcher & Interactive Flagship Workbench
   Spotlight Search · Tool Dock · IB 45 / AP Curve / Weighted GPA / Schedule
   ========================================================================== */

(function () {
  "use strict";

  const IB_KEY = "openph_v2_ib_state";
  const GPA_KEY = "openph_v2_gpa_state";

  const DEFAULT_IB = {
    target: 40,
    bonus: 2,
    subjects: [
      { name: "Math AA", level: "HL", score: 6 },
      { name: "Physics", level: "HL", score: 6 },
      { name: "Economics", level: "HL", score: 6 },
      { name: "Chinese A", level: "SL", score: 7 },
      { name: "English B", level: "SL", score: 6 },
      { name: "Chemistry", level: "SL", score: 6 }
    ]
  };

  const DEFAULT_GPA = [
    { name: "AP Calculus BC", tier: "ap", grade: "A" },
    { name: "AP Physics C", tier: "ap", grade: "A-" },
    { name: "Honors English 11", tier: "honors", grade: "A" },
    { name: "World History", tier: "regular", grade: "A-" }
  ];

  const GRADE_POINTS = {
    "A+": 4.0, "A": 4.0, "A-": 3.7,
    "B+": 3.3, "B": 3.0, "B-": 2.7,
    "C+": 2.3, "C": 2.0
  };
  const TIER_BONUS = { regular: 0, honors: 0.5, ap: 1.0 };

  let activeToolFilter = "all";
  let ibState = loadJSON(IB_KEY, structuredCloneFallback(DEFAULT_IB));
  let gpaRows = loadJSON(GPA_KEY, structuredCloneFallback(DEFAULT_GPA));
  let apSubjectKey = "calc_bc";
  let apMcq = 31;
  let apFrq = 36;
  let selectedCourses = new Set(["c-calc", "c-chin", "c-phys", "c-chem"]);

  function structuredCloneFallback(obj) {
    return JSON.parse(JSON.stringify(obj));
  }
  function loadJSON(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  /* ---------- 1. Spotlight Live Search ---------- */
  function initSearch() {
    const input = document.getElementById("home-search-input");
    const clearBtn = document.getElementById("home-search-clear");
    const dropdown = document.getElementById("home-search-results");
    const shell = document.getElementById("home-search-shell");
    if (!input || !dropdown) return;

    function update() {
      const val = input.value;
      clearBtn.classList.toggle("visible", val.length > 0);
      if (!val.trim()) {
        dropdown.classList.remove("open");
        dropdown.innerHTML = "";
        return;
      }
      const res = window.OpenPH.queryAll(val);
      dropdown.innerHTML = window.OpenPH.renderSearchMarkup(res);
      dropdown.classList.add("open");
    }

    input.addEventListener("input", update);
    input.addEventListener("focus", () => {
      if (input.value.trim()) update();
    });
    clearBtn.addEventListener("click", () => {
      input.value = "";
      update();
      input.focus();
    });
    document.addEventListener("click", (e) => {
      if (!shell.contains(e.target)) dropdown.classList.remove("open");
    });
    dropdown.addEventListener("click", (e) => {
      const item = e.target.closest("[data-sr-tool]");
      if (item && item.dataset.srTool) {
        e.preventDefault();
        switchWorkbenchTab(item.dataset.srTool);
        dropdown.classList.remove("open");
        document.getElementById("workbench").scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  /* ---------- 2. Tool Dock & Quick Filter ---------- */
  function renderToolDock() {
    const grid = document.getElementById("tool-dock-grid");
    const countEl = document.getElementById("tool-dock-count");
    if (!grid) return;

    const lang = window.OpenPH.state.lang;
    const t = window.OpenPH.t;
    const list = window.OPENPH_DATA.tools.filter((tool) => {
      if (activeToolFilter === "all") return true;
      return tool.tags.includes(activeToolFilter);
    });

    countEl.textContent = t(`${list.length} 个工具`, `${list.length} tools`);

    grid.innerHTML = list.map((tool) => {
      const copy = tool[lang];
      const nudged = window.OpenPH.state.nudges.includes(tool.id);
      const nudgeCount = tool.nudges + (nudged ? 1 : 0);
      const metaText = tool.live
        ? t(`${tool.verifiedUsers} 位认证同学用过`, `${tool.verifiedUsers} verified users`)
        : t(`${nudgeCount} 人已催更`, `${nudgeCount} upvotes`);

      const actionHtml = tool.live
        ? `<span class="tool-action">${copy.cta} →</span>`
        : `<button type="button" class="tool-action nudge-btn ${nudged ? "nudged" : ""}" data-nudge="${tool.id}">▲ ${copy.cta} ${nudgeCount}</button>`;

      const tagClass = tool.live ? "tag-brand" : (tool.tone === "signal" ? "tag-signal" : "tag-neutral");

      if (tool.href) {
        return `<a class="tool-card ${tool.featured ? "is-featured" : ""}" href="${tool.href}">
          <div class="tool-card-top">
            <span class="tool-ico ico-${tool.tone}" aria-hidden="true">${tool.glyph}</span>
            <span class="tag ${tagClass}">${copy.badge}</span>
          </div>
          <div>
            <div class="tool-title">${copy.name}</div>
            <div class="tool-desc">${copy.desc}</div>
          </div>
          <div class="tool-foot"><span>${metaText}</span>${actionHtml}</div>
        </a>`;
      }

      return `<div class="tool-card ${tool.featured ? "is-featured" : ""}" data-tool-card="${tool.workbenchTab || ""}" role="${tool.workbenchTab ? "button" : "article"}" tabindex="${tool.workbenchTab ? "0" : "-1"}" style="${tool.workbenchTab ? "cursor:pointer" : ""}">
        <div class="tool-card-top">
          <span class="tool-ico ico-${tool.tone}" aria-hidden="true">${tool.glyph}</span>
          <span class="tag ${tagClass}">${copy.badge}</span>
        </div>
        <div>
          <div class="tool-title">${copy.name}</div>
          <div class="tool-desc">${copy.desc}</div>
        </div>
        <div class="tool-foot"><span>${metaText}</span>${actionHtml}</div>
      </div>`;
    }).join("");

    grid.querySelectorAll("[data-tool-card]").forEach((card) => {
      const tab = card.dataset.toolCard;
      if (!tab) return;
      const activate = () => {
        switchWorkbenchTab(tab);
        document.getElementById("workbench").scrollIntoView({ behavior: "smooth", block: "start" });
      };
      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-nudge]")) return;
        activate();
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      });
    });

    grid.querySelectorAll("[data-nudge]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        window.OpenPH.toggleNudge(btn.dataset.nudge);
      });
    });
  }

  function initFilterChips() {
    const wrap = document.getElementById("tool-filter-chips");
    if (!wrap) return;
    wrap.addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      activeToolFilter = chip.dataset.filter;
      wrap.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
      renderToolDock();
    });
  }

  /* ---------- 3. Workbench Tabs ---------- */
  function switchWorkbenchTab(tab) {
    document.querySelectorAll("[data-wb-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.wbTab === tab);
    });
    document.querySelectorAll(".wb-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `panel-${tab}`);
    });
    const titleEl = document.getElementById("wb-active-title");
    const t = window.OpenPH.t;
    const titles = {
      ib: t("IB Diploma 45 分预估与反推", "IB Diploma 45-Point Planner"),
      ap: t("AP 考试容错率与 5 分线估算", "AP Curve & Score Estimator"),
      gpa: t("PH 加权 / 未加权 GPA 计算器", "Weighted & Unweighted GPA"),
      schedule: t("选课时间冲突检查器（交互演示）", "Schedule Conflict Checker (Demo)")
    };
    if (titleEl && titles[tab]) titleEl.textContent = titles[tab];
  }

  /* ---------- 3A. IB 45 Calculator ---------- */
  function renderIB() {
    const list = document.getElementById("ib-subject-list");
    if (!list) return;
    const t = window.OpenPH.t;

    const subjectHtml = ibState.subjects.map((s, idx) => `
      <li>
        <div class="subj-meta">
          <span class="subj-name">${s.name}</span>
          <button type="button" class="lvl-toggle ${s.level === "HL" ? "hl" : ""}" data-ib-lvl="${idx}" title="${t("点击切换 HL / SL", "Toggle HL / SL")}">${s.level}</button>
        </div>
        <span class="stepper">
          <button type="button" data-ib-step="${idx}" data-delta="-1" ${s.score <= 1 ? "disabled" : ""} aria-label="Decrease ${s.name}">−</button>
          <output>${s.score}</output>
          <button type="button" data-ib-step="${idx}" data-delta="1" ${s.score >= 7 ? "disabled" : ""} aria-label="Increase ${s.name}">+</button>
        </span>
      </li>
    `).join("");

    const bonusHtml = `
      <li>
        <div class="subj-meta">
          <span class="subj-name" style="color:var(--ink-2)">${t("TOK + EE 核心加分", "TOK + EE Core Bonus")}</span>
        </div>
        <span class="stepper">
          <button type="button" data-ib-bonus="-1" ${ibState.bonus <= 0 ? "disabled" : ""} aria-label="Decrease bonus">−</button>
          <output>${ibState.bonus}</output>
          <button type="button" data-ib-bonus="1" ${ibState.bonus >= 3 ? "disabled" : ""} aria-label="Increase bonus">+</button>
        </span>
      </li>
    `;

    list.innerHTML = subjectHtml + bonusHtml;

    const total = ibState.subjects.reduce((acc, s) => acc + s.score, 0) + ibState.bonus;
    const hlTotal = ibState.subjects.filter((s) => s.level === "HL").reduce((acc, s) => acc + s.score, 0);
    const target = Number(ibState.target) || 40;

    document.getElementById("ib-target-select").value = String(target);
    document.getElementById("ib-total-num").textContent = total;
    document.getElementById("ib-meter-fill").style.width = `${Math.min(100, (total / 45) * 100).toFixed(1)}%`;
    document.getElementById("ib-meter-target").style.left = `${Math.min(100, (target / 45) * 100).toFixed(1)}%`;

    const adviceEl = document.getElementById("ib-advice");
    const diff = target - total;
    if (diff <= 0) {
      adviceEl.className = "advice-box reached";
      adviceEl.textContent = t(
        `已达到 ${target} 分目标（超出 ${Math.abs(diff)} 分）！当前 HL 总分 ${hlTotal}，保持节奏即可。`,
        `Target ${target} reached (+${Math.abs(diff)} margin). Current HL sum: ${hlTotal}.`
      );
    } else {
      adviceEl.className = "advice-box";
      const candidates = ibState.subjects
        .filter((s) => s.score < 7)
        .sort((a, b) => (a.level === "HL" ? -1 : 1) || a.score - b.score)
        .slice(0, 2)
        .map((s) => s.name);
      const hint = candidates.length
        ? t(`优先把 ${candidates.join(" / ")} 往上提分最稳妥`, `Focusing on ${candidates.join(" / ")} gives the cleanest lift`)
        : t("可从 TOK + EE 核心加分争取最后冲刺", "Aim for higher TOK + EE matrix bonus");
      adviceEl.textContent = t(
        `距离目标 ${target} 分还差 ${diff} 分（当前 HL 总分 ${hlTotal}）。建议：${hint}。`,
        `${diff} point(s) short of ${target} (HL sum: ${hlTotal}). Tip: ${hint}.`
      );
    }

    list.querySelectorAll("[data-ib-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.ibStep);
        const delta = Number(btn.dataset.delta);
        ibState.subjects[idx].score = Math.max(1, Math.min(7, ibState.subjects[idx].score + delta));
        saveJSON(IB_KEY, ibState);
        renderIB();
      });
    });
    list.querySelectorAll("[data-ib-lvl]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.ibLvl);
        ibState.subjects[idx].level = ibState.subjects[idx].level === "HL" ? "SL" : "HL";
        saveJSON(IB_KEY, ibState);
        renderIB();
      });
    });
    list.querySelectorAll("[data-ib-bonus]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ibState.bonus = Math.max(0, Math.min(3, ibState.bonus + Number(btn.dataset.ibBonus)));
        saveJSON(IB_KEY, ibState);
        renderIB();
      });
    });
  }

  /* ---------- 3B. AP Curve Estimator ---------- */
  function initAP() {
    const sel = document.getElementById("ap-subject-select");
    if (!sel) return;
    sel.innerHTML = Object.entries(window.OPENPH_DATA.apCurves)
      .map(([k, v]) => `<option value="${k}">${v.name}</option>`)
      .join("");
    sel.value = apSubjectKey;

    const mcqSlider = document.getElementById("ap-mcq-slider");
    const frqSlider = document.getElementById("ap-frq-slider");

    function syncBounds() {
      const cfg = window.OPENPH_DATA.apCurves[apSubjectKey];
      mcqSlider.max = cfg.mcqMax;
      frqSlider.max = cfg.frqMax;
      apMcq = Math.min(cfg.mcqMax, Math.round(cfg.mcqMax * 0.72));
      apFrq = Math.min(cfg.frqMax, Math.round(cfg.frqMax * 0.68));
      mcqSlider.value = apMcq;
      frqSlider.value = apFrq;
      renderAP();
    }

    sel.addEventListener("change", () => {
      apSubjectKey = sel.value;
      syncBounds();
    });
    mcqSlider.addEventListener("input", () => {
      apMcq = Number(mcqSlider.value);
      renderAP();
    });
    frqSlider.addEventListener("input", () => {
      apFrq = Number(frqSlider.value);
      renderAP();
    });
    syncBounds();
  }

  function renderAP() {
    const cfg = window.OPENPH_DATA.apCurves[apSubjectKey];
    if (!cfg) return;
    const t = window.OpenPH.t;
    const pct = ((apMcq / cfg.mcqMax) * 50) + ((apFrq / cfg.frqMax) * 50);
    let score = 1;
    cfg.cuts.forEach((cut, idx) => {
      if (pct >= cut) score = idx + 1;
    });

    document.getElementById("ap-mcq-readout").textContent = `${apMcq} / ${cfg.mcqMax}`;
    document.getElementById("ap-frq-readout").textContent = `${apFrq} / ${cfg.frqMax}`;
    document.getElementById("ap-score-num").textContent = score;
    document.getElementById("ap-pct-badge").textContent = `${pct.toFixed(1)}%`;
    document.getElementById("ap-meter-fill").style.width = `${Math.min(100, pct).toFixed(1)}%`;
    document.getElementById("ap-meter-target").style.left = `${cfg.cuts[4]}%`;

    document.getElementById("ap-curve-bars").innerHTML = cfg.cuts.map((c, idx) => `
      <div class="ap-band ${score === idx + 1 ? "hit" : ""}">
        <b>${idx + 1}</b>${c}%+
      </div>
    `).join("");

    const advice = document.getElementById("ap-advice");
    const cut5 = cfg.cuts[4];
    if (score === 5) {
      advice.className = "advice-box reached";
      advice.textContent = t(
        `稳过 5 分线（高出 ${cut5}% 参考线 ${(pct - cut5).toFixed(1)}%）。考场保持稳定发挥即可。`,
        `Safely in 5-score territory (+${(pct - cut5).toFixed(1)}% above the ${cut5}% cutoff).`
      );
    } else {
      const gapPct = cut5 - pct;
      const neededMcq = Math.ceil((gapPct / 50) * cfg.mcqMax);
      advice.className = "advice-box";
      advice.textContent = t(
        `距离 5 分线（${cut5}%）还差 ${gapPct.toFixed(1)}%，约等于 MCQ 多对 ${neededMcq} 题。`,
        `${gapPct.toFixed(1)}% below the 5 cutoff (${cut5}%) — roughly ${neededMcq} more MCQ points.`
      );
    }
  }

  /* ---------- 3C. GPA Calculator ---------- */
  function renderGPA() {
    const container = document.getElementById("gpa-rows");
    if (!container) return;
    const t = window.OpenPH.t;
    const gradeOpts = Object.keys(GRADE_POINTS);

    container.innerHTML = gpaRows.map((row, idx) => `
      <div class="gpa-row">
        <input type="text" value="${row.name}" data-gpa-field="name" data-idx="${idx}" aria-label="Course name">
        <select data-gpa-field="tier" data-idx="${idx}" aria-label="Course level">
          <option value="regular" ${row.tier === "regular" ? "selected" : ""}>Regular (+0)</option>
          <option value="honors" ${row.tier === "honors" ? "selected" : ""}>Honors (+0.5)</option>
          <option value="ap" ${row.tier === "ap" ? "selected" : ""}>AP / IB HL (+1.0)</option>
        </select>
        <select data-gpa-field="grade" data-idx="${idx}" aria-label="Letter grade">
          ${gradeOpts.map((g) => `<option value="${g}" ${row.grade === g ? "selected" : ""}>${g}</option>`).join("")}
        </select>
        <button type="button" class="gpa-del" data-gpa-del="${idx}" aria-label="Remove course">×</button>
      </div>
    `).join("");

    let uwSum = 0, wSum = 0;
    gpaRows.forEach((r) => {
      const base = GRADE_POINTS[r.grade] || 0;
      uwSum += base;
      wSum += base + (TIER_BONUS[r.tier] || 0);
    });
    const n = gpaRows.length || 1;
    const uw = (uwSum / n).toFixed(2);
    const w = (wSum / n).toFixed(2);

    document.getElementById("gpa-weighted").textContent = w;
    document.getElementById("gpa-unweighted").textContent = uw;
    const adv = document.getElementById("gpa-advice");
    adv.className = Number(uw) >= 3.8 ? "advice-box reached" : "advice-box";
    adv.textContent = t(
      `共统计 ${gpaRows.length} 门课程 · AP/IB HL 权重按 +1.0、Honors 按 +0.5 估算，仅供参考。`,
      `${gpaRows.length} course(s) calculated · Standard +0.5 Honors / +1.0 AP & IB HL scale.`
    );

    container.querySelectorAll("[data-gpa-field]").forEach((el) => {
      el.addEventListener("change", () => {
        gpaRows[Number(el.dataset.idx)][el.dataset.gpaField] = el.value;
        saveJSON(GPA_KEY, gpaRows);
        renderGPA();
      });
    });
    container.querySelectorAll("[data-gpa-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (gpaRows.length <= 1) return;
        gpaRows.splice(Number(btn.dataset.gpaDel), 1);
        saveJSON(GPA_KEY, gpaRows);
        renderGPA();
      });
    });
  }

  /* ---------- 3D. Schedule Conflict Checker ---------- */
  function renderSchedule() {
    const picksEl = document.getElementById("sched-picks");
    const gridEl = document.getElementById("sched-grid");
    if (!picksEl || !gridEl) return;
    const t = window.OpenPH.t;
    const courses = window.OPENPH_DATA.demoCourses;

    picksEl.innerHTML = courses.map((c) => `
      <button type="button" class="course-pill ${selectedCourses.has(c.id) ? "on" : ""}" data-course="${c.id}">
        <span>${selectedCourses.has(c.id) ? "✓" : "+"}</span>${c.name}
      </button>
    `).join("");

    const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
    const dayLabels = t(["周一", "周二", "周三", "周四", "周五"], days);
    const slotMap = {};
    courses.filter((c) => selectedCourses.has(c.id)).forEach((c) => {
      c.slots.forEach((slot) => {
        if (!slotMap[slot]) slotMap[slot] = [];
        slotMap[slot].push(c);
      });
    });

    let gridHtml = `<div class="sched-h"></div>` + dayLabels.map((d) => `<div class="sched-h">${d}</div>`).join("");
    const conflicts = [];

    for (let p = 1; p <= 4; p++) {
      gridHtml += `<div class="sched-h">P${p}</div>`;
      days.forEach((d, dIdx) => {
        const key = `${d}-${p}`;
        const list = slotMap[key] || [];
        if (list.length > 1) {
          conflicts.push({ day: dayLabels[dIdx], period: p, names: list.map((x) => x.short) });
          gridHtml += `<div class="sched-cell conflict">${list.map((x) => x.short).join(" / ")}</div>`;
        } else if (list.length === 1) {
          gridHtml += `<div class="sched-cell filled">${list[0].short}</div>`;
        } else {
          gridHtml += `<div class="sched-cell">—</div>`;
        }
      });
    }
    gridEl.innerHTML = gridHtml;

    document.getElementById("sched-conflict-num").textContent = conflicts.length;
    document.getElementById("sched-count-tag").textContent = t(`已选 ${selectedCourses.size} 门`, `${selectedCourses.size} selected`);
    const adv = document.getElementById("sched-advice");
    if (conflicts.length === 0) {
      adv.className = "advice-box reached";
      adv.textContent = t("太棒了，当前课表零时间冲突！可直接用于本学期预选。", "Zero timetable conflicts detected. Ready for enrollment.");
    } else {
      adv.className = "advice-box";
      const detail = conflicts.map((c) => `${c.day} P${c.period} (${c.names.join(" × ")})`).join("；");
      adv.textContent = t(`检测到撞课：${detail}。可点下方按钮一键移除冲突项。`, `Overlap found: ${detail}. Click below to auto-resolve.`);
    }

    picksEl.querySelectorAll("[data-course]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.course;
        if (selectedCourses.has(id)) selectedCourses.delete(id);
        else selectedCourses.add(id);
        renderSchedule();
      });
    });
  }

  /* ---------- 4. Study Shelves Snapshot ---------- */
  function renderStudyShelves() {
    const container = document.getElementById("home-study-shelves");
    if (!container) return;
    const lang = window.OpenPH.state.lang;
    const t = window.OpenPH.t;
    const all = window.OpenPH.getAllResources();

    const groups = [
      { key: "IB", title: "IB Diploma", items: all.filter((r) => r.curriculum === "IB") },
      { key: "AP", title: "AP", items: all.filter((r) => r.curriculum === "AP") },
      { key: "A-Level", title: "A-Level", items: all.filter((r) => r.curriculum === "A-Level") },
      { key: "hot", title: t("热门精编", "Most Saved"), items: [...all].sort((a, b) => b.bookmarks - a.bookmarks) }
    ];

    container.innerHTML = groups.map((g) => `
      <div class="shelf-card">
        <div class="shelf-title">
          <span>${g.title}</span>
          <span class="tag tag-neutral">${g.items.length}</span>
        </div>
        <div class="shelf-items">
          ${g.items.slice(0, 3).map((r) => `
            <a class="shelf-link" href="study.html?open=${r.id}">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${r[lang].title}</span>
              <small>${r.sourceType === "internal" ? t("直读", "Guide") : "↗"}</small>
            </a>
          `).join("")}
        </div>
      </div>
    `).join("");
  }

  /* ---------- 5. Home Wish Snapshot (Top 3) ---------- */
  function renderHomeWishes() {
    const container = document.getElementById("home-wish-list");
    if (!container) return;
    const lang = window.OpenPH.state.lang;
    const t = window.OpenPH.t;
    const wishes = window.OpenPH.getAllWishes()
      .filter((w) => w.status !== "shipped")
      .sort((a, b) => window.OpenPH.getWishCounts(b).verified - window.OpenPH.getWishCounts(a).verified)
      .slice(0, 3);

    const statusBadge = {
      open: { cls: "tag-neutral", zh: "待认领", en: "Open" },
      adopted: { cls: "tag-brand", zh: "社团已立项", en: "Adopted" },
      building: { cls: "tag-signal", zh: "开发中", en: "Building" }
    };

    container.innerHTML = wishes.map((w) => {
      const counts = window.OpenPH.getWishCounts(w);
      const st = statusBadge[w.status] || statusBadge.open;
      const btnCls = counts.userVote === "verified" ? "voted-verified" : (counts.userVote === "anon" ? "voted-anon" : "");
      return `
        <article class="wish-item">
          <div class="vote-col">
            <button type="button" class="vote-btn ${btnCls}" data-vote="${w.id}" aria-pressed="${Boolean(counts.userVote)}">
              <span style="font-size:11px;line-height:1">▲</span>
              <span class="vote-num">${counts.verified}</span>
              <span class="vote-lbl">${t("认证票", "verified")}</span>
            </button>
            <span class="vote-split">+${counts.anon} ${t("匿名支持", "public")}</span>
          </div>
          <div class="wish-body">
            <div class="wish-top">
              <span class="wish-id">${w.id}</span>
              <span class="tag ${st.cls}">${st[lang]}</span>
              <span style="font-size:12px;color:var(--ink-3)">${w.grade} · ${w.time[lang]}</span>
            </div>
            <div class="wish-title">${w[lang].title}</div>
            <div class="wish-desc">${w[lang].desc}</div>
            ${counts.userVote === "anon" ? `
              <div class="upgrade-nudge">
                <span>${t("已记录你的匿名支持 · 登录 PH 邮箱可将其升级为「认证票」，计入社团立项。", "Public support recorded · Sign in with PH email to upgrade into a Verified Vote.")}</span>
                <button type="button" data-upgrade-auth>${t("立即认证", "Verify now")}</button>
              </div>
            ` : ""}
          </div>
        </article>
      `;
    }).join("");

    container.querySelectorAll("[data-vote]").forEach((btn) => {
      btn.addEventListener("click", () => window.OpenPH.toggleVote(btn.dataset.vote));
    });
    container.querySelectorAll("[data-upgrade-auth]").forEach((btn) => {
      btn.addEventListener("click", () => window.OpenPH.openAuthModal());
    });
  }

  /* ---------- Init ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    initSearch();
    initFilterChips();
    initAP();

    // Workbench tab switcher
    document.querySelectorAll("[data-wb-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchWorkbenchTab(btn.dataset.wbTab));
    });

    // URL deep-link ?tool=schedule etc.
    const urlTool = new URLSearchParams(window.location.search).get("tool");
    if (urlTool && ["ib", "ap", "gpa", "schedule"].includes(urlTool)) {
      switchWorkbenchTab(urlTool);
    }

    // IB controls
    document.getElementById("ib-target-select").addEventListener("change", (e) => {
      ibState.target = Number(e.target.value);
      saveJSON(IB_KEY, ibState);
      renderIB();
    });
    document.getElementById("ib-reset-btn").addEventListener("click", () => {
      ibState = structuredCloneFallback(DEFAULT_IB);
      saveJSON(IB_KEY, ibState);
      renderIB();
      window.OpenPH.showToast(window.OpenPH.t("已重置为默认成绩", "Reset to default scores"));
    });
    document.getElementById("ib-copy-btn").addEventListener("click", () => {
      const total = ibState.subjects.reduce((a, s) => a + s.score, 0) + ibState.bonus;
      const lines = ibState.subjects.map((s) => `${s.name} (${s.level}): ${s.score}`).join(" | ");
      copyText(`OpenPH IB Estimate: ${total}/45 (TOK+EE +${ibState.bonus}) — ${lines}`);
    });

    // AP copy
    document.getElementById("ap-copy-btn").addEventListener("click", () => {
      const cfg = window.OPENPH_DATA.apCurves[apSubjectKey];
      const pct = (((apMcq / cfg.mcqMax) * 50) + ((apFrq / cfg.frqMax) * 50)).toFixed(1);
      const score = document.getElementById("ap-score-num").textContent;
      copyText(`OpenPH AP Estimate: ${cfg.name} — Score ${score}/5 (${pct}%, MCQ ${apMcq}/${cfg.mcqMax}, FRQ ${apFrq}/${cfg.frqMax})`);
    });

    // GPA actions
    document.getElementById("gpa-add-btn").addEventListener("click", () => {
      gpaRows.push({ name: "Elective Course", tier: "regular", grade: "A" });
      saveJSON(GPA_KEY, gpaRows);
      renderGPA();
    });
    document.getElementById("gpa-reset-btn").addEventListener("click", () => {
      gpaRows = structuredCloneFallback(DEFAULT_GPA);
      saveJSON(GPA_KEY, gpaRows);
      renderGPA();
    });
    document.getElementById("gpa-copy-btn").addEventListener("click", () => {
      const w = document.getElementById("gpa-weighted").textContent;
      const uw = document.getElementById("gpa-unweighted").textContent;
      copyText(`OpenPH GPA Summary: Weighted ${w} / Unweighted ${uw} (${gpaRows.length} courses)`);
    });

    // Schedule auto-resolve
    document.getElementById("sched-fix-btn").addEventListener("click", () => {
      const used = new Set();
      const kept = new Set();
      window.OPENPH_DATA.demoCourses.forEach((c) => {
        if (!selectedCourses.has(c.id)) return;
        const clash = c.slots.some((s) => used.has(s));
        if (!clash) {
          kept.add(c.id);
          c.slots.forEach((s) => used.add(s));
        }
      });
      selectedCourses = kept;
      renderSchedule();
      window.OpenPH.showToast(window.OpenPH.t("已自动保留无冲突课程组合", "Kept conflict-free schedule"));
    });

    function renderAll() {
      renderToolDock();
      renderIB();
      renderAP();
      renderGPA();
      renderSchedule();
      renderStudyShelves();
      renderHomeWishes();
    }

    document.addEventListener("openph:update", renderAll);
    renderAll();
  });

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        window.OpenPH.showToast(window.OpenPH.t("已复制到剪贴板", "Copied to clipboard"));
      });
    } else {
      window.OpenPH.showToast(text);
    }
  }
})();
