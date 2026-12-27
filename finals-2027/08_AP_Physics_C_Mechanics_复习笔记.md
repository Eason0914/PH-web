# 08 · AP Physics C: Mechanics 期末核心复习笔记

> 适用对象：Eason（上海平和 10.7，AP Physics 1 = 5，已掌握代数基础）
> 配套交互手帐：[08_AP_Physics_C_Mechanics_复习手帐.html](./08_AP_Physics_C_Mechanics_复习手帐.html) ｜ 返回总览：[期末复习总入口.md](../期末复习总入口.md)

---

## 一、考试元信息与考前硬截止

| 项目 | 核实信息 |
| :--- | :--- |
| **考试时间** | **2027-01-08（周五）09:00–10:30**（90 分钟，压轴最后一场，考完考周结束） |
| **考场** | **Room 412** ⚠️ **换考场提醒（平时教室 413 → 考场 412）** |
| **监考 / 权重** | 尹璐（任课监考）/ 吴元（副监考），27 人参考 ｜ Final Exam 占 Semester 1 总评 **20%** |
| **历史基线** | 1st MT `45/50`（中位 32.5），Midterm `100/100`（中位 83），3rd MT `49/50`（中位 43） |
| **考前硬截止** | **2026-12-27（周日）20:00** 提交 `Weekly check of coursework - Week 17`（Momentum Chapter Review MCQ 18 题 + FRQ Q1&Q2，Q3 选做，老师注明为 **Final Review 第一部分**） |

> **Week 17 提交前核查提醒（基于本地已写稿件）**
> 1. `w17 Chapter Review - Momentum MCQ.pdf` **Q4 当前勾选了 (A) 0，应修正为 (C) 36 J**。前两块等质量弹性碰撞不损动能（块 2 获 6.0 m/s），随后块 2 与块 3 完全非弹性粘连，末速 3.0 m/s，动能由 72 J 降至 36 J，净损 36 J。
> 2. `w17 Chapter Review - Momentum FRQ.pdf` **Q1(a)** 建议补全梯形面积算式 $\frac{1}{2}(10 + 2)\times 10^{-3}\times 2.0\times 10^3 = 12\text{ N}\cdot\text{s}$（呼应老师 Discussions 要求的完整步骤），**Q1(d)** 问 dissipated energy 建议明确写 `153.6 J dissipated`（$\Delta K = -153.6\text{ J}$）。

---

## 二、真实考纲核实（考什么 / 不考什么 / 题型与公式表）

ManageBac 尚未发单独的 Final Exam 细则通知，以下范围基于全学期 W1–W17 全部作业、3 次月考与期中卷、12/23 Energy Conservation Lab 及 `00_Introduction_for_G10_APC-M.pdf` 逐项核实。**考前建议向尹老师确认 2 点**：① 期末权重是全学期 Unit 1–4 综合还是偏重 Unit 3–4 ② 是否随卷附发官方 Equation Sheet 及 $g$ 统一取 `9.8` 还是 `10`。

### 1. 必考核心范围（Unit 1 至 Unit 4，按复习优先级排序）

