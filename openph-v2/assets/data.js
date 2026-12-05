/* ==========================================================================
   OpenPH v2 — Structured Preview Dataset (CN & EN)
   Clearly marked as sample preview data; zero internal/private information.
   ========================================================================== */

window.OPENPH_DATA = {
  tools: [
    {
      id: "score-planner",
      glyph: "45",
      tone: "green",
      live: true,
      featured: true,
      workbenchTab: "ib",
      tags: ["IB", "AP", "GPA", "算分"],
      verifiedUsers: 318,
      nudges: 0,
      zh: {
        name: "IB / AP / GPA 算分器",
        desc: "预估总分、AP 容错换算与目标分反推，支持本地自动保存",
        badge: "已上线 · 直用",
        cta: "立即使用"
      },
      en: {
        name: "IB / AP / GPA Planner",
        desc: "Predicted score, AP curve estimator, and target-score advisor",
        badge: "Live · Ready",
        cta: "Launch"
      }
    },
    {
      id: "schedule-checker",
      glyph: "课",
      tone: "indigo",
      live: true,
      featured: false,
      workbenchTab: "schedule",
      tags: ["选课", "IB", "AP", "校园生活"],
      verifiedUsers: 246,
      nudges: 0,
      zh: {
        name: "选课冲突检查器",
        desc: "勾选候选课程，即时标红时间冲突节次并推荐无冲突组合",
        badge: "可交互预览",
        cta: "试用排查"
      },
      en: {
        name: "Schedule Conflict Checker",
        desc: "Pick candidate electives and flag overlapping periods instantly",
        badge: "Interactive",
        cta: "Try Demo"
      }
    },
    {
      id: "study-quick",
      glyph: "资",
      tone: "slate",
      live: true,
      href: "study.html",
      tags: ["复习", "IB", "AP", "A-Level"],
      verifiedUsers: 412,
      nudges: 0,
      zh: {
        name: "考前资料直达库",
        desc: "按课程体系与学科筛选学长精编讲义与国内直连优质外链",
        badge: "18 份精选",
        cta: "打开资料库"
      },
      en: {
        name: "Exam Study Hub",
        desc: "Curated study guides & CN-accessible external resources by subject",
        badge: "18 Curated",
        cta: "Browse Hub"
      }
    },
    {
      id: "ee-ia-tracker",
      glyph: "EE",
      tone: "signal",
      live: false,
      tags: ["IB", "复习", "校园生活"],
      verifiedUsers: 0,
      nudges: 64,
      zh: {
        name: "IA / EE 节点倒计时",
        desc: "把各科老师邮件里的开题、初稿、终稿 DDL 汇总到一条时间线",
        badge: "社团开发中",
        cta: "催更"
      },
      en: {
        name: "IA / EE Milestone Tracker",
        desc: "Consolidate scattered advisor deadlines into one clean timeline",
        badge: "In Sprint",
        cta: "Upvote"
      }
    },
    {
      id: "club-fair-map",
      glyph: "社",
      tone: "green",
      live: false,
      tags: ["校园生活"],
      verifiedUsers: 0,
      nudges: 51,
      zh: {
        name: "百团招新交互地图",
        desc: "按兴趣筛选社团摊位编号、面试时间与招新群入口",
        badge: "下期候选",
        cta: "催更"
      },
      en: {
        name: "Club Fair Booth Map",
        desc: "Interactive booth locator with interview slots and interest tags",
        badge: "Planned",
        cta: "Upvote"
      }
    },
    {
      id: "formula-cards",
      glyph: "∫",
      tone: "indigo",
      live: false,
      tags: ["AP", "A-Level", "复习"],
      verifiedUsers: 0,
      nudges: 79,
      zh: {
        name: "AP / A-Level 错题速查卡",
        desc: "考前 15 分钟高频公式、易错推导与交互式自测闪卡",
        badge: "高票候选",
        cta: "催更"
      },
      en: {
        name: "Formula & Mistake Cards",
        desc: "15-minute pre-exam formula drills and interactive mistake review",
        badge: "Top Request",
        cta: "Upvote"
      }
    }
  ],

  studyResources: [
    {
      id: "res-ap-chem",
      curriculum: "AP",
      subject: "Chemistry",
      glyph: "Ch",
      tone: "green",
      sourceType: "internal",
      sourceLabel: { zh: "站内精编", en: "In-Site Guide" },
      cnDirect: true,
      updated: "2026-12",
      bookmarks: 94,
      zh: {
        title: "AP Chemistry 动力学与化学平衡考前精华手册",
        note: "学长推荐：覆盖 Rate Law、Le Chatelier 与滴定曲线 6 类必考实验题，附高频失分避坑清单。",
        curator: "管理员整理 · 校内验证",
        outline: [
          "一级 / 二级反应半衰期判定与图像斜率速记",
          "缓冲溶液 Henderson-Hasselbalch 推导与滴定等当点 pH 判断",
          "FRQ 实验设计题 4 步得分模板（误差方向判断专练）"
        ],
        formula: "k = A·e^(-Ea/RT)   |   pH = pKa + log([A⁻]/[HA])   |   ΔG° = −RT ln K"
      },
      en: {
        title: "AP Chemistry Kinetics & Equilibrium Pre-Exam Brief",
        note: "Curator note: Covers 6 high-frequency lab FRQ archetypes with error-analysis checklists.",
        curator: "Admin Curated · Verified",
        outline: [
          "First- vs second-order integrated rate law plots & half-life cues",
          "Buffer capacity, titration equivalence pH, and Henderson-Hasselbalch shortcuts",
          "4-step FRQ lab error propagation checklist"
        ],
        formula: "k = A·e^(-Ea/RT)   |   pH = pKa + log([A⁻]/[HA])   |   ΔG° = −RT ln K"
      }
    },
    {
      id: "res-ib-math",
      curriculum: "IB",
      subject: "Math",
      glyph: "AA",
      tone: "indigo",
      sourceType: "internal",
      sourceLabel: { zh: "站内精编", en: "In-Site Guide" },
      cnDirect: true,
      updated: "2026-11",
      bookmarks: 118,
      zh: {
        title: "IB Math AA HL Paper 3 探究题解题骨架与高频定理",
        note: "学长推荐：把历年常见证明思路归纳成 5 种起手式，配 GDC 计算器提速按键速查。",
        curator: "G12 数学互助组 · 管理员审核",
        outline: [
          "数学归纳法 (Induction) 常见不等式放缩与整除变形模板",
          "微分方程斜率场与 Euler 近似误差方向分析",
          "TI-Nspire / Casio GDC 考场高频快捷键清单"
        ],
        formula: "dy/dx + P(x)y = Q(x)   |   I(x) = exp(∫P(x)dx)   |   Maclaurin: Σ f⁽ⁿ⁾(0)xⁿ/n!"
      },
      en: {
        title: "IB Math AA HL Paper 3 Investigation Playbook",
        note: "Curator note: Distills recurring proof patterns into 5 frameworks plus GDC speed keys.",
        curator: "G12 Math Peer Group · Reviewed",
        outline: [
          "Mathematical induction inequality & divisibility templates",
          "Differential equations, integrating factors & Euler error bounds",
          "TI-Nspire / Casio GDC exam-day shortcut reference"
        ],
        formula: "dy/dx + P(x)y = Q(x)   |   I(x) = exp(∫P(x)dx)   |   Maclaurin: Σ f⁽ⁿ⁾(0)xⁿ/n!"
      }
    },
    {
      id: "res-ap-calc",
      curriculum: "AP",
      subject: "Math",
      glyph: "∫",
      tone: "indigo",
      sourceType: "external",
      sourceLabel: { zh: "外链 · Paul's Notes", en: "External · Paul's Notes" },
      url: "https://tutorial.math.lamar.edu/Classes/CalcII/CalcII.aspx",
      cnDirect: true,
      updated: "2026-11",
      bookmarks: 86,
      zh: {
        title: "Paul's Online Notes — AP Calc BC 级数与参数方程专题",
        note: "学长推荐：国内直连极快，Taylor/Maclaurin 级数收敛判别讲得比教材透彻，例题全带步骤。",
        curator: "AP Calc 课代表推荐"
      },
      en: {
        title: "Paul's Online Notes — Series & Parametric Equations",
        note: "Curator note: Fast direct access in mainland CN; crystal-clear Taylor series proofs.",
        curator: "Recommended by AP Calc Lead"
      }
    },
    {
      id: "res-ap-phys",
      curriculum: "AP",
      subject: "Physics",
      glyph: "Φ",
      tone: "slate",
      sourceType: "internal",
      sourceLabel: { zh: "站内精编", en: "In-Site Guide" },
      cnDirect: true,
      updated: "2026-12",
      bookmarks: 73,
      zh: {
        title: "AP Physics C: Mechanics 转动动力学与微积分推导一页通",
        note: "学长推荐：平动与转动公式逐行对照，整理了纯滚动摩擦方向判定的 3 秒口诀。",
        curator: "物理社整理 · 管理员审核",
        outline: [
          "常见几何体转动惯量积分推导与平行轴定理速用",
          "纯滚动 (Rolling without slipping) 能量法 vs 力矩法对比",
          "空气阻力指数衰减速度方程 v(t) 推导步骤"
        ],
        formula: "τ = Iα   |   I = Icm + Md²   |   L = r × p = Iω   |   K_tot = ½mv² + ½Iω²"
      },
      en: {
        title: "AP Physics C: Mechanics Rotational Dynamics Cheat Sheet",
        note: "Curator note: Side-by-side linear/rotational map plus 3-second rolling friction rule.",
        curator: "Physics Society · Admin Verified",
        outline: [
          "Moment of inertia derivations & parallel-axis shortcuts",
          "Rolling without slipping: energy vs torque approach",
          "Drag force exponential velocity derivation v(t)"
        ],
        formula: "τ = Iα   |   I = Icm + Md²   |   L = r × p = Iω   |   K_tot = ½mv² + ½Iω²"
      }
    },
    {
      id: "res-ib-tok",
      curriculum: "IB",
      subject: "Humanities",
      glyph: "TK",
      tone: "signal",
      sourceType: "internal",
      sourceLabel: { zh: "站内精编", en: "In-Site Guide" },
      cnDirect: true,
      updated: "2026-10",
      bookmarks: 67,
      zh: {
        title: "IB TOK Exhibition & Essay 论点拆解与真实案例结构表",
        note: "学长推荐：不给套话范文，而是拆解高分卷如何把具体物件与知识框架（AOK）扣紧。",
        curator: "往届 TOK A 同学授权整理",
        outline: [
          "Exhibition 选物三原则：具体背景 > 抽象概念，避免百科式介绍",
          "Essay 双视角反驳段落（Claim → Counterclaim → Synthesis）自查清单",
          "常见伪命题避坑指南（避免写成泛泛的哲学感想）"
        ],
        formula: "Structure: Prompt → Specific Real-World Object → Explicit Link to Knowledge Question → Implication"
      },
      en: {
        title: "IB TOK Exhibition & Essay Argument Blueprint",
        note: "Curator note: Focuses on tightening real-world object links to AOKs rather than templates.",
        curator: "Contributed by Alumni (TOK A)",
        outline: [
          "3 criteria for concrete Exhibition objects with specific context",
          "Claim → Counterclaim → Synthesis paragraph audit checklist",
          "Common vague-prompt pitfalls to avoid"
        ],
        formula: "Structure: Prompt → Specific Real-World Object → Explicit Link to Knowledge Question → Implication"
      }
    },
    {
      id: "res-al-econ",
      curriculum: "A-Level",
      subject: "Econ",
      glyph: "Ec",
      tone: "green",
      sourceType: "external",
      sourceLabel: { zh: "外链 · Physics & Maths Tutor", en: "External · PMT Notes" },
      url: "https://www.physicsandmathstutor.com/economics-revision/",
      cnDirect: true,
      updated: "2026-11",
      bookmarks: 54,
      zh: {
        title: "A-Level Economics 宏观政策评价链（Evaluation）图谱",
        note: "学长推荐：整理了财政/货币/供给侧政策的标准画图与反论点链条，Essay 提分最快。",
        curator: "经济社推荐"
      },
      en: {
        title: "A-Level Economics Macro Policy Evaluation Chains",
        note: "Curator note: Clean diagram pairings and counter-argument chains for 25-mark essays.",
        curator: "Recommended by Econ Club"
      }
    },
    {
      id: "res-cs-algo",
      curriculum: "AP",
      subject: "CS",
      glyph: "CS",
      tone: "slate",
      sourceType: "external",
      sourceLabel: { zh: "外链 · VisuAlgo", en: "External · VisuAlgo" },
      url: "https://visualgo.net/zh",
      cnDirect: true,
      updated: "2026-11",
      bookmarks: 81,
      zh: {
        title: "VisuAlgo — 排序、递归与数据结构动态可视化",
        note: "学长推荐：支持中文界面、国内秒开，备考 AP CSA 排序复杂度与递归追踪的神器。",
        curator: "AI 社团技术组推荐"
      },
      en: {
        title: "VisuAlgo — Interactive Sorting & Recursion Visualizer",
        note: "Curator note: Fast in CN with bilingual UI; ideal for AP CSA tracing and recursion.",
        curator: "Recommended by AI Club"
      }
    },
    {
      id: "res-al-fm",
      curriculum: "A-Level",
      subject: "Math",
      glyph: "FM",
      tone: "indigo",
      sourceType: "internal",
      sourceLabel: { zh: "站内精编", en: "In-Site Guide" },
      cnDirect: true,
      updated: "2026-11",
      bookmarks: 49,
      zh: {
        title: "A-Level Further Maths 复数与矩阵几何变换速查",
        note: "学长推荐：把 Argand 图轨迹方程和 3×3 变换矩阵放进两页对照表，考前扫一遍就行。",
        curator: "管理员整理 · 校内验证",
        outline: [
          "复数轨迹 |z − a| = r、arg(z − a) = θ 与垂直平分线快速画图",
          "2D 反射/旋转/切变矩阵特征值与不变直线 (Invariant Lines) 判定",
          "De Moivre 定理求三角恒等式标准书写步骤"
        ],
        formula: "(cosθ + i sinθ)ⁿ = cos(nθ) + i sin(nθ)   |   det(M − λI) = 0"
      },
      en: {
        title: "A-Level Further Maths Complex Loci & Matrices Sheet",
        note: "Curator note: Two-page pairing of Argand diagram loci and 2D/3D matrix transforms.",
        curator: "Admin Curated · Verified",
        outline: [
          "Fast sketching for |z − a| = r, arg(z − a) = θ, and bisectors",
          "Invariant lines and determinant area scaling for 2D transforms",
          "De Moivre trigonometric identity proof steps"
        ],
        formula: "(cosθ + i sinθ)ⁿ = cos(nθ) + i sin(nθ)   |   det(M − λI) = 0"
      }
    }
  ],

  wishes: [
    {
      id: "W-027",
      status: "open",
      category: "campus",
      grade: "G10",
      time: { zh: "3 天前", en: "3 days ago" },
      verifiedVotes: 74,
      anonVotes: 29,
      zh: {
        title: "希望提前看到食堂每周菜单和热门窗口排队情况",
        desc: "现在每次下课冲去食堂才知道当天有没有想吃的菜，如果能提前一晚看菜单并给菜品打分就太爽了。",
        statusNote: "本学期高票候选 · 需对接后勤菜单源"
      },
      en: {
        title: "Preview daily cafeteria menus before lunch rush",
        desc: "Students only discover today's menu after walking over. A lightweight nightly menu card would save lunch time.",
        statusNote: "Top candidate · Needs reliable menu feed"
      }
    },
    {
      id: "W-021",
      status: "adopted",
      category: "study",
      grade: "G11",
      time: { zh: "1 周前", en: "1 week ago" },
      verifiedVotes: 68,
      anonVotes: 21,
      zh: {
        title: "IA / EE / 各类作业截止日期散落在不同老师的邮件和平台里",
        desc: "ManageBac、微信群、邮件到处都是 DDL，特别容易漏掉初稿提交时间，想要一个自动按紧急度排队的看板。",
        statusNote: "AI 社团第 2 期工作坊已立项"
      },
      en: {
        title: "IA / EE and assignment deadlines scattered across emails & portals",
        desc: "Draft deadlines are split across ManageBac, email, and class chats. Need a unified priority countdown board.",
        statusNote: "Adopted by AI Club Sprint #2"
      }
    },
    {
      id: "W-019",
      status: "building",
      category: "study",
      grade: "G11",
      time: { zh: "2 周前", en: "2 weeks ago" },
      verifiedVotes: 59,
      anonVotes: 18,
      zh: {
        title: "考前刷错题总要在相册里翻半天，缺少按章节分类的公式速查",
        desc: "希望有一个手机上单手就能翻的理科公式与易错点卡片库，考前 15 分钟在走廊直接过一遍。",
        statusNote: "3 位 G10–G11 同学开发中"
      },
      en: {
        title: "One-handed mobile formula & mistake cards for pre-exam review",
        desc: "Scrolling photo albums for old mistakes wastes time. Want chapter-tagged cards readable in 15 minutes.",
        statusNote: "In development by 3 students"
      }
    },
    {
      id: "W-012",
      status: "shipped",
      category: "campus",
      grade: "G9",
      time: { zh: "上学期", en: "Last semester" },
      verifiedVotes: 87,
      anonVotes: 34,
      linkedTool: "index.html#workbench",
      linkedToolTab: "schedule",
      zh: {
        title: "选课时只能把候选课表抄到纸上一格一格对时间冲突",
        desc: "每次选课周对完还是会撞课，重新选又得全盘推倒重来。",
        statusNote: "已解决 · 选课冲突检查器已上线"
      },
      en: {
        title: "Manually cross-checking course timetable overlaps on paper",
        desc: "Course selection week required checking every period block manually, still missing hidden conflicts.",
        statusNote: "Shipped · Schedule Conflict Checker"
      }
    },
    {
      id: "W-008",
      status: "shipped",
      category: "study",
      grade: "G11",
      time: { zh: "上学期", en: "Last semester" },
      verifiedVotes: 92,
      anonVotes: 41,
      linkedTool: "index.html#workbench",
      linkedToolTab: "ib",
      zh: {
        title: "算 IB 预估分、AP 5 分线和加权 GPA 每次都要找不同网站",
        desc: "国外算分网站在国内加载很慢还全是广告，想有一个干净、秒开、还能告诉我还差几分到目标的算分器。",
        statusNote: "已解决 · IB / AP / GPA 算分器已上线"
      },
      en: {
        title: "Fragmented, slow overseas calculators for IB, AP, and GPA",
        desc: "Overseas calculators are ad-heavy and slow on campus Wi-Fi. Wanted one clean tool with target-score advice.",
        statusNote: "Shipped · IB / AP / GPA Planner"
      }
    },
    {
      id: "W-029",
      status: "open",
      category: "campus",
      grade: "G10",
      time: { zh: "昨天", en: "Yesterday" },
      verifiedVotes: 41,
      anonVotes: 15,
      zh: {
        title: "想查下午自习课哪几间教室空着，不用一层楼一层楼敲门看",
        desc: "如果能结合公开课表标出当前时段大概率空闲的教室，晚自习和小组讨论会省事很多。",
        statusNote: "待认领 · 欢迎认领做静态课表推算版"
      },
      en: {
        title: "Find likely open study rooms from public room schedules",
        desc: "Checking floor by floor for an empty room during study blocks is disruptive; schedule-derived hints would help.",
        statusNote: "Open · Great candidate for static schedule logic"
      }
    }
  ],

  apCurves: {
    calc_bc: {
      name: "AP Calculus BC",
      mcqMax: 45,
      frqMax: 54,
      cuts: [0, 28, 41, 53, 62] // % for 1,2,3,4,5
    },
    phys_c: {
      name: "AP Physics C: Mechanics",
      mcqMax: 35,
      frqMax: 45,
      cuts: [0, 26, 39, 50, 61]
    },
    chem: {
      name: "AP Chemistry",
      mcqMax: 60,
      frqMax: 46,
      cuts: [0, 32, 46, 61, 74]
    },
    econ: {
      name: "AP Microeconomics",
      mcqMax: 60,
      frqMax: 30,
      cuts: [0, 36, 51, 66, 78]
    },
    csa: {
      name: "AP Computer Science A",
      mcqMax: 40,
      frqMax: 36,
      cuts: [0, 35, 49, 64, 76]
    }
  },

  demoCourses: [
    { id: "c-calc", name: "AP Calc BC", short: "Calc BC", slots: ["Mon-1", "Wed-1", "Fri-2"] },
    { id: "c-chin", name: "IB Chinese A", short: "Chin A", slots: ["Tue-2", "Thu-2", "Fri-2"] },
    { id: "c-phys", name: "AP Physics C", short: "Phys C", slots: ["Mon-3", "Wed-3", "Thu-1"] },
    { id: "c-econ", name: "IB Econ HL", short: "Econ HL", slots: ["Tue-1", "Thu-1", "Fri-4"] },
    { id: "c-chem", name: "AP Chemistry", short: "Chem", slots: ["Mon-2", "Wed-2", "Thu-3"] },
    { id: "c-cs", name: "AP CSA", short: "CSA", slots: ["Tue-3", "Fri-1"] }
  ]
};
