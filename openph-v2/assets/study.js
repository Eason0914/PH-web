/* ==========================================================================
   OpenPH v2 — Study Hub Controller
   Filtering · Slide-Over Reader Drawer · Login-Gated Submission
   ========================================================================== */

(function () {
  "use strict";

  let currFilter = "all";
  let typeFilter = "all";
  let query = "";
  let activeDrawerId = null;

  function renderList() {
    const listEl = document.getElementById("study-list");
    if (!listEl) return;
    const lang = window.OpenPH.state.lang;
    const t = window.OpenPH.t;
    const bookmarks = window.OpenPH.state.bookmarks;

    const filtered = window.OpenPH.getAllResources().filter((r) => {
      if (currFilter !== "all" && r.curriculum !== currFilter) return false;
      if (typeFilter === "internal" && r.sourceType !== "internal") return false;
      if (typeFilter === "external" && r.sourceType !== "external") return false;
      if (typeFilter === "saved" && !bookmarks.includes(r.id)) return false;
      if (query.trim()) {
        const hay = `${r.curriculum} ${r.subject} ${r.zh.title} ${r.zh.note} ${r.en.title} ${r.en.note}`.toLowerCase();
        if (!hay.includes(query.trim().toLowerCase())) return false;
      }
      return true;
    });

    if (!filtered.length) {
      listEl.innerHTML = `<div class="sr-empty" style="padding:40px 20px">${t("当前筛选下暂无资料，试试切换课程体系或搜索其他学科。", "No resources match this filter yet. Try switching curriculum or keyword.")}</div>`;
      return;
    }

    listEl.innerHTML = filtered.map((r) => {
      const copy = r[lang];
      const saved = bookmarks.includes(r.id);
      const bmCount = r.bookmarks + (saved ? 1 : 0);
      const primaryAction = r.sourceType === "internal"
        ? `<button type="button" class="btn btn-primary btn-xs" data-read-res="${r.id}">${t("站内阅读", "Read guide")}</button>`
        : `<a class="btn btn-secondary btn-xs" href="${r.url}" target="_blank" rel="noopener noreferrer">${t("前往外链 ↗", "Open link ↗")}</a>`;

      return `
        <article class="resource-row">
          <div class="res-main">
            <span class="res-badge ico-${r.tone}" aria-hidden="true">${r.glyph}</span>
            <div class="res-body">
              <div class="res-title-line">
                <span class="res-title">${copy.title}</span>
                <span class="tag ${r.sourceType === "internal" ? "tag-brand" : "tag-neutral"}">${r.sourceLabel[lang]}</span>
              </div>
              <p class="res-note">${copy.note}</p>
              <div class="res-meta">
                <span>${r.curriculum} · ${r.subject}</span>
                <span>·</span>
                <span>${copy.curator}</span>
                <span>·</span>
                <span>${t("大陆直连", "CN Direct")}</span>
                <span>·</span>
                <span>${bmCount} ${t("收藏", "saved")}</span>
              </div>
            </div>
          </div>
          <div class="res-actions">
            <button type="button" class="bm-btn ${saved ? "saved" : ""}" data-bm="${r.id}" aria-label="${t("收藏资料", "Bookmark resource")}" aria-pressed="${saved}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="${saved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
            </button>
            ${primaryAction}
          </div>
        </article>
      `;
    }).join("");

    listEl.querySelectorAll("[data-bm]").forEach((btn) => {
      btn.addEventListener("click", () => window.OpenPH.toggleBookmark(btn.dataset.bm));
    });
    listEl.querySelectorAll("[data-read-res]").forEach((btn) => {
      btn.addEventListener("click", () => openDrawer(btn.dataset.readRes));
    });
  }

  function openDrawer(resId) {
    const res = window.OpenPH.getAllResources().find((r) => r.id === resId);
    if (!res) return;
    if (res.sourceType === "external") {
      window.open(res.url, "_blank", "noopener,noreferrer");
      return;
    }
    activeDrawerId = resId;
    const lang = window.OpenPH.state.lang;
    const t = window.OpenPH.t;
    const copy = res[lang];
    const saved = window.OpenPH.state.bookmarks.includes(res.id);

    document.getElementById("drawer-tags").innerHTML = `
      <span class="tag tag-brand">${res.curriculum}</span>
      <span class="tag tag-neutral">${res.subject}</span>
      <span class="tag tag-neutral">${res.sourceLabel[lang]}</span>
    `;
    document.getElementById("drawer-title").textContent = copy.title;
    document.getElementById("drawer-curator").textContent = `${copy.curator} · ${res.updated}`;

    const outlineHtml = (copy.outline || []).map((line) => `<li>${line}</li>`).join("");
    document.getElementById("drawer-body").innerHTML = `
      <p>${copy.note}</p>
      <h3>${t("核心章节与考前重点", "Key Exam Highlights")}</h3>
      <ul>${outlineHtml}</ul>
      ${copy.formula ? `
        <h3>${t("高频核心公式 / 骨架速记", "High-Frequency Formulas & Structure")}</h3>
        <div class="formula-card">${copy.formula}</div>
      ` : ""}
      <p style="margin-top:18px;font-size:12.5px;color:var(--ink-3)">${t("正式版支持在此直接嵌入完整 PDF / 交互式复习讲义，无需跳转第三方网盘。", "Production supports full embedded PDF and interactive review notes directly in this reader.")}</p>
    `;

    const bmBtn = document.getElementById("drawer-bookmark-btn");
    bmBtn.textContent = saved ? t("已收藏 ✓", "Bookmarked ✓") : t("收藏此讲义", "Bookmark guide");
    bmBtn.onclick = () => {
      window.OpenPH.toggleBookmark(res.id);
      openDrawer(res.id);
    };

    const drawer = document.getElementById("study-drawer");
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
  }

  function openSubmitResModal() {
    if (!window.OpenPH.state.user) {
      window.OpenPH.showToast(window.OpenPH.t("推荐或投稿资料需先验证 PH 学校邮箱", "Please sign in with your PH school email to submit a resource."));
      window.OpenPH.openAuthModal(openSubmitResModal);
      return;
    }
    const modal = document.getElementById("submit-res-modal");
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.getElementById("res-title-in").focus();
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("study-curr-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      currFilter = btn.dataset.curr;
      document.querySelectorAll("#study-curr-tabs button").forEach((b) => b.classList.toggle("active", b === btn));
      renderList();
    });

    document.getElementById("study-type-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      typeFilter = btn.dataset.rtype;
      document.querySelectorAll("#study-type-tabs button").forEach((b) => b.classList.toggle("active", b === btn));
      renderList();
    });

    document.getElementById("study-search-input").addEventListener("input", (e) => {
      query = e.target.value;
      renderList();
    });

    const drawer = document.getElementById("study-drawer");
    document.getElementById("drawer-close").addEventListener("click", () => {
      drawer.classList.remove("open");
      drawer.setAttribute("aria-hidden", "true");
    });
    drawer.addEventListener("click", (e) => {
      if (e.target === drawer) {
        drawer.classList.remove("open");
        drawer.setAttribute("aria-hidden", "true");
      }
    });

    document.getElementById("btn-submit-resource").addEventListener("click", openSubmitResModal);

    const modal = document.getElementById("submit-res-modal");
    modal.addEventListener("click", (e) => {
      if (e.target === modal || e.target.closest("[data-close-res]")) {
        window.OpenPH.closeModal("submit-res-modal");
      }
    });

    document.getElementById("submit-res-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("res-title-in").value.trim();
      const curriculum = document.getElementById("res-curr-in").value;
      const subject = document.getElementById("res-subj-in").value;
      const url = document.getElementById("res-url-in").value.trim();
      const note = document.getElementById("res-note-in").value.trim();
      const u = window.OpenPH.state.user;
      if (!title || !url || !note) return;

      const host = (() => {
        try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "Link"; }
      })();

      window.OpenPH.saveCustomResource({
        id: "res-user-" + Date.now(),
        curriculum,
        subject,
        glyph: subject.slice(0, 2),
        tone: "green",
        sourceType: "external",
        sourceLabel: { zh: `外链 · ${host}`, en: `External · ${host}` },
        url,
        cnDirect: true,
        updated: "2026-12",
        bookmarks: 1,
        zh: { title, note, curator: `${u.name} (${u.grade}) 推荐 · 预览直显` },
        en: { title, note, curator: `Submitted by ${u.name} (${u.grade})` }
      });

      e.target.reset();
      window.OpenPH.closeModal("submit-res-modal");
      window.OpenPH.showToast(window.OpenPH.t("资料推荐已发布到当前预览列表！", "Resource added to preview Study Hub!"));
    });

    document.addEventListener("openph:update", () => {
      renderList();
      if (activeDrawerId && drawer.classList.contains("open")) {
        openDrawer(activeDrawerId);
      }
    });

    renderList();

    // Handle deep link ?open=res-xxx
    const openId = new URLSearchParams(window.location.search).get("open");
    if (openId) openDrawer(openId);
  });
})();