| 优先级 | 单元 | 核实已授课与作业覆盖内容 | AP Physics C 专属微积分 / 建模焦点 |
| :---: | :--- | :--- | :--- |
| **P1 最高** | **Unit 4 · Linear Momentum** | 4.1 线性动量、4.2 冲量与动量变化、4.3 线性动量守恒与质心速度、4.4 弹性与非弹性碰撞（W15–W17 全覆盖） | $\vec{p}=m\frac{d\vec{r}}{dt}$、$\vec{J}=\int \vec{F}(t)\,dt$（含 $\int_0^\infty F_0 e^{-bt}\,dt$）、$\vec{F}_{\text{net}}=\frac{d\vec{p}}{dt}$ 图像凹凸性、$\vec{v}_{\text{cm}}$ 恒定、双体-弹簧最大压缩共速、1D/2D 碰撞与弹道摆 |
| **P1 极高** | **Unit 3 · Work & Energy** | 3.1 平动动能、3.2 恒力与变力做功、3.3 保守力与势能、3.4 机械能守恒（W13–W14、3rd MT、12/23 Lab） | $W=\int \vec{F}\cdot d\vec{r}$ 路径点积、动能定理积分推导、$F_x=-\frac{dU}{dx}$ 与 $\Delta U=-\int F_x\,dx$、非线性弹簧势能、$U(x)$ 平衡点与折返点及 $a(x)$ 作图、系统边界判别 |
| **P2 高** | **Unit 2 · Dynamics 进阶** | 2.2–2.5 牛顿定律、2.7 摩擦、2.8 弹簧与实验线性化、2.9 流体阻力（W7–W12、Midterm、3rd MT、Lab 1/2） | 线性阻力微分方程 $m\frac{dv}{dt}=mg-bv$ 与 $-bv$ 分离变量求 $v(t), a(t), x(t)$、二次阻力 $v_T=\sqrt{mg/D}$、串并联与三次非线性弹簧线性化、叠放双摩擦面符号推导 |
| **P3 速刷** | **Unit 1 · Kinematics 进阶** | 1.1–1.5 矢量、变加速微积分运动学、图像转换、参考系与相对速度、抛体（W1–W6、1st MT） | $x \leftrightarrow v \leftrightarrow a$ 求导积分链、路程 $\int |v|\,dt$、$a=v\frac{dv}{dx}$、沿曲线 $y=f(x)$ 隐式求导、2D 相对速度矢量三角形、抛体实验线性化 |

### 2. 明确不考范围与低概率灰区

- **明确不考（本学期未开讲）**：
  - **Unit 5 Torque and Rotational Dynamics**：转动运动学、力矩、转动惯量积分 $I = \int r^2\,dm$、转动平衡与转动牛二。虽然 9 月 `00_Introduction` 幻灯片曾将其列在 Term 1，但全学期实际授课止于 W17 Unit 4，未布置任何 Unit 5 内容。
  - **Unit 6 Energy and Momentum of Rotating Systems**（转动动能、角动量、滚动、轨道卫星）：Term 2 内容，不考。
  - **Unit 7 Oscillations / SHM**（简谐运动与摆）：Term 2 内容，不考。
- **灰区（无独立作业，仅保留公式意识）**：
  - **连续体定积分质心** $x_{\text{cm}} = \frac{1}{M}\int x\,dm$（W16–W17 密集考查离散质心速度 $\vec{v}_{\text{cm}}$，未布连续体积分题）。
  - **万有引力势能** $U_G = -\frac{GMm}{r}$（在 `3.3/3.4 Quiz` 出现过双星定性判断，未作定量计算专题）。
  - **功率** $P = \frac{dW}{dt} = \vec{F}\cdot\vec{v}$ 与 **2.10 圆周运动**（无独立作业）。

### 3. 题型分布与官方公式表对照

- **题型结构**（参照 `00_Introduction` p.2 与 90 分钟校内统考）：**MCQ + AP 风格 FRQ**。FRQ 围绕新版四类能力命题：① Mathematical Routines（纯符号/微积分推导）② Translation Between Representations（$x/v/a/F/U/p$ 图像与方程互转）③ Experimental Design & Analysis（变量线性化、斜率与误差分析）④ Qualitative/Quantitative Translation（文字论证与方程自洽）。
- **官方 Equation Sheet（CED p.204–206）给什么 vs 不给什么**：
  - **表上有**：SUVAT 方程、$\Delta x = \int v_x\,dt$、$\Delta v_x = \int a_x\,dt$、$\vec{x}_{\text{cm}}$、$\vec{a}_{\text{sys}}=\frac{\sum\vec{F}}{m_{\text{sys}}}$、$|\vec{F}_f|\le\mu|\vec{F}_N|$、$\vec{F}_s=-k\Delta\vec{x}$、$K=\frac{1}{2}mv^2$、$W=\int\vec{F}\cdot d\vec{r}$、$\Delta U=-\int\vec{F}_{\text{cf}}\cdot d\vec{r}$、$F_x=-\frac{dU}{dx}$、$U_s=\frac{1}{2}k(\Delta x)^2$、$\Delta U_g=mg\Delta y$、$\vec{p}=m\vec{v}$、$\vec{F}_{\text{net}}=\frac{d\vec{p}}{dt}$、$\vec{J}=\int\vec{F}_{\text{net}}\,dt=\Delta\vec{p}$、$\vec{v}_{\text{cm}}=\frac{\sum\vec{p}_i}{\sum m_i}$ 及基础微积分表。
  - **表上没有（必记或秒推）**：阻力微分方程指数解 $v(t)$ 与 $\tau=m/b$、$K=\frac{p^2}{2m}$、1D 弹性碰撞相对速度反向关系与末速公式、弹簧串联 $1/k_{\text{eq}}=\sum 1/k_n$ 与并联 $k_{\text{eq}}=\sum k_n$、平地斜抛 $H$ 与 $R$。

