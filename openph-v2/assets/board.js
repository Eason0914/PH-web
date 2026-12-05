/* ==========================================================================
   OpenPH v2.1 — Wish Board Controller (Clean & Restraint)
   ========================================================================== */

(function () {
  "use strict";

  let statusFilter = "all";
  let sortBy = "verified";

  const STATUS_META = {
    open: { cls: "s-open", zh: "待认领", en: "Open" },
    adopted: { cls: "s-adopted", zh: "已立项", en: "Adopted" },
    building: { cls: "s-building", zh: "开发中", en: "Building" },
    shipped: { cls: "s-shipped", zh: "已解决", en: "Shipped" }
  };

  function renderBoard() {
    const listEl = document.getElementById("board-wish-list");
    if (!listEl) return;

    const lang = window.OpenPH.state.lang;
    const t = window.OpenPH.t;

    let items = window.OpenPH.getAllWishes().filter((w) => {
      return statusFilter === "all" || w.status === statusFilter;
    });

    if (sortBy === "verified") {
      items.sort((a, b) => window.OpenPH.getWishCounts(b).verified - window.OpenPH.getWishCounts(a).verified);
    } else if (sortBy === "total") {
      items.sort((a, b) => window.OpenPH.getWishCounts(b).total - window.OpenPH.getWishCounts(a).total);
    }

    if (!items.length) {
      listEl.innerHTML = `<div class="sr-empty">${t("暂无记录", "No items")}</div>`;
      return;
    }

    listEl.innerHTML = items.map((w) => {
      const counts = window.OpenPH.getWishCounts(w);
      const st = STATUS_META[w.status] || STATUS_META.open;
      const btnCls = counts.userVote === "verified" ? "voted-verified" : (counts.userVote === "anon" ? "voted-anon" : "");
      const copy = w[lang];
      const toolHref = w.linkedToolTab ? `index.html?tool=${w.linkedToolTab}#workbench` : (w.linkedTool || "");

      return `
        <article class="wish-item" id="${w.id}">
          <div class="vote-col">
            <button type="button" class="vote-btn ${btnCls}" data-vote="${w.id}" aria-pressed="${Boolean(counts.userVote)}" title="${t("认证票数", "Verified votes")}">
              <span style="font-size:10px;line-height:1">▲</span>
              <span class="vote-num">${counts.verified}</span>
            </button>
            ${counts.anon > 0 ? `<span class="vote-split">+${counts.anon}</span>` : ""}
          </div>

          <div class="wish-body">
            <div class="wish-head-row">
              <div class="wish-title">${copy.title}</div>
              ${toolHref ? `<a class="btn btn-primary btn-xs" href="${toolHref}">${t("打开 →", "Open →")}</a>` : ""}
            </div>
            <div class="wish-desc">${copy.desc}</div>
            <div class="wish-meta">
              <span class="status-dot ${st.cls}">${st[lang]}</span>
              <span>·</span>
              <span>${w.grade}</span>
              <span>·</span>
              <span>${w.time[lang]}</span>
            </div>
            ${counts.userVote === "anon" ? `
              <div class="upgrade-nudge">
                <span>${t("已支持 ·", "Supported ·")}</span>
                <button type="button" data-upgrade-auth>${t("登录升级为认证票", "Verify vote")}</button>
              </div>
            ` : ""}
          </div>
        </article>
      `;
    }).join("");

    listEl.querySelectorAll("[data-vote]").forEach((btn) => {
      btn.addEventListener("click", () => window.OpenPH.toggleVote(btn.dataset.vote));
    });
    listEl.querySelectorAll("[data-upgrade-auth]").forEach((btn) => {
      btn.addEventListener("click", () => window.OpenPH.openAuthModal());
    });
  }

  function openSubmitWishModal() {
    if (!window.OpenPH.state.user) {
      window.OpenPH.showToast(window.OpenPH.t("提交需先登录 PH 学校邮箱", "Sign in with PH email to submit"));
      window.OpenPH.openAuthModal(openSubmitWishModal);
      return;
    }
    const modal = document.getElementById("submit-wish-modal");
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.getElementById("wish-title-in").focus();
  }

  function initBoard() {
    if (!document.getElementById("board-wish-list")) return;
    statusFilter = "all";
    sortBy = "verified";

    document.getElementById("wish-status-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      statusFilter = btn.dataset.status;
      document.querySelectorAll("#wish-status-tabs button").forEach((b) => b.classList.toggle("active", b === btn));
      renderBoard();
    });

    document.getElementById("wish-sort").addEventListener("change", (e) => {
      sortBy = e.target.value;
      renderBoard();
    });

    document.getElementById("btn-submit-wish").addEventListener("click", openSubmitWishModal);

    const modal = document.getElementById("submit-wish-modal");
    modal.addEventListener("click", (e) => {
      if (e.target === modal || e.target.closest("[data-close-wish]")) {
        window.OpenPH.closeModal("submit-wish-modal");
      }
    });

    document.getElementById("submit-wish-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("wish-title-in").value.trim();
      const category = document.getElementById("wish-cat-in").value;
      const desc = document.getElementById("wish-desc-in").value.trim();
      const u = window.OpenPH.state.user;
      if (!title || !desc) return;

      const nextNum = 30 + window.OpenPH.state.customWishes.length;
      const id = `W-0${nextNum}`;
      window.OpenPH.saveCustomWish({
        id,
        status: "open",
        category,
        grade: u.grade,
        time: { zh: "刚刚", en: "Just now" },
        verifiedVotes: 0,
        anonVotes: 0,
        zh: { title, desc, statusNote: "待认领" },
        en: { title, desc, statusNote: "Open" }
      });

      e.target.reset();
      window.OpenPH.closeModal("submit-wish-modal");
      statusFilter = "all";
      document.querySelectorAll("#wish-status-tabs button").forEach((b) => b.classList.toggle("active", b.dataset.status === "all"));
      window.OpenPH.showToast(window.OpenPH.t("已发布", "Posted"));
    });

    window.OpenPH.setActiveRender(renderBoard);
    renderBoard();
  }

  window.OpenPH.registerPage("board", initBoard);
})();
