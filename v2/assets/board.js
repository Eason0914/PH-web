/* ==========================================================================
   OpenPH v2 — Pain-Point Wish Board Controller
   Dual-Track Voting · Verified Upgrade Nudge · Login-Gated Submission
   ========================================================================== */

(function () {
  "use strict";

  let statusFilter = "all";
  let sortBy = "verified";

  const STATUS_META = {
    open: { cls: "tag-neutral", zh: "待认领", en: "Open" },
    adopted: { cls: "tag-brand", zh: "社团已立项", en: "Adopted" },
    building: { cls: "tag-signal", zh: "开发中", en: "Building" },
    shipped: { cls: "tag-signal", zh: "已解决 ✓", en: "Shipped ✓" }
  };

  function renderBoard() {
    const listEl = document.getElementById("board-wish-list");
    const pillEl = document.getElementById("board-auth-pill");
    if (!listEl) return;

    const lang = window.OpenPH.state.lang;
    const t = window.OpenPH.t;
    const user = window.OpenPH.state.user;

    if (pillEl) {
      pillEl.textContent = user
        ? t(`当前身份：${user.grade} 已认证（投票计为认证票）`, `Signed in (${user.grade}) · Verified votes`)
        : t("当前身份：访客（可免登录投票）", "Guest mode · Free voting open");
    }

    let items = window.OpenPH.getAllWishes().filter((w) => {
      return statusFilter === "all" || w.status === statusFilter;
    });

    if (sortBy === "verified") {
      items.sort((a, b) => window.OpenPH.getWishCounts(b).verified - window.OpenPH.getWishCounts(a).verified);
    } else if (sortBy === "total") {
      items.sort((a, b) => window.OpenPH.getWishCounts(b).total - window.OpenPH.getWishCounts(a).total);
    }

    if (!items.length) {
      listEl.innerHTML = `<div class="sr-empty" style="padding:40px 20px">${t("该状态下暂时没有痛点记录。", "No wishes in this stage yet.")}</div>`;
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
              <span class="tag tag-neutral">${w.category === "study" ? t("学习考试", "Study") : t("校园生活", "Campus")}</span>
              ${toolHref ? `<a class="btn btn-primary btn-xs" href="${toolHref}" style="margin-left:auto">${t("打开对应工具 →", "Open tool →")}</a>` : ""}
            </div>
            <div class="wish-title">${copy.title}</div>
            <div class="wish-desc">${copy.desc}</div>
            <div class="wish-meta">
              <span>${w.grade} ${t("同学提出", "student")}</span>
              <span>·</span>
              <span>${w.time[lang]}</span>
              <span>·</span>
              <span>${copy.statusNote}</span>
            </div>
            ${counts.userVote === "anon" ? `
              <div class="upgrade-nudge">
                <span>${t("已记录你的匿名支持 · 登录 PH 邮箱可将此票升级为「认证票」，直接计入社团下期立项。", "Public support recorded · Verify with your PH email to convert this into an official Verified Vote.")}</span>
                <button type="button" data-upgrade-auth>${t("立即认证", "Verify now")}</button>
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
      window.OpenPH.showToast(window.OpenPH.t("提交校园痛点需先验证 PH 学校邮箱", "Sign in with your PH school email to submit a pain point."));
      window.OpenPH.openAuthModal(openSubmitWishModal);
      return;
    }
    const modal = document.getElementById("submit-wish-modal");
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.getElementById("wish-title-in").focus();
  }

  document.addEventListener("DOMContentLoaded", () => {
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
        verifiedVotes: 0, // saveCustomWish auto-casts author's verified vote -> shows 1
        anonVotes: 0,
        zh: { title, desc, statusNote: "新提交 · 待社团评审与同学投票" },
        en: { title, desc, statusNote: "Newly submitted · Open for verified votes" }
      });

      e.target.reset();
      window.OpenPH.closeModal("submit-wish-modal");
      statusFilter = "all";
      document.querySelectorAll("#wish-status-tabs button").forEach((b) => b.classList.toggle("active", b.dataset.status === "all"));
      window.OpenPH.showToast(window.OpenPH.t(`已发布 ${id}，并为你计入第 1 张校内认证票！`, `Posted ${id} with your first Verified Vote!`));
    });

    document.addEventListener("openph:update", renderBoard);
    renderBoard();
  });
})();