---

## 三、核心建模与微积分推导精要

以下略过 AP Physics 1 代数基础，直击 AP Physics C 专属的微积分推导、矢量建模与符号检验。

### 模块一：线性动量、冲量积分与碰撞质心（Unit 4 · P1）

#### 1. 动量微积分、动能换算与 $F(t)$ 图像凹凸性
$$\vec{p} = m\vec{v} = m\frac{d\vec{r}}{dt}, \qquad K = \frac{p^2}{2m}, \qquad \vec{F}_{\text{net}} = \frac{d\vec{p}}{dt}$$

- **比例速判**：等动能比动量用 $p = \sqrt{2mK} \propto \sqrt{m}$（重者动量大），等动量比动能用 $K \propto \frac{1}{m}$（轻者动能大）。
- **图像凹凸性判据**：由 $\frac{dp}{dt} = F_{\text{net}}(t)$ 与 $\frac{d^2p}{dt^2} = \frac{dF_{\text{net}}}{dt}$ 可知，只要 $F_{\text{net}} > 0$ 且不断增大（即使 $F(t)$ 自身上凸/下凹减速增长），$p(t)$ 的斜率仍在增大，故 **$p(t)$ 必为递增且上凹（concave up）**。

#### 2. 冲量积分与广义积分
$$\vec{J} = \Delta\vec{p} = \int_{t_1}^{t_2} \vec{F}_{\text{net}}(t)\,dt = \vec{F}_{\text{avg}}\Delta t$$

- **一维反弹**：先设正方向，反向弹回时 $v_f$ 与 $v_i$ 异号，冲量大小 $|\Delta p| = m(|v_f| + |v_i|)$，不可直接减速率。
- **二维时变力与斜碰**：沿 $x, y$ 分量独立积分 $\Delta p_x = \int F_x(t)\,dt$、$\Delta p_y = \int F_y(t)\,dt$。光滑地面斜撞对称反弹（与地面夹角 $\theta$、速率不变）时，水平动量不变，竖直冲量 $J_y = 2mv\sin\theta$。
- **指数衰减力广义积分**（W15 高频）：
  $$F(t) = F_0 e^{-bt}\quad (t \ge 0) \implies J_{\infty} = \int_0^{\infty} F_0 e^{-bt}\,dt = \left[-\frac{F_0}{b}e^{-bt}\right]_0^{\infty} = \frac{F_0}{b}$$
- **变质量开放系统定性判据**：漏水/落沙小车维持恒速时 $p = mv$ 随质量增减。喷水推进小车若每 $\Delta t$ 获得相同推进冲量，由于剩余质量 $m(t)$ 递减，加速度 $a = F_{\text{thrust}}/m(t)$ 随时间**递增**（非匀加速）。

#### 3. 质心速度守恒与双体-弹簧最大压缩
$$\vec{v}_{\text{cm}} = \frac{\sum m_i \vec{v}_i}{\sum m_i} = \frac{\vec{p}_{\text{sys}}}{M_{\text{tot}}}, \qquad \vec{a}_{\text{cm}} = \frac{\sum \vec{F}_{\text{ext}}}{M_{\text{tot}}}$$

