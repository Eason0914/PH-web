/* ==========================================================================
   OpenPH v2 — Core Application Engine
   Theme (Daylight/Night) · Bilingual (ZH/EN) · Global Search (Cmd+K)
   Preview School-Email OTP Auth · Dual-Track Voting w/ Anti-Spam & Upgrade
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE = {
    theme: "openph_v2_theme",
    lang: "openph_v2_lang",
    user: "openph_v2_user",
    votes: "openph_v2_votes",        // { [wishId]: 'anon' | 'verified' }
    customWishes: "openph_v2_custom_wishes",
    customResources: "openph_v2_custom_resources",
    bookmarks: "openph_v2_bookmarks",
    nudges: "openph_v2_nudges"
  };

  const state = {
    theme: document.documentElement.getAttribute("data-theme") || "light",
    lang: "zh",
    user: null,
    votes: {},
    customWishes: [],
    customResources: [],
    bookmarks: [],
    nudges: [],
    pendingAfterAuth: null,
    lastVoteTs: 0,
    recentVoteClicks: []
  };

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore quota errors */
    }
  }

  /* ---------- Init State ---------- */
  function initState() {
    const pageDefaultLang = document.body.dataset.defaultLang || "zh";
    const urlLang = new URLSearchParams(window.location.search).get("lang");
    const savedLang = localStorage.getItem(STORAGE.lang);

    if (urlLang === "en" || urlLang === "zh") {
      state.lang = urlLang;
    } else if (pageDefaultLang === "en" && !savedLang) {
      state.lang = "en";
    } else if (savedLang === "en" || savedLang === "zh") {
      // Impact page prefers EN on first visit unless user actively toggled on Impact
      state.lang = pageDefaultLang === "en" && urlLang !== "zh" ? "en" : savedLang;
    } else {
      state.lang = pageDefaultLang;
    }

    state.user = readJSON(STORAGE.user, null);
    state.votes = readJSON(STORAGE.votes, {});
    state.customWishes = readJSON(STORAGE.customWishes, []);
    state.customResources = readJSON(STORAGE.customResources, []);
    state.bookmarks = readJSON(STORAGE.bookmarks, []);
    state.nudges = readJSON(STORAGE.nudges, []);
  }

  /* ---------- Toast ---------- */
  let toastTimer = null;
  function showToast(msg) {
    let el = document.getElementById("openph-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "openph-toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  /* ---------- Theme ---------- */
  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE.theme, theme);
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      const isDark = theme === "dark";
      btn.setAttribute("aria-label", isDark ? "Switch to Daylight Light Mode" : "Switch to Night Study Dark Mode");
      btn.title = state.lang === "en"
        ? (isDark ? "Daylight mode" : "Night Study dark mode")
        : (isDark ? "切换日光浅色" : "切换夜读深色");
      btn.innerHTML = isDark
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    });
  }

  /* ---------- Bilingual Engine ---------- */
  function t(zh, en) {
    return state.lang === "en" ? en : zh;
  }

  function applyLanguage(lang, persist = true) {
    state.lang = lang;
    document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
    if (persist) localStorage.setItem(STORAGE.lang, lang);

    // Swap declarative i18n nodes
    document.querySelectorAll("[data-zh][data-en]").forEach((el) => {
      const val = lang === "en" ? el.dataset.en : el.dataset.zh;
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        el.placeholder = val;
      } else {
        el.textContent = val;
      }
    });
    document.querySelectorAll("[data-ph-zh][data-ph-en]").forEach((el) => {
      el.placeholder = lang === "en" ? el.dataset.phEn : el.dataset.phZh;
    });

    document.querySelectorAll("[data-lang-toggle]").forEach((btn) => {
      btn.textContent = lang === "en" ? "中文" : "EN";
      btn.title = lang === "en" ? "切换至中文界面" : "Switch to English UI";
    });

    renderAuthButton();
    applyTheme(state.theme);
    document.dispatchEvent(new CustomEvent("openph:update"));
  }

  /* ---------- Shared Data Helpers ---------- */
  function getAllWishes() {
    return [...state.customWishes, ...window.OPENPH_DATA.wishes];
  }

  function getAllResources() {
    return [...state.customResources, ...window.OPENPH_DATA.studyResources];
  }

  function getWishCounts(wish) {
    const userVote = state.votes[wish.id];
    const verified = wish.verifiedVotes + (userVote === "verified" ? 1 : 0);
    const anon = wish.anonVotes + (userVote === "anon" ? 1 : 0);
    return { verified, anon, total: verified + anon, userVote };
  }

  /* ---------- Dual-Track Voting w/ Anti-Spam Guard ---------- */
  function toggleVote(wishId) {
    const now = Date.now();
    // Anti-spam sliding window: max 6 vote actions per 10 seconds
    state.recentVoteClicks = state.recentVoteClicks.filter((ts) => now - ts < 10000);
    if (state.recentVoteClicks.length >= 6) {
      showToast(t("操作太快啦，请稍等几秒再投票（防刷票保护）", "Slow down slightly — anti-spam protection active."));
      return false;
    }
    state.recentVoteClicks.push(now);

    const existing = state.votes[wishId];
    if (existing) {
      delete state.votes[wishId];
      writeJSON(STORAGE.votes, state.votes);
      showToast(t("已取消投票", "Vote removed"));
    } else {
      const mode = state.user ? "verified" : "anon";
      state.votes[wishId] = mode;
      writeJSON(STORAGE.votes, state.votes);
      if (mode === "verified") {
        showToast(t("已投出「校内认证票」· 计入社团立项统计", "Verified student vote recorded."));
      } else {
        showToast(t("已记录匿名支持 · 登录 PH 邮箱可升级为认证票", "Support recorded · Sign in to upgrade to a Verified Vote."));
      }
    }
    document.dispatchEvent(new CustomEvent("openph:update"));
    return true;
  }

  function toggleBookmark(resId) {
    const idx = state.bookmarks.indexOf(resId);
    if (idx >= 0) {
      state.bookmarks.splice(idx, 1);
      showToast(t("已取消收藏", "Removed from bookmarks"));
    } else {
      state.bookmarks.push(resId);
      showToast(t("已收藏到本地", "Bookmarked locally"));
    }
    writeJSON(STORAGE.bookmarks, state.bookmarks);
    document.dispatchEvent(new CustomEvent("openph:update"));
  }

  function toggleNudge(toolId) {
    const idx = state.nudges.indexOf(toolId);
    if (idx >= 0) {
      state.nudges.splice(idx, 1);
      showToast(t("已取消催更", "Upvote removed"));
    } else {
      state.nudges.push(toolId);
      showToast(t("已催更 +1 · 帮社团决定下一个开发优先级", "Upvoted +1 — helps prioritize next sprint"));
    }
    writeJSON(STORAGE.nudges, state.nudges);
    document.dispatchEvent(new CustomEvent("openph:update"));
  }

  /* ---------- PH School Email Auth Simulator (Preview) ---------- */
  function renderAuthButton() {
    document.querySelectorAll("[data-auth-btn]").forEach((btn) => {
      if (state.user) {
        btn.classList.add("signed-in");
        const initial = (state.user.name || "P").charAt(0).toUpperCase();
        btn.innerHTML = `<span class="auth-avatar">${initial}</span><span>${state.user.name} · ${state.user.grade}</span>`;
        btn.title = t("点击查看校内认证状态或退出", "View verified status or sign out");
      } else {
        btn.classList.remove("signed-in");
        btn.textContent = t("登录", "Sign in");
        btn.title = t("使用 PH 学校邮箱验证登录", "Sign in with PH school email");
      }
    });
  }

  function ensureAuthModal() {
    if (document.getElementById("auth-modal")) return;
    const html = `
      <div class="modal-backdrop" id="auth-modal" aria-hidden="true">
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
          <div class="modal-head">
            <div>
              <h2 id="auth-modal-title"></h2>
              <p class="form-hint" id="auth-modal-sub" style="margin-top:4px"></p>
            </div>
            <button class="modal-close" type="button" data-close-modal aria-label="Close">×</button>
          </div>
          <div id="auth-modal-body"></div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML("beforeend", html);
    const backdrop = document.getElementById("auth-modal");
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop || e.target.closest("[data-close-modal]")) {
        closeModal("auth-modal");
      }
    });
  }

  function openAuthModal(afterAction) {
    state.pendingAfterAuth = afterAction || null;
    ensureAuthModal();
    const modal = document.getElementById("auth-modal");
    const titleEl = document.getElementById("auth-modal-title");
    const subEl = document.getElementById("auth-modal-sub");
    const bodyEl = document.getElementById("auth-modal-body");

    if (state.user) {
      titleEl.textContent = t("已通过校内身份认证", "Verified PH Student");
      subEl.textContent = t("你的投票自动计为「认证票」，可直接提痛点与推荐资料。", "Your votes count as Verified Votes and submissions are unlocked.");
      const vCount = Object.values(state.votes).filter((v) => v === "verified").length;
      bodyEl.innerHTML = `
        <div style="padding:14px 16px;border-radius:14px;background:var(--bg-subtle);border:1px solid var(--line-1);margin-bottom:16px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
            <strong>${state.user.name} (${state.user.grade})</strong>
            <span class="tag tag-brand">${t("校内认证", "Verified")}</span>
          </div>
          <div style="font-size:13px;color:var(--ink-2);margin-top:4px">${state.user.email}</div>
          <div style="font-size:12.5px;color:var(--ink-3);margin-top:8px">
            ${t(`本浏览器已投出 ${vCount} 张认证票 · 30 天免重复登录态`, `${vCount} verified vote(s) in this browser · 30-day session`)}
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" class="btn btn-secondary btn-sm" data-close-modal>${t("关闭", "Close")}</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-sign-out" style="color:var(--danger)">${t("退出登录", "Sign out")}</button>
        </div>
      `;
      bodyEl.querySelector("#btn-sign-out").addEventListener("click", () => {
        state.user = null;
        localStorage.removeItem(STORAGE.user);
        renderAuthButton();
        closeModal("auth-modal");
        showToast(t("已退出登录（仍可免登录浏览与支持投票）", "Signed out (browsing & public voting still open)"));
        document.dispatchEvent(new CustomEvent("openph:update"));
      });
    } else {
      renderEmailStep(titleEl, subEl, bodyEl);
    }

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
  }

  function renderEmailStep(titleEl, subEl, bodyEl) {
    titleEl.textContent = t("用 PH 学校邮箱登录", "Sign in with PH School Email");
    subEl.textContent = t(
      "无需设置密码，6 位验证码登录并保持 30 天免重复验证。当前预览版仅在本地模拟认证流程。",
      "Passwordless 6-digit code with a 30-day session. Preview mode simulates verification locally."
    );
    bodyEl.innerHTML = `
      <form id="auth-email-form">
        <div class="form-group">
          <label for="auth-email-input">${t("学校邮箱", "School Email")}</label>
          <input class="input-field" id="auth-email-input" type="email" required
            placeholder="name@ph.edu.cn" autocomplete="email">
          <button type="button" class="demo-fill" id="btn-fill-demo">
            ✦ ${t("一键填入预览体验账号 (alex.chen@ph.edu.cn)", "Fill demo student email (alex.chen@ph.edu.cn)")}
          </button>
        </div>
        <div class="form-group">
          <label for="auth-grade-input">${t("所在年级（用于公开页匿名显示）", "Grade (shown anonymously on submissions)")}</label>
          <select class="select-clean" id="auth-grade-input">
            <option value="G9">G9</option>
            <option value="G10">G10</option>
            <option value="G11" selected>G11</option>
            <option value="G12">G12</option>
          </select>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:18px">
          <button type="button" class="btn btn-secondary btn-sm" data-close-modal>${t("暂不登录", "Cancel")}</button>
          <button type="submit" class="btn btn-primary btn-sm">${t("获取 6 位验证码", "Send 6-digit code")}</button>
        </div>
      </form>
    `;

    const input = bodyEl.querySelector("#auth-email-input");
    bodyEl.querySelector("#btn-fill-demo").addEventListener("click", () => {
      input.value = "alex.chen@ph.edu.cn";
      input.focus();
    });

    bodyEl.querySelector("#auth-email-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const email = input.value.trim().toLowerCase();
      if (!email || !email.includes("@")) {
        showToast(t("请输入有效的学校邮箱", "Please enter a valid school email"));
        return;
      }
      const grade = bodyEl.querySelector("#auth-grade-input").value;
      renderOtpStep(titleEl, subEl, bodyEl, email, grade);
    });
  }

  function renderOtpStep(titleEl, subEl, bodyEl, email, grade) {
    const demoCode = "482910";
    titleEl.textContent = t("输入 6 位验证码", "Enter 6-digit code");
    subEl.textContent = t(
      `已向 ${email} 发送验证码（预览演示码：${demoCode}）`,
      `Verification code sent to ${email} (Preview demo code: ${demoCode})`
    );
    bodyEl.innerHTML = `
      <form id="auth-otp-form">
        <div class="otp-grid" id="otp-grid">
          ${[0, 1, 2, 3, 4, 5].map((i) => `<input class="otp-digit" inputmode="numeric" maxlength="1" data-otp-idx="${i}" aria-label="Digit ${i + 1}">`).join("")}
        </div>
        <button type="button" class="demo-fill" id="btn-fill-otp">
          ✦ ${t(`一键填入演示码 ${demoCode}`, `Auto-fill demo code ${demoCode}`)}
        </button>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:18px">
          <button type="button" class="btn btn-ghost btn-sm" id="btn-otp-back">${t("修改邮箱", "Change email")}</button>
          <button type="submit" class="btn btn-primary btn-sm">${t("验证并登录", "Verify & sign in")}</button>
        </div>
      </form>
    `;

    const digits = [...bodyEl.querySelectorAll(".otp-digit")];
    digits[0].focus();
    digits.forEach((inp, idx) => {
      inp.addEventListener("input", () => {
        inp.value = inp.value.replace(/\D/g, "").slice(0, 1);
        if (inp.value && idx < 5) digits[idx + 1].focus();
      });
      inp.addEventListener("keydown", (ev) => {
        if (ev.key === "Backspace" && !inp.value && idx > 0) digits[idx - 1].focus();
      });
    });

    bodyEl.querySelector("#btn-fill-otp").addEventListener("click", () => {
      demoCode.split("").forEach((c, i) => { digits[i].value = c; });
      digits[5].focus();
    });
    bodyEl.querySelector("#btn-otp-back").addEventListener("click", () => {
      renderEmailStep(titleEl, subEl, bodyEl);
    });

    bodyEl.querySelector("#auth-otp-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const entered = digits.map((d) => d.value).join("");
      if (entered.length < 6) {
        showToast(t("请输入完整 6 位验证码", "Please enter all 6 digits"));
        return;
      }
      const rawName = email.split("@")[0].split(/[._-]/)[0] || "Student";
      const name = rawName.charAt(0).toUpperCase() + rawName.slice(1);
      state.user = { email, name, grade, verifiedAt: Date.now() };
      writeJSON(STORAGE.user, state.user);

      // Upgrade any anonymous votes in this browser to Verified Votes!
      let upgraded = 0;
      Object.keys(state.votes).forEach((id) => {
        if (state.votes[id] === "anon") {
          state.votes[id] = "verified";
          upgraded++;
        }
      });
      if (upgraded > 0) writeJSON(STORAGE.votes, state.votes);

      renderAuthButton();
      closeModal("auth-modal");
      document.dispatchEvent(new CustomEvent("openph:update"));

      if (upgraded > 0) {
        showToast(t(
          `认证成功！你之前的 ${upgraded} 票已自动升级为「校内认证票」`,
          `Signed in! ${upgraded} prior vote(s) upgraded to Verified Votes.`
        ));
      } else {
        showToast(t(`欢迎回来，${name}（已认证）`, `Welcome, ${name} (Verified)`));
      }

      if (typeof state.pendingAfterAuth === "function") {
        const cb = state.pendingAfterAuth;
        state.pendingAfterAuth = null;
        setTimeout(cb, 120);
      }
    });
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
  }

  /* ---------- Global Search & Cmd+K Palette ---------- */
  function queryAll(q) {
    const term = (q || "").trim().toLowerCase();
    const tools = window.OPENPH_DATA.tools.filter((item) => {
      if (!term) return true;
      const hay = `${item.zh.name} ${item.zh.desc} ${item.en.name} ${item.en.desc} ${item.tags.join(" ")}`.toLowerCase();
      return hay.includes(term);
    });
    const resources = getAllResources().filter((item) => {
      if (!term) return true;
      const hay = `${item.curriculum} ${item.subject} ${item.zh.title} ${item.zh.note} ${item.en.title} ${item.en.note}`.toLowerCase();
      return hay.includes(term);
    });
    const wishes = getAllWishes().filter((item) => {
      if (!term) return true;
      const hay = `${item.id} ${item.zh.title} ${item.zh.desc} ${item.en.title} ${item.en.desc} ${item.grade}`.toLowerCase();
      return hay.includes(term);
    });
    return { tools, resources, wishes };
  }

  function renderSearchMarkup(results) {
    const { tools, resources, wishes } = results;
    if (!tools.length && !resources.length && !wishes.length) {
      return `<div class="sr-empty">${t("没有找到匹配内容，试试搜“IB”、“AP”、“选课”或“食堂”", "No matches found. Try IB, AP, schedule, or menu.")}</div>`;
    }
    let html = "";
    if (tools.length) {
      html += `<div class="sr-group"><div class="sr-label">${t("校园工具", "Tools")}</div>`;
      tools.slice(0, 4).forEach((item) => {
        const copy = item[state.lang];
        const href = item.href ? item.href : (item.workbenchTab ? `index.html?tool=${item.workbenchTab}#workbench` : "index.html#tools");
        html += `<a class="sr-item" href="${href}" data-sr-tool="${item.workbenchTab || ""}">
          <div class="sr-item-l">
            <span class="tool-ico ico-${item.tone}" style="width:30px;height:30px;border-radius:9px;font-size:12px">${item.glyph}</span>
            <div style="min-width:0">
              <div class="sr-item-title">${copy.name}</div>
              <div class="sr-item-sub">${copy.desc}</div>
            </div>
          </div>
          <span class="tag ${item.live ? "tag-brand" : "tag-neutral"}">${copy.badge}</span>
        </a>`;
      });
      html += `</div>`;
    }
    if (resources.length) {
      html += `<div class="sr-group"><div class="sr-label">${t("学习资料", "Study Hub")}</div>`;
      resources.slice(0, 4).forEach((item) => {
        const copy = item[state.lang];
        html += `<a class="sr-item" href="study.html?open=${item.id}">
          <div class="sr-item-l">
            <span class="res-badge ico-${item.tone}" style="width:30px;height:30px;border-radius:9px;font-size:11px">${item.glyph}</span>
            <div style="min-width:0">
              <div class="sr-item-title">${copy.title}</div>
              <div class="sr-item-sub">${item.curriculum} · ${item.subject} · ${item.sourceLabel[state.lang]}</div>
            </div>
          </div>
          <span class="tag tag-neutral">${item.curriculum}</span>
        </a>`;
      });
      html += `</div>`;
    }
    if (wishes.length) {
      html += `<div class="sr-group"><div class="sr-label">${t("痛点许愿池", "Campus Wishes")}</div>`;
      wishes.slice(0, 3).forEach((item) => {
        const copy = item[state.lang];
        const counts = getWishCounts(item);
        html += `<a class="sr-item" href="board.html#${item.id}">
          <div class="sr-item-l" style="min-width:0">
            <span class="wish-id">${item.id}</span>
            <div class="sr-item-title">${copy.title}</div>
          </div>
          <span class="tag tag-brand">${counts.verified} ${t("认证票", "verified")}</span>
        </a>`;
      });
      html += `</div>`;
    }
    return html;
  }

  function ensureCmdPalette() {
    if (document.getElementById("cmd-modal")) return;
    const html = `
      <div class="modal-backdrop" id="cmd-modal" aria-hidden="true">
        <div class="cmd-card" role="dialog" aria-modal="true" aria-label="Quick search">
          <div class="cmd-input-wrap">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="color:var(--ink-3)"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
            <input id="cmd-input" type="text" autocomplete="off">
            <span class="kbd">ESC</span>
          </div>
          <div class="cmd-list" id="cmd-list"></div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML("beforeend", html);
    const backdrop = document.getElementById("cmd-modal");
    const input = document.getElementById("cmd-input");
    const list = document.getElementById("cmd-list");

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal("cmd-modal");
    });
    input.addEventListener("input", () => {
      list.innerHTML = renderSearchMarkup(queryAll(input.value));
    });
  }

  function openCmdPalette() {
    // On home page, focus the hero Spotlight bar directly!
    const homeInput = document.getElementById("home-search-input");
    if (homeInput) {
      homeInput.focus();
      homeInput.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    ensureCmdPalette();
    const modal = document.getElementById("cmd-modal");
    const input = document.getElementById("cmd-input");
    const list = document.getElementById("cmd-list");
    input.placeholder = t("搜索工具、学习资料或校园痛点…", "Search tools, study guides, or campus wishes...");
    input.value = "";
    list.innerHTML = renderSearchMarkup(queryAll(""));
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    setTimeout(() => input.focus(), 30);
  }

  /* ---------- Global Bindings ---------- */
  function bindGlobalEvents() {
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(state.theme === "dark" ? "light" : "dark");
      });
    });

    document.querySelectorAll("[data-lang-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyLanguage(state.lang === "en" ? "zh" : "en", true);
      });
    });

    document.querySelectorAll("[data-auth-btn]").forEach((btn) => {
      btn.addEventListener("click", () => openAuthModal());
    });

    document.querySelectorAll("[data-open-cmd]").forEach((btn) => {
      btn.addEventListener("click", openCmdPalette);
    });

    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openCmdPalette();
      }
      if (e.key === "Escape") {
        closeModal("auth-modal");
        closeModal("cmd-modal");
        closeModal("submit-wish-modal");
        closeModal("submit-res-modal");
        const drawer = document.getElementById("study-drawer");
        if (drawer) drawer.classList.remove("open");
      }
    });
  }

  const pageRegistry = {};
  const loadedScripts = new Set();
  const pageCache = new Map();
  let activePageRender = null;
  let isNavigating = false;

  const PAGE_SCRIPTS = {
    home: "assets/home.js",
    study: "assets/study.js",
    board: "assets/board.js"
  };

  /* ---------- Sliding Indicators (Nav Underline + Segmented Pills) ---------- */
  function updateNavIndicator(instant) {
    const nav = document.querySelector(".nav-links");
    if (!nav) return;
    let bar = nav.querySelector(".nav-indicator");
    if (!bar) {
      bar = document.createElement("span");
      bar.className = "nav-indicator";
      bar.setAttribute("aria-hidden", "true");
      nav.appendChild(bar);
    }
    const active = nav.querySelector("a.active");
    if (!active || active.offsetWidth === 0) {
      bar.style.opacity = "0";
      return;
    }
    if (instant) bar.style.transition = "none";
    bar.style.width = active.offsetWidth + "px";
    bar.style.transform = `translateX(${active.offsetLeft}px)`;
    bar.style.opacity = "1";
    if (instant) {
      bar.getBoundingClientRect();
      bar.style.transition = "";
    }
  }

  function syncSegmented(seg, instant) {
    if (!seg) return;
    let thumb = seg.querySelector(".seg-thumb");
    if (!thumb) {
      thumb = document.createElement("span");
      thumb.className = "seg-thumb";
      thumb.setAttribute("aria-hidden", "true");
      seg.prepend(thumb);
      seg.classList.add("has-thumb");
    }
    const active = seg.querySelector("button.active");
    if (!active || active.offsetWidth === 0) {
      thumb.style.opacity = "0";
      return;
    }
    if (instant) thumb.style.transition = "none";
    thumb.style.opacity = "1";
    thumb.style.width = active.offsetWidth + "px";
    thumb.style.transform = `translateX(${active.offsetLeft}px)`;
    if (instant) {
      thumb.getBoundingClientRect();
      thumb.style.transition = "";
    }
  }

  function initAllSegmented(instant) {
    document.querySelectorAll(".segmented").forEach((seg) => syncSegmented(seg, instant));
  }

  /* ---------- PJAX Zero-Flash Smooth Page Router ---------- */
  function loadScriptOnce(src) {
    if (!src || loadedScripts.has(src)) return Promise.resolve();
    if (document.querySelector(`script[src="${src}"]`)) {
      loadedScripts.add(src);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => { loadedScripts.add(src); resolve(); };
      s.onerror = () => resolve();
      document.body.appendChild(s);
    });
  }

  function fetchPageHTML(url) {
    const cleanKey = new URL(url, window.location.href).pathname;
    if (pageCache.has(cleanKey)) return Promise.resolve(pageCache.get(cleanKey));
    return fetch(url, { credentials: "same-origin" })
      .then((res) => {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .then((html) => {
        pageCache.set(cleanKey, html);
        return html;
      });
  }

  function prefetchSiblings() {
    const pages = ["index.html", "study.html", "board.html", "impact.html"];
    pages.forEach((p) => {
      const u = new URL(p, window.location.href);
      if (u.pathname !== window.location.pathname && !pageCache.has(u.pathname)) {
        fetchPageHTML(u.href).catch(() => {});
      }
    });
  }

  function syncActiveNav(pathname) {
    const file = pathname.split("/").pop() || "index.html";
    const match = (href) => {
      const target = (href || "").split("/").pop().split("?")[0].split("#")[0] || "index.html";
      return target === file || (file === "" && target === "index.html");
    };
    document.querySelectorAll(".nav-links a, .mobile-dock a").forEach((a) => {
      const on = match(a.getAttribute("href"));
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    requestAnimationFrame(() => updateNavIndicator(false));
  }

  async function navigateTo(rawUrl, push = true) {
    if (isNavigating) return;
    const targetUrl = new URL(rawUrl, window.location.href);

    // Same page hash scroll only
    if (targetUrl.pathname === window.location.pathname && targetUrl.search === window.location.search) {
      if (targetUrl.hash) {
        const el = document.querySelector(targetUrl.hash);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    isNavigating = true;
    closeModal("cmd-modal");
    closeModal("auth-modal");

    const mainEl = document.querySelector("main");
    if (mainEl) {
      mainEl.classList.remove("page-entering");
      mainEl.classList.add("page-leaving");
    }

    try {
      const [html] = await Promise.all([
        fetchPageHTML(targetUrl.href),
        new Promise((r) => setTimeout(r, 135))
      ]);

      const doc = new DOMParser().parseFromString(html, "text/html");
      const nextMain = doc.querySelector("main");
      if (!nextMain || !mainEl) {
        window.location.href = targetUrl.href;
        return;
      }

      // Remove old page-specific overlays before mounting new ones
      ["study-drawer", "submit-res-modal", "submit-wish-modal"].forEach((id) => {
        const old = document.getElementById(id);
        if (old) old.remove();
      });

      document.title = doc.title;
      document.body.dataset.page = doc.body.dataset.page || "";
      document.body.dataset.defaultLang = doc.body.dataset.defaultLang || "zh";

      mainEl.innerHTML = nextMain.innerHTML;

      // Mount page-specific modals/drawers from target doc
      ["study-drawer", "submit-res-modal", "submit-wish-modal"].forEach((id) => {
        const overlay = doc.getElementById(id);
        if (overlay) document.body.appendChild(document.importNode(overlay, true));
      });

      // Swap footer cleanly too
      const curFooter = document.querySelector(".site-footer");
      const nextFooter = doc.querySelector(".site-footer");
      if (curFooter && nextFooter) curFooter.innerHTML = nextFooter.innerHTML;

      if (push) history.pushState({}, "", targetUrl.href);

      syncActiveNav(targetUrl.pathname);

      // Show/hide header Cmd+K trigger on subpages vs home
      const kbdBtn = document.querySelector(".icon-btn.kbd-trigger");
      const pageName = document.body.dataset.page;
      if (kbdBtn) kbdBtn.style.display = pageName === "home" ? "none" : "";

      // Respect Impact default English unless user explicitly switched
      const savedLang = localStorage.getItem(STORAGE.lang);
      const urlLang = targetUrl.searchParams.get("lang");
      if (urlLang === "en" || urlLang === "zh") state.lang = urlLang;
      else if (pageName === "impact" && !savedLang) state.lang = "en";
      else if (savedLang) state.lang = savedLang;
      else state.lang = document.body.dataset.defaultLang || "zh";

      activePageRender = null;
      await loadScriptOnce(PAGE_SCRIPTS[pageName]);
      if (pageRegistry[pageName]) pageRegistry[pageName]();

      applyLanguage(state.lang, false);

      // Animate in
      mainEl.classList.remove("page-leaving");
      void mainEl.offsetWidth;
      mainEl.classList.add("page-entering");

      if (targetUrl.hash) {
        const anchor = document.querySelector(targetUrl.hash);
        if (anchor) anchor.scrollIntoView({ behavior: "auto", block: "start" });
      } else {
        window.scrollTo({ top: 0, behavior: "auto" });
      }

      requestAnimationFrame(() => initAllSegmented(true));
    } catch {
      window.location.href = targetUrl.href;
    } finally {
      isNavigating = false;
    }
  }

  function bindPjaxLinks() {
    document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const a = e.target.closest("a[href]");
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (!url.pathname.endsWith(".html") && !url.pathname.endsWith("/")) return;
      e.preventDefault();
      navigateTo(url.href, true);
    });

    window.addEventListener("popstate", () => {
      navigateTo(window.location.href, false);
    });

    // Keep sliding indicators aligned on resize
    window.addEventListener("resize", () => {
      updateNavIndicator(true);
      initAllSegmented(true);
    });

    // Watch clicks inside any .segmented to smoothly slide its pill
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".segmented button");
      if (!btn) return;
      const seg = btn.closest(".segmented");
      requestAnimationFrame(() => syncSegmented(seg, false));
    });
  }

  /* ---------- Public API ---------- */
  window.OpenPH = {
    state,
    t,
    showToast,
    openAuthModal,
    closeModal,
    toggleVote,
    toggleBookmark,
    toggleNudge,
    getAllWishes,
    getAllResources,
    getWishCounts,
    queryAll,
    renderSearchMarkup,
    navigateTo,
    syncSegmented,
    registerPage(name, initFn) {
      pageRegistry[name] = initFn;
    },
    setActiveRender(fn) {
      activePageRender = fn;
    },
    saveCustomWish(wish) {
      state.customWishes.unshift(wish);
      writeJSON(STORAGE.customWishes, state.customWishes);
      state.votes[wish.id] = "verified";
      writeJSON(STORAGE.votes, state.votes);
      document.dispatchEvent(new CustomEvent("openph:update"));
    },
    saveCustomResource(res) {
      state.customResources.unshift(res);
      writeJSON(STORAGE.customResources, state.customResources);
      document.dispatchEvent(new CustomEvent("openph:update"));
    }
  };

  initState();
  document.addEventListener("DOMContentLoaded", () => {
    bindGlobalEvents();
    bindPjaxLinks();
    document.addEventListener("openph:update", () => {
      if (typeof activePageRender === "function") activePageRender();
      requestAnimationFrame(() => {
        updateNavIndicator(false);
        initAllSegmented(false);
      });
    });

    // Register already-present page script as loaded
    const curPage = document.body.dataset.page;
    if (PAGE_SCRIPTS[curPage]) loadedScripts.add(PAGE_SCRIPTS[curPage]);
    if (pageRegistry[curPage]) pageRegistry[curPage]();

    applyLanguage(state.lang, false);
    requestAnimationFrame(() => {
      updateNavIndicator(true);
      initAllSegmented(true);
    });

    // Silently prefetch sibling pages on idle for 0ms instant switching
    if ("requestIdleCallback" in window) {
      requestIdleCallback(prefetchSiblings, { timeout: 1500 });
    } else {
      setTimeout(prefetchSiblings, 700);
    }
  });
})();