- **铁律**：只要系统所受合外力为零（$\sum \vec{F}_{\text{ext}} = 0$），无论内部发生弹性碰撞、完全非弹性粘连、炸裂还是弹簧压缩释放，**$\vec{p}_{\text{sys}}$ 与 $\vec{v}_{\text{cm}}$ 全程严格不变**。
- **双滑块-弹簧最大压缩瞬间（W16 核心题型）**：
  1. 两物体间距极小瞬间相对速度为零，故两物共速 $v_1 = v_2 = v_{\text{cm}} = \frac{m_1 v_{1i} + m_2 v_{2i}}{m_1 + m_2}$。
  2. 此时系统总动量仍等于初动量，动能转化为弹性势能的部分恰好等于「完全非弹性粘连」的动能差：
     $$U_{s,\max} = K_i - \frac{1}{2}(m_1 + m_2)v_{\text{cm}}^2 = \frac{1}{2}\frac{m_1 m_2}{m_1 + m_2}(v_{1i} - v_{2i})^2$$
  3. 弹簧彻底恢复原长分离后，若无摩擦则弹性势能全归还动能，整体等价于一次 1D 弹性碰撞。

#### 4. 碰撞模型与两段法边界

| 碰撞类型 | 动量守恒 | 机械能守恒 | 核心方程与秒杀技巧 |
| :--- | :---: | :---: | :--- |
| **1D 弹性碰撞** | ✅（$\sum F_{\text{ext}}=0$） | ✅（$\Delta K = 0$） | 联立 $m_1 v_{1i}+m_2 v_{2i}=m_1 v_{1f}+m_2 v_{2f}$ 与相对速度反向 $v_{1i}-v_{2i}=-(v_{1f}-v_{2f})$，避开二次方程 |
| **完全非弹性碰撞** | ✅（$\sum F_{\text{ext}}=0$） | ❌（动能损失最大） | 末态共速 $v_f = v_{\text{cm}}$，损能 $\Delta K_{\text{loss}} = K_i - \frac{p_{\text{tot}}^2}{2(m_1+m_2)}$ |
| **弹道摆 / 碰撞接斜面** | 仅碰撞瞬间 ✅ | 仅碰撞后摆动/滑行 ✅ | **严格分段**：阶段 1（极短碰撞）只用动量守恒，不可写 $mgh=\frac{1}{2}m_1 v_0^2$，阶段 2（上摆/上坡）才用机械能守恒 |
| **2D 斜碰** | ✅（$x, y$ 分别守恒） | 视题干 | 先定 $x$ 轴沿初动量方向，写 $\sum p_{x,i}=\sum p_{x,f}$ 与 $0=\sum p_{y,f}$，特别核对 $\sin/\cos$ 对应关系 |

- **1D 弹性碰撞静止靶（$v_{2i}=0$）速查与极限检验**：
  $$v_{1f} = \frac{m_1 - m_2}{m_1 + m_2}v_{1i}, \qquad v_{2f} = \frac{2m_1}{m_1 + m_2}v_{1i}$$
  极限验证：① $m_1 = m_2 \Rightarrow v_{1f}=0, v_{2f}=v_{1i}$（交换速度）② $m_1 \ll m_2 \Rightarrow v_{1f}\approx -v_{1i}, v_{2f}\approx 0$（撞墙原速反弹）③ $m_1 \gg m_2 \Rightarrow v_{1f}\approx v_{1i}, v_{2f}\approx 2v_{1i}$（重球撞轻球，轻球获两倍初速）。

---

### 模块二：变力做功、势能函数 $U(x)$ 与能量守恒（Unit 3 · P1）

#### 1. 变力做功与动能定理微积分推导
$$W = \int_{\vec{r}_i}^{\vec{r}_f} \vec{F}\cdot d\vec{r} = \int_{x_i}^{x_f} F_x\,dx + \int_{y_i}^{y_f} F_y\,dy$$

- **正交零功**：若力仅沿 $\hat{i}$ 方向（如 $\vec{F}=-6x^2\hat{i}$），而位移纯沿 $y$ 方向，则 $\vec{F}\cdot d\vec{r} = 0$，做功严格为零。
- **动能定理 FRQ 推导模板**：
  $$W_{\text{net}} = \int_{x_i}^{x_f} F_{\text{net}}\,dx = \int_{x_i}^{x_f} m\frac{dv}{dt}\,dx = \int_{v_i}^{v_f} m v\,dv = \frac{1}{2}mv_f^2 - \frac{1}{2}mv_i^2 = \Delta K$$

#### 2. 保守力与势能函数的双向微积分（防踩坑核心）
$$F_x(x) = -\frac{dU}{dx}, \qquad \Delta U = -W_c = -\int_{x_i}^{x_f} F_x(x)\,dx$$

- **保守力判据**：任意闭合路径做功为零（$\oint \vec{F}\cdot d\vec{r} = 0$），或做功只与起止位置有关而与路径无关。
- **非线性弹簧实战（直击 Eason 3rd MT 前错点）**：
  - 已知 $U_s(\Delta y) = \frac{1}{2}k(\Delta y)^3$，求悬挂物块 $m$ 静止平衡伸长量时，**严禁套 $k\Delta y = mg$**。先求导得弹力大小 $|F_s| = \left|-\frac{dU_s}{d(\Delta y)}\right| = \frac{3}{2}k(\Delta y)^2$，再令 $\frac{3}{2}k(\Delta y)^2 = mg \Rightarrow \Delta y = \sqrt{\frac{2mg}{3k}}$。
  - 已知压缩非线性弹簧所需**外力** $F_{\text{ext}}(x) = e^{kx}$，弹簧自身保守力为 $F_s(x) = -e^{kx}$，故 $\Delta U = -\int_0^D (-e^{kx})\,dx = \frac{1}{k}(e^{kD} - 1)$。注意两处负号抵消，压缩势能必为正值。

#### 3. 势能曲线 $U(x)$ 全景分析框架
在保守系统中 $E = K(x) + U(x) = \text{const}$，作水平总能量线 $y = E$ 即可直接读出全部运动特征：

| 图像特征 | 数学条件 | 物理结论与易错点 |
| :--- | :--- | :--- |
| **受力与加速度** | $F_x = -\frac{dU}{dx},\ a_x = -\frac{1}{m}\frac{dU}{dx}$ | 力始终指向 $U(x)$ **下坡方向**，曲线最陡处受力最大，极值点处 $|F|=0$ |
| **稳定平衡** | $U'(x_0) = 0$ 且 $U''(x_0) > 0$（谷底） | 偏离后受指向 $x_0$ 的恢复力，在 $F(x)$ 图像上对应零点且斜率 $F'(x_0) < 0$ |
| **不稳定平衡** | $U'(x_0) = 0$ 且 $U''(x_0) < 0$（峰顶） | 轻微扰动即远离，在 $F(x)$ 图像上对应零点且斜率 $F'(x_0) > 0$ |
| **随遇平衡** | 某区间 $U(x) = \text{const}$ | 区间内处处 $F_x = 0$ |
| **折返点与有界性** | $U(x) = E$（即 $K = 0$） | $U(x) > E$ 为禁区。无阻尼粒子夹在两折返点之间做**往复振荡**，不会停在谷底 |
| **最大速率位置** | 处于允许区内的 $U(x)$ 最小值点 | 由 $v_{\max} = \sqrt{\frac{2(E - U_{\min})}{m}}$ 求出，等价于合外力为零位置 |

- **斜面撞弹簧最大动能位置**：滑块沿光滑斜面下滑撞击弹簧时，刚接触瞬间 $kx = 0 < mg\sin\theta$，合外力仍沿斜面向下，滑块继续加速。直到压缩至 **$kx = mg\sin\theta$（合力为零）** 处动能才达到最大值，而非刚接触瞬间。
- **系统边界与机械能守恒**：
  - 仅选「物块」为系统：重力是外力做功，系统没有重力势能，机械能不恒定（$\Delta K = W_g + W_f$）。
  - 选「物块 + 地球」为系统：重力是内力计入 $U_g$，摩擦为外力耗散，写 $K_i + U_i + W_{\text{nc}} = K_f + U_f$，**绝不能同时计入 $W_g$ 和 $\Delta U_g$**（避免重复记账）。

---

### 模块三：阻力微分方程与弹簧/动力学高阶建模（Unit 2 · P2）

#### 1. 线性阻力 $\vec{F}_r = -b\vec{v}$ 完整微分方程推导（FRQ 必练）

- **情景 A：静止释放下落（选向下为正方向）**
  1. 列牛二微分方程：$m\frac{dv}{dt} = mg - bv$
  2. 终末速度（FRQ 必写条件 $\sum F = 0$）：$mg - bv_T = 0 \implies v_T = \frac{mg}{b}$，定义时间常数 $\tau = \frac{m}{b}$
  3. 分离变量并带定积分上下限：
     $$\int_0^v \frac{dv'}{v' - v_T} = -\int_0^t \frac{b}{m}\,dt' \implies \ln\left(\frac{v_T - v}{v_T}\right) = -\frac{t}{\tau}$$
  4. 指数化得速度、加速度与下落位移解析解：
     $$v(t) = v_T\left(1 - e^{-t/\tau}\right), \qquad a(t) = \frac{dv}{dt} = g\,e^{-t/\tau}, \qquad y(t) = \int_0^t v(t')\,dt' = v_T\left[t - \tau\left(1 - e^{-t/\tau}\right)\right]$$
  5. **几何特征**：$v(t)$ 在 $t=0$ 的切线斜率为 $g$，该切线在 $t = \tau$ 处交水平渐近线 $v = v_T$。$t = \tau$ 时速度达 $v_T(1 - e^{-1}) \approx 63.2\%\,v_T$，永远不会在有限时间内严格达到 $v_T$。
- **情景 B：无重力水平减速（初速 $v_0$）**
  $$m\frac{dv}{dt} = -bv \implies v(t) = v_0 e^{-t/\tau}, \qquad x(t) = v_0\tau\left(1 - e^{-t/\tau}\right), \qquad x_{\max} = \lim_{t\to\infty} x(t) = \frac{mv_0}{b}$$
  **物理直觉**：减速到完全静止需要无穷长时间，但滑行总距离有限（$v_0\tau$）。
- **情景 C：二次阻力 $F_r = -Dv^2$ 与有阻力竖直上抛**
  - 终末速度：$v_T = \sqrt{\frac{mg}{D}}$，下落瞬时加速度 $a = g - \frac{D}{m}v^2 = g\left(1 - \frac{v^2}{v_T^2}\right)$。
  - **上抛 vs 下落时间对比**：上升阶段阻力与重力同向（$a_{\text{up}} = g + f/m > g$），下落阶段阻力与重力反向（$a_{\text{down}} = g - f/m < g$）。往返路程相同，上升段平均速率更大，故 **$t_{\text{up}} < t_{\text{down}}$**。

#### 2. 弹簧等效与多物体力学速查（已掌握，仅留高阶要点）
- **弹簧组合**：串联受力相同、伸长相加 $\frac{1}{k_{\text{eq}}} = \sum \frac{1}{k_n}$，并联伸长相同、力相加 $k_{\text{eq}} = \sum k_n$，均匀弹簧截半后每半劲度系数翻倍为 $2k$。
- **叠放双摩擦面（$m_1$ 在 $m_2$ 上，绳挂 $M$）**：上下两面支持力不同（$N_1 = m_1 g$，$N_2 = (m_1 + m_2)g$），$m_1$ 所受静摩擦 $f_1$ 必以反作用力作用在 $m_2$ 上。未相对滑动的最大加速度受限于 $a_{\max} = \mu_{s1}g$。
- **斜拉/斜推支持力**：与水平成 $\theta$ 时 $N = mg \mp F\sin\theta$（拉减推加），临界不离地条件为 $N = 0$。

---

### 模块四：微积分运动学与实验线性化总表（Unit 1 & 全学期实验 · P3）

#### 1. AP C 运动学四个高频微积分套路
1. **极值与端点**：最远位置令 $v = 0$，最大速率令 $a = 0$ **并必须对比区间端点值**。
2. **位移 vs 路程**：有折返时先解 $v(t) = 0$ 的时刻，分段取绝对值求总路程 $\text{distance} = \int |v(t)|\,dt$。
3. **无时间变量的链式法则**：已知 $a(x)$ 时用 $a = \frac{dv}{dt} = \frac{dv}{dx}\frac{dx}{dt} = v\frac{dv}{dx} \implies \int_{v_0}^v v'\,dv' = \int_{x_0}^x a(x')\,dx'$。沿给定曲线 $y = f(x)$ 运动时，$v_y = f'(x)v_x$，恒速率运动等价于 $\vec{a}\cdot\vec{v} = 0$（$\vec{a}\perp\vec{v}$）。
4. **惯性参考系与 2D 相对速度**：$\vec{v}_{A/B} = \vec{v}_A - \vec{v}_B$。匀速参考系中 $v(t)$ 图整体竖直平移，斜率 $a(t)$ 不变。

#### 2. 全学期 5 个核心实验线性化模板（FRQ Q3 必背）

| 实验场景 | 原始物理关系 | 线性化作图（纵轴 vs 横轴） | 理论斜率与物理意义 | 截距 / 常见误差判据 |
| :--- | :--- | :--- | :--- | :--- |
| **Lab 1 气垫导轨测 $g$** | $a = g\sin\theta - c$ | $a$ vs $\sin\theta$ | $\text{slope} = g$ | 残余恒定摩擦导致负纵截距 $-c$ |
| **平抛测初速 $v_0$** | $x = v_0\sqrt{\frac{2h}{g}}$ | $x^2$ vs $h$ | $\text{slope} = \frac{2v_0^2}{g} \Rightarrow v_0 = \sqrt{\frac{g\cdot\text{slope}}{2}}$ | 多高度多次测量取平均降随机误差 |
| **非理想三次弹簧（Lab Quiz 2）** | $F = k_1\Delta x + k_3(\Delta x)^3$ | $(F - k_1\Delta x)$ vs $(\Delta x)^3$ | $\text{slope} = k_3$ | ⚠️ 横轴单位 $\text{m}^3$，斜率单位 $\text{N/m}^3$ |
| **Energy Lab 斜面滑车** | $m g\Delta h = \frac{1}{2}mv^2$ | $v^2$ vs $\Delta h$ | $\text{slope} = 2g \Rightarrow g = \frac{\text{slope}}{2}$ | 轨道摩擦与空气阻力使实测 $g$ 偏小，质量 $m$ 约掉故质量测错不解释偏差 |
| **Energy Lab 弹簧静态 vs 动态** | 静态 $mg = kx$，动态 $mgx_{\max} = \frac{1}{2}kx_{\max}^2$ | 均画 $mg$ vs $x$ | 静态 $\text{slope} = k$，动态 $\text{slope} = \frac{k}{2} \Rightarrow k = 2\cdot\text{slope}$ | 静态胡克定律更可靠（不受空气阻力、弹簧内耗与视频抽帧误差影响） |

---

## 四、高频丢分红线与 Eason 个人易错档案

全部条目均对应本学期真实作业、测验与讨论记录：

1. **非线性势能硬套线性胡克定律**（来源：`3.3 PE Quiz` Q3）：给定 $U_s(\Delta y) = \frac{1}{2}k(\Delta y)^3$ 等非二次势能，必须先算 $F = -dU/dy$，绝不能套 $F = k\Delta y$。
2. **多阶段碰撞漏算后段动能损失**（来源：`w17 Momentum MCQ` Q4）：逐阶段分开核算，弹性碰撞 $\Delta K = 0$，后续粘连碰撞仍会损失大量动能。
3. **碰撞缓冲期误判系统总动量变化**（来源：`w16 Unit 4 Progress Check` Q7/Q16）：弹簧压缩把动能暂存为势能，内力成对抵消，合外力为零则系统总动量全程守恒。
4. **$F(t)$ 下凹误套到 $p(t)$ 凹凸性**（来源：`w16 Unit 4 Progress Check` Q15）：牢记 $F(t)$ 是 $p(t)$ 的导数而非本身，$F > 0$ 且递增必对应 $p(t)$ 上凹。
5. **1D/2D 动量代入漏写负号或写错三角函数**（来源：`w16 FRQ` Q2 漏写 `-0.12` 负号、Q6 纵分量误写 `cos 45°`）：即使心算对了，FRQ 过程符号错误仍扣步骤分。
6. **势能曲线 $U(x)$ 三大误区**（来源：`w14 conservative F&PE`）：无阻尼粒子在两折返点间振荡不停谷底，平衡点必满足 $U'=0$（斜坡点不是不稳定平衡），极值点受力为零。
7. **阻力模型混套与区间差漏减初值**（来源：`w12 resistive F quiz`）：写完指数式立刻代 $t=0$ 验初速，算 $[t_1, t_2]$ 速度变化用 $v(t_2)-v(t_1)$。
8. **实验线性化单位漏同步与用数据点算斜率**（来源：`w13 Lab Quiz 2`、`期中复习`）：坐标做次方变换后单位必须同步次方，算斜率必须取**最佳拟合线上两点**并在图上标出。
9. **审题字眼与量纲细节**（来源：`w13 W.E.T.`、`w8 Q7`、`w17 FRQ Q1(d)`）：分清「损失比例 $1-K_f/K_i$」vs「剩余比例」，「energy dissipated」答正值，多问逐项回核，全卷统一 $g$ 并明示。

---

## 五、FRQ 审题答题自检清单与复习排期建议

### 考场 FRQ 8 步防扣分清单
- [ ] **定系统与正方向**：开题先写明 System 边界与坐标正方向（如 `Take right as +x`），每处反向速度显式带负号。
- [ ] **写基本物理原理起步**：Derive / Justify 题首行必写出发定律（$\sum F = ma$、$F_x=-dU/dx$、$\sum p_i=\sum p_f$、$v_T$ 先写 $\sum F=0$）。
- [ ] **检查题目允许符号集合**：纯符号题答完核对结果中是否只含题干允许变量（如 $m, v_0, \theta, g$），不含中间变量 $T, N, t$。
- [ ] **双保险验算（量纲 + 极限）**：检查单位是否匹配目标量，并代一个极限值（$m_1=m_2$、$\theta=0$、$\mu=0$、$t\to 0/\infty$）验证退化行为。
- [ ] **FBD 规范**：只画作用在该物体上的真实外力，箭尾起于质点，不画 $ma$ 和分力，标注施力者。
- [ ] **图像与面积题**：微积分面积写出拆解算式（如梯形/三角形各项之和），求斜率标出最佳拟合线上所取两点。
- [ ] **能量与碰撞不串用**：先判碰撞过程有无外冲量（动量）及是否弹性（动能），不把重力功与重力势能重复计入。
- [ ] **末位复查**：核对有效数字、物理单位、每小问是否答全（如同时问大小与方向角）。

### 建议复习优先级与时长分配（总计约 4.5–5.0 小时）

| 阶段 | 建议时段 | 核心任务 | 预计时长 |
| :--- | :--- | :--- | :---: |
| **Step 0（硬截止）** | **12/27（周日）晚 20:00 前** | 修正 W17 MCQ Q4（改为 C 36 J）与 FRQ Q1(a)(d) 过程，合并 PDF 提交 ManageBac | 20 min |
| **Step 1（核心深化）** | **1/2 或 1/3（考前预热）** | 通读本笔记模块一 + 模块二，用交互手帐实操势能井 $U(x)$ 与碰撞质心舞台，重刷 `3.3/3.4 Quiz` 错点 | 1.5 h |
| **Step 2（压轴专攻）** | **1/7（周四）下午无考空档** | ① 手推两类线性阻力 ODE ② 限时刷 2–3 道 Unit 3+4 综合 FRQ（碰撞+弹簧+斜面/抛体）③ 过一遍 5 大实验线性化模板 | 2.5 h |
| **Step 3（考前速查）** | **1/8（周五）早 08:00–08:40** | 切换手帐至「考前速查卡」视图过公式口袋 + 9 条丢分红线，确认直奔 **Room 412（非 413）** | 30 min |
