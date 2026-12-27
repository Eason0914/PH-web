# 04 · AP Computer Science A 期末复习笔记

## 一、考试元信息与备考定位

- **考试时间**：2027-01-05（周二）12:30–14:00（90 分钟，与上午高一语文结束间隔 2 小时）
- **考场**：**Room 409**（换考场提醒：平时教室 414 调整至 **409**）
- **监考**：吴元（任课监考）/ 周昭（副监考），参考人数 25 人
- **个人基线**：Midterm `91/100`（中位数 73，MCQ 错第 4、6、8 题），First Assessment `96.36/100`，Quiz 1 `19/19`，近期 `ScopeAndThis 13/14`，`PassReturnValues 13/16`，`FRQ Class Creation 8/9`，`Array Creation Lab 9/10`，`ScoreBoard Lab 10/10`
- **复习优先级与建议总时长（约 3.5 小时）**：
  1. **P0（90 分钟）**：Unit 3（`static` vs `final`、`private` 同类互访、Pass-by-Value 内存模型、`this` 与作用域遮蔽）+ Unit 4 1D Array 核心算法手写与追踪（`WeatherStats` / `ArrayTransformer` / `Sound` 同类题）
  2. **P1（60 分钟）**：Unit 2 期中后新内容（`for` 循环计数、嵌套循环行列与三角形、`break` vs `return`、String 滑窗遍历）+ 12/24 新上传的 Unit 4.3 `2D Array` 与 Unit 4.5 `ArrayList` 核心操作与漏删坑
  3. **P2（40 分钟）**：Unit 1 高频细碎坑速扫（整型除法与强转位置、`+=` 与拼接、`Math.random()` 边界、`void` 与 `null`）+ 纸笔限时手写 2 道短 FRQ（无 IDE 补全，专练括号与分号零笔误）
  4. **考前 20 分钟（1/5 午休后）**：只刷本文第四节「高频报错红线 + Eason 错题复盘」与第五节「FRQ 自检清单」

---

## 二、核实考纲：新版 4-Unit 划分、必考/不考范围与 Quick Reference

### 1. 新旧 AP CSA 考纲结构区分

本学期课程（吴元老师，`CSA_1_1_introduction.pdf` 第 12 页）严格采用 **College Board 2025–2026 新版 4-Unit AP CSA CED**，与旧版 10-Unit 划分不同：

| 新版 2025–2026 CED 单元 | 对应旧版单元 | 本学期实际授课课件与任务核实 | 期末状态 |
| :--- | :--- | :--- | :--- |
| **Unit 1: Using Objects and Methods** (1.1–1.15) | 旧 Unit 1 + Unit 2 | 全套 11 份课件（变量、表达式、输出、强转、API、方法签名、`Math`、对象、`String`） | **必考**（作基础融入全卷） |
| **Unit 2: Selection and Iteration** (2.1–2.12) | 旧 Unit 3 + Unit 4 | `Unit2_1_Selection` + `Unit2_2_Loop`（期中只考到 `while`，**`for` / 嵌套循环 / `break` 均为期中后新增**） | **必考**（`for` 与嵌套循环重点） |
| **Unit 3: Class Creation** (3.1–3.7) | 旧 Unit 5 | `Unit3_Class_Creation`（封装、构造器、方法重载、`static`、传参、Scope、`this`）+ 4 次 CB 练习与 `GameSpinner` FRQ | **核心必考**（最高失分重灾区） |
| **Unit 4: Data Collections** (4.1–4.17 节选) | 旧 Unit 6 + 7 + 8 | 12/11 `DataSet` / `1D Array` / `Using Arrays` + 4 次数组作业/FRQ，12/24 新传 `2DArray` 与 `ArrayList_intro` | **1D Array 核心必考**，`2D Array` 与 `ArrayList` `[待确认权重]` |
| **旧版 Unit 9: Inheritance** | 旧 Unit 9（继承/多态） | **2025–2026 新版 AP CSA CED 已永久移除**，本学期未授 | **明确不考** |

### 2. 明确不考范围与官方排除语法

- **不考知识模块**：
  - 继承与多态（`extends`、`super`、`abstract`、`interface`、动态绑定），新版 CED 已删除
  - 文件读写（`File` / `Scanner` 读文本，Topic 4.2）、Searching & Sorting（Binary Search、Selection / Insertion / Merge Sort，Topics 4.14–4.15）、Recursion 深度专题（Topics 4.16–4.17），本学期进度停在 `Unit4_5ArrayList_intro`（注：仅在 Unit 1.9 附录轻提过 3 页 `factorial` 递归概念，非主考）
  - 整数补码与二进制编码推导（`CSA_1_2` 第 42–44 页明确标注 `out of exam scope`，但 `int` 溢出本身在考纲内）
- **AP CSA 排除语法**（见 `Unit2_2_Loop` 第 59 页与 `unit4_lab2_frq_worksheet`）：
  - 不考 `do-while`、`continue`、`switch`、labeled `break`
  - 不考 `String.charAt(i)`，单字符统一用 `s.substring(i, i + 1)`
  - FRQ 禁止调用 `java.util.Arrays` 工具方法（如 `Arrays.sort`），必须手写标准循环遍历

### 3. 题型结构与 AP Java Quick Reference

- **题型**：90 分钟闭卷笔试，包含 **AP 风格 Code Tracing / 概念辨析 MCQ** 与 **手写 Java 代码 FRQ**（吴老师在首课明确强调期末须脱离 IDE 独立手写代码，具体 MCQ/FRQ 题量与分值占比 `[待确认]`）。
- **AP Java Quick Reference 核心可用方法**（FRQ 优先只用下表内的方法，最稳妥）：

| 类 / 结构 | Quick Reference 核心成员与签名 | 易混对比提醒 |
| :--- | :--- | :--- |
| **`String`** | `int length()`, `String substring(int from, int to)`, `String substring(int from)`, `int indexOf(String str)`, `boolean equals(String other)`, `int compareTo(String other)` | `length()` 有括号，区间左闭右开 `[from, to)`，`substring(len)` 返回 `""` |
| **`Math`** | `static int abs(int)`, `static double abs(double)`, `static double pow(double, double)`, `static double sqrt(double)`, `static double random()` | `pow`/`sqrt`/`random` 均返回 `double`，`Math.max`/`min` 不在表中 |
| **`Integer` / `Double`** | `Integer.MIN_VALUE`, `Integer.MAX_VALUE`, `Integer.parseInt(String)`, `Double.parseDouble(String)` | 2025–2026 新版新增 `parseInt`/`parseDouble`，用于字符串转数值 |
| **`ArrayList<E>`** | `int size()`, `boolean add(E obj)`, `void add(int index, E obj)`, `E get(int index)`, `E set(int index, E obj)`, `E remove(int index)` | `size()` 有括号，`set` 与 `remove` 会返回**被替换或被删掉的旧元素** |
| **1D / 2D Array** | `arr.length`（1D 元素个数），`mat.length`（2D 行数），`mat[0].length` 或 `mat[r].length`（2D 列数） | **`length` 是属性无括号**，区分 `String.length()` 与 `ArrayList.size()` |
| **`Object`** | `boolean equals(Object other)`, `String toString()` | 对象与 `String` 拼接时隐式调用 `toString()` |

---

## 三、核心语法模型、内存语义与经典算法模式

> 已掌握的基础声明、基本运算符与常规 `if`/`while` 语法不再展开，以下只聚焦高频陷阱、内存模型与可复用代码模式。

### 1. Unit 1 高频坑点速检（表达式、强转、String 与 Math）

1. **运算类型只看当前操作数，不看左侧接收变量**
   - `double d = 9 / 4;` 先执行 `int` 除法得 `2`，再拓宽为 `2.0`。
   - 强转 `(double)` 优先级高于 `/`，故 `(double) 9 / 4` 得 `2.25`，而 `(double) (9 / 4)` 仍得 `2.0`。
   - `(int)` 是**向零截断**而非向下取整：`(int) -5.99 == -5`。四舍五入模板：正数 `(int)(x + 0.5)`，负数 `(int)(x - 0.5)`。
2. **`+` 左结合与复合赋值 `+=` 展开**
   - `1 + 2 + "Z"` 为 `"3Z"`，`"Z" + 1 + 2` 为 `"Z12"`，`"Z" + (1 + 2)` 为 `"Z3"`。
   - `x += expr` 等价于 `x = x + (expr)`（带隐式强转）。`String str = "0"; str += str + 0 + 8;` 展开为 `"0" + "0" + 0 + 8`，结果 `"0008"`。
3. **`String` 不可变、`==` vs `.equals()`、`""` vs `null`**
   - 任何 String 方法都不修改原对象，必须重新接回：`s = s.substring(1);`。
   - 比较内容一律用 `.equals()`，`==` 只比较内存地址（仅用于判断同一对象或 `== null`）。
   - `""` 是长度为 0 的有效对象，`null` 不指向任何对象，对 `null` 调方法立即抛出 `NullPointerException`。
   - `s.compareTo(t)` 按字典序比较：`< 0` 表示 `s` 在前，`0` 表示相等，`> 0` 表示 `s` 在后（大写字母 ASCII 小于小写字母，如 `"B".compareTo("a") < 0`）。
4. **`Math.random()` 范围公式（高频扣分点）**
   - `Math.random()` 返回 `[0.0, 1.0)` 的 `double`，**永远不会取到 `1.0`**。
   - 生成 `[min, max]` 闭区间随机整数（共 `max - min + 1` 个整数）：
     ```java
     int n = (int) (Math.random() * (max - min + 1)) + min;
     ```
   - 典型错法：`(int) Math.random() * 6 + 1`（缺括号，强转先于乘法，永远为 `1`）以及 `(int)(Math.random() * 10)`（生成 `0–9` 而非 `1–9`，`1–9` 必须乘 `9` 再加 `1`）。
5. **`int` 溢出与 `void` 调用边界**
   - `Integer.MAX_VALUE + 1` 回绕为 `Integer.MIN_VALUE`（`-2147483648`），运行时不报错。`Math.abs(Integer.MIN_VALUE)` 仍是负数。
   - `void` 方法不能赋给变量，也不能放进 `System.out.println(...)`，只能单独成句调用。

---

### 2. Unit 2 逻辑判断与循环追踪（含期中后新增 `for` 与嵌套循环）

1. **运算符优先级与短路求值（Short-Circuit Evaluation）**
   - 优先级从高到低：`!` / `(type)` → `* / %` → `+ -` → `< <= > >=` → `== !=` → `&&` → `||`。
   - `A && B` 当 `A` 为 `false` 时跳过 `B`，`A || B` 当 `A` 为 `true` 时跳过 `B`。
   - 防崩溃守卫顺序**不可颠倒**：
     ```java
     if (s != null && s.length() > 0)              // 防 NullPointerException
     if (den != 0 && num / den > 2)                // 防 ArithmeticException
     while (i < arr.length && arr[i] == 0)         // 防 ArrayIndexOutOfBoundsException
     ```
2. **De Morgan 定律与分支结构**
   - `!(a && b)` 等价于 `!a || !b`，`!(a || b)` 等价于 `!a && !b`，注意比较符取反时等号反转（`<` 变 `>=`，`>` 变 `<=`）。
   - 多分支若前面条件范围更大（如 `if (x < 10) return ...` 写在 `if (x < 5)` 之前），后续分支永远不可达。
   - 多个独立 `if` 会依次检查并覆盖结果，`if / else if / else` 最多命中一个分支。无大括号时 `else` 与最近的未配对 `if` 绑定（Dangling `else`）。
3. **循环迭代次数与三大坏循环**
   - 通用计数：`for (int k = a; k < b; k++)` 执行 `b - a` 次（若 `b >= a`），`<=` 执行 `b - a + 1` 次。步长 `k += step` 时不要硬套除法，直接写出首末项检验边界是否踩中。
   - 条件判断总次数 = 循环体执行次数 + 1（最后一次失败退出）。
   - 三类坏循环：缺 update（死循环）、循环头后误加分号 `while (i <= 100);`（空体死循环）、初始条件即 `false`（执行 0 次且不报错）。
   - 累加器必须声明在循环外，声明在循环内会每轮归零。
4. **`break` vs `return` 与嵌套循环**
   - `break` **只跳出当前最内层循环**，外层循环继续运行。`return` 直接结束整个方法。
   - 矩形嵌套循环（内外独立）总次数 = `outer × inner`。三角形嵌套循环（内层上界依赖外层，如 `for (int r = 1; r <= n; r++) for (int c = 1; c <= r; c++)`）总次数 = `1 + 2 + ... + n = n(n + 1)/2`。
5. **String 遍历必考边界**
   - 单字符遍历：`for (int i = 0; i < s.length(); i++)`，切忌写 `<=`（会抛 `StringIndexOutOfBoundsException`）。
   - 长度为 `len` 的滑窗查找（如匹配 `target`）：
     ```java
     for (int i = 0; i <= s.length() - target.length(); i++) {
         if (s.substring(i, i + target.length()).equals(target)) {
             count++;
         }
     }
     ```
   - 区分**重叠计数**（匹配后 `i++`）与**不重叠计数**（匹配后 `i += target.length()`，否则 `i++`）。双指针回文循环条件用 `left < right`，不要用 `!=`（偶数长度会交错跳过导致死循环）。

---

### 3. Unit 3 类设计、`static` 规则与 JVM 内存语义

1. **Encapsulation 与 `private` 的类级访问权限（高频易错！）**
   - 所有实例变量与内部辅助方法通常声明为 `private`，外部类（client）只能通过 `public` 构造器和方法交互。
   - **关键红线**：`private` 是**类级（class-level）**限制，不是对象级限制。在类 `Foo` 内部的方法里，可以直接读写另一个 `Foo` 参数对象的私有字段（如 `other.val`），无需经过 getter：
     ```java
     public boolean isGreater(BoolTest other) {
         return this.one > other.one; // 完全合法！同在 BoolTest 类源码内
     }
     ```
2. **构造器（Constructor）四条铁律**
   - 名字与类名严格一致，**没有任何返回类型（连 `void` 也不能写）**，否则变成普通方法。
   - 重载（Overloading）只看参数列表的**数量、类型、顺序**，不看参数名或返回类型。
   - **默认构造器规则**：仅当程序员**一个构造器都没写**时，JVM 才自动赠送无参默认构造器（实例变量初始化为 `0` / `0.0` / `false` / `null`）。只要手写了任意带参构造器，默认无参构造器即消失，再调 `new Foo()` 会编译报错。
   - 构造器可用 `this(...)` 在第一行调用同类另一个构造器以减少重复代码。
3. **`static` 变量与方法的内存模型与互访边界**
   - `static` 属于 **Class（类本身）**，随类加载存放在类区，全类共享**唯一一份**（“静态”指份数唯一，**不代表值不能改**，值不可改靠 `final`）。
   - `instance` 成员属于 **Object（对象实例）**，每次 `new` 在 Heap 堆上独立分配一份。

   | 访问方向 | 是否合法 | 原因与典型结果 |
   | :--- | :---: | :--- |
   | `static` 方法 → `static` 变量/方法 | 合法 | 同属类级别，无需对象即可通过 `ClassName.method()` 调用 |
   | `static` 方法 → `instance` 变量/方法 | **编译报错** | `non-static variable ... cannot be referenced from a static context` |
   | `instance` 方法 → `instance` 变量/方法 | 合法 | 隐式绑定当前调用对象 `this` |
   | `instance` 方法 → `static` 变量/方法 | 合法 | 任意实例都明确属于该类，可直接读写全类共享的 `static` 变量 |

4. **Pass-by-Value 与引用语义（JVM 栈帧与堆内存铁律）**
   - **唯一机制**：Java 调用方法永远是**按值拷贝**进被调方法的新栈帧（Stack Frame），方法结束栈帧即销毁。
   - **基本类型（`int`/`double`/`boolean`）**：拷贝的是数值本身，方法内修改形参对外部原变量**零影响**。
   - **引用类型（对象 / 数组）**：拷贝的是**堆内存地址**，形成别名（Aliasing），形参与实参指向堆上同一个对象：
     - **通过形参修改对象内部状态 / 数组元素**（如 `item.increment()`、`arr[0] = 99`）：直接改动堆上原对象，外部**可见**。
     - **在方法内给形参重新赋值**（如 `item = new Thing();` 或 `s = s + "peace";`）：只把当前栈帧里的形参副本改指向新地址，调用者的原变量**完全不受影响**。
   - **保护对象不被篡改**：将实例变量声明为 `private final`，并仿照 `String` 的不可变（immutable）模式，在修改方法中 `return new ClassName(...)` 返回新对象。
   - **形参类型自动拓宽**：`int` 实参可自动传给 `double` 形参，`double` 不能自动传给 `int`。
5. **变量作用域（Scope）、遮蔽（Shadowing）与 `this` 四大用法**
   - 方法内局部变量**绝对不能**加 `public` 或 `private` 修饰符（直接编译报错）。
   - 局部变量或形参与实例变量同名时会发生**遮蔽（Shadowing）**：裸写变量名指向局部变量/形参（经典坑：构造器写 `name = name;` 或方法写 `double balance = balance + amount;` 均无法更新实例变量）。
   - `for (int val = 0; val < limit; val++)` 中的 `val` 仅在循环块内遮蔽同名字段，离开循环后裸写 `val` 重新指向实例变量（`ScopeAndThis Q3` 核心考点）。
   - **`this` 关键字代表当前执行对象，四大合法场景**：
     1. 消除遮蔽：`this.name = name;`
     2. 构造器互调：`this(0, 1);`（须置于构造器首行）
     3. 传自身作实参：`checker.validate(this);` 或 `new Combo(this);`
     4. 调用同类实例方法或比较引用：`this.getTotal() > other.getTotal()`、`if (this == other)`

---

### 4. Unit 4 数据集合与经典算法模式

#### A. 1D Array（核心必考）

1. **创建、默认初值与长度**
   - 定长不可变：`int[] a = new int[5];`（默认全 `0`），`double[]` 默认 `0.0`，`boolean[]` 默认 `false`，引用数组（如 `String[]`）默认全 `null`。
   - 字面量初始化仅限声明同时使用：`int[] a = {1, 2, 3};`（不能先 `int[] a;` 再单独写 `a = {1, 2, 3};`）。
   - 合法下标 `0` 到 `arr.length - 1`，越界在**运行时**抛出 `ArrayIndexOutOfBoundsException`。
2. **数组别名 vs 独立深拷贝**
   - `int[] b = a;` 只拷贝引用地址，修改 `b[i]` 会同步改变 `a[i]`。
   - 独立拷贝必须先 `new` 再循环逐元素赋值：
     ```java
     int[] b = new int[a.length];
     for (int i = 0; i < a.length; i++) {
         b[i] = a[i];
     }
     ```
3. **Enhanced `for-each` 循环的三大限制**
   - 语法：`for (int val : arr)`（`val` 是当前元素的**副本**）。
   - **能用**：只读遍历全部元素（求和、计数、找最值、判断存在/全满足）。
   - **不能用**：① 需要修改数组元素（`val = 0;` 只改副本不改原数组，但若元素是可变对象，调用 `obj.setX(...)` 会改堆对象状态）② 需要访问下标 `i` 或相邻元素 `arr[i + 1]` ③ 需要逆序、跳跃或部分遍历。
4. **8 大 1D Array 必背标准算法模式**（紧扣 `unit4_lab2_frq_worksheet` 全部考点）

   ```java
   // 1. 精确平均值（避开整除截断）
   int sum = 0;
   for (int v : arr) { sum += v; }
   double avg = (double) sum / arr.length;

   // 2. 最大值（严禁初值写 0，防全负数数组出错！）
   int max = arr[0];
   for (int i = 1; i < arr.length; i++) {
       if (arr[i] > max) { max = arr[i]; }
   }

   // 3. 最小值首次出现的下标（用严格 < 保留首次出现，用 <= 保留最后一次）
   int minIdx = 0;
   for (int i = 1; i < arr.length; i++) {
       if (arr[i] < arr[minIdx]) { minIdx = i; }
   }

   // 4. 存在性 (Any) vs 全称性 (All) 短路判定
   // Any: 命中立刻 return true，循环结束 return false
   // All: 发现反例立刻 return false，循环结束 return true

   // 5. 原地反转（只走到 length / 2，走全程会翻回去！）
   for (int i = 0; i < arr.length / 2; i++) {
       int temp = arr[i];
       arr[i] = arr[arr.length - 1 - i];
       arr[arr.length - 1 - i] = temp;
   }

   // 6. 循环左移 1 位 vs 循环右移 1 位（先防 arr.length <= 1）
   // 左移：先存 first = arr[0]，正向覆盖 i = 0..len-2: arr[i] = arr[i + 1]，末位补 first
   // 右移：先存 last = arr[len - 1]，逆向覆盖 i = len-1..1: arr[i] = arr[i - 1]，首位补 last

   // 7. 相邻对检查（严格停在 i < arr.length - 1）与查重（内层 j = i + 1 避开自比）
   for (int i = 0; i < arr.length - 1; i++) {
       if (arr[i] > arr[i + 1]) { return false; }
   }
   for (int i = 0; i < arr.length - 1; i++) {
       for (int j = i + 1; j < arr.length; j++) {
           if (arr[i] == arr[j]) { return true; }
       }
   }

   // 8. 定长数组去前导 0 重建（Sound.trimSilenceFromBeginning）
   int i = 0;
   while (i < samples.length && samples[i] == 0) { // 短路顺序不可反，防全 0 越界
       i++;
   }
   int[] trimmed = new int[samples.length - i];
   for (int k = 0; k < trimmed.length; k++) {
       trimmed[k] = samples[i + k];
   }
   samples = trimmed;
   ```

#### B. 2D Array（12/24 新课，`[待确认期末权重]`）

1. **内存本质：数组的数组（Array of Arrays）**
   - `int[][] m = new int[3][4];` 在堆上创建一个长度为 3 的行引用数组，每个槽位 `m[r]` 再指向一个长度为 4 的一维 `int[]`。
   - **行数**：`m.length`（即外层数组长度）。**第 `r` 行列数**：`m[r].length`（矩形数组常用 `m[0].length`）。Java 允许各行长度不等的 ragged array，无法直接取「某一列」作为独立 1D 数组。
2. **Row-Major（行主序）vs Column-Major（列主序）遍历**
   - **行主序**（默认推荐）：外层 `r` 从 `0` 到 `m.length - 1`，内层 `c` 从 `0` 到 `m[r].length - 1`，访问 `m[r][c]`。
   - **列主序**（按列求和/找列最值）：外层 `c` 从 `0` 到 `m[0].length - 1`，内层 `r` 从 `0` 到 `m.length - 1`，仍访问 **`m[r][c]`**（切勿把下标反写成 `m[c][r]`！）。
3. **嵌套 `for-each` 与方阵原地转置**
   - 嵌套 `for-each` 外层变量类型必须是一维数组 `int[]`：
     ```java
     for (int[] row : m) {
         for (int x : row) {
             sum += x;
         }
     }
     ```
   - 方阵原地转置（`Unit4_3_2DArray` p20）：内层只遍历下三角 `c < r`（若遍历全矩阵会把每个元素交换两次导致恢复原状），总交换次数为 `n(n - 1)/2`：
     ```java
     for (int r = 1; r < m.length; r++) {
         for (int c = 0; c < r; c++) {
             double temp = m[r][c];
             m[r][c] = m[c][r];
             m[c][r] = temp;
         }
     }
     ```

#### C. `ArrayList<E>`（12/24 新课，`[待确认期末权重]`）

1. **动态容器、`size` vs `capacity` 与泛型装箱**
   - 需导入 `java.util.ArrayList`，大小可动态增缩。`size()` 是当前实际存储元素数，`capacity` 是底层数组容量（默认初始 10，满时自动扩容拷贝）。
   - 泛型 `<E>` **只能放引用类型（对象）**，不能写 `ArrayList<int>`，须用包装类 `ArrayList<Integer>` / `ArrayList<Double>` / `ArrayList<Boolean>`。Java 自动完成 **Autoboxing**（`int → Integer`）与 **Auto-unboxing**（`Integer → int`）。
2. **核心方法、返回值与越界红线（`IndexOutOfBoundsException`）**
   - `boolean add(E obj)`：尾插，返回 `true`。
   - `void add(int i, E obj)`：在 `i` 处插入并右移后续元素，合法范围 **`0 <= i <= size()`**（允许等于 `size()` 做尾插）。
   - `E get(int i)` / `E set(int i, E obj)` / `E remove(int i)`：合法范围严格为 **`0 <= i < size()`**（越界即抛 `IndexOutOfBoundsException`）。注意 `set` 和 `remove` 都会**返回原位置上的旧元素**！
   - 课件补充查询方法：`isEmpty()`、`contains(E obj)`、`indexOf(E obj)`（底层均调用 `.equals()` 比较内容），但不在 Quick Reference 表中。
3. **高频必考大坑：边遍历边 `remove()` 导致索引左移漏删**
   - 调用 `list.remove(i)` 后，`i + 1` 及之后所有元素自动左移一位，列表 `size()` 减 1。若正序 `for` 循环紧接着执行 `i++`，**紧邻的下一个元素会被直接跳过**！
   - **两种标准修法**：
     ```java
     // 修法 1（最推荐）：倒序遍历，右侧删元素不影响左侧下标
     for (int i = list.size() - 1; i >= 0; i--) {
         if (list.get(i).equals("A")) {
             list.remove(i);
         }
     }
     // 修法 2：正序遍历，删除后把 i 减 1 抵消下轮 i++（或用 while 只在不删时 i++）
     for (int i = 0; i < list.size(); i++) {
         if (list.get(i).equals("A")) {
             list.remove(i);
             i--;
         }
     }
     ```
   - **绝对禁止**：在 `for-each` 循环中增删 `ArrayList` 元素（运行时抛出 `ConcurrentModificationException`）。

---

## 四、高频报错红线与 Eason 真实错题复盘

### 1. 三类报错速查红线

| 报错阶段 | 典型报错 / 异常名 | 高频触发原因 |
| :--- | :--- | :--- |
| **编译期** | `non-static variable ... cannot be referenced from a static context` | 在 `static` 方法内直接读写 instance 变量或调用非静态方法 |
| **编译期** | `incompatible types: possible lossy conversion from double to int` | 将 `double` 直接赋给 `int` 或传给 `int` 形参，缺少显式 `(int)` |
| **编译期** | `void cannot be converted to ...` | 将 `void` 方法返回值赋给变量或放进 `System.out.println(...)` |
| **编译期** | `illegal start of expression` / `cannot find symbol` | 方法内局部变量误加 `private`/`public`，`if` 漏括号，花括号 `{}` 不匹配，或引用超出作用域的局部变量 |
| **运行期** | `NullPointerException` | 对值为 `null` 的对象/字符串/数组变量调用方法或访问 `.length` / `[i]` |
| **运行期** | `ArrayIndexOutOfBoundsException` | 1D/2D 数组下标 `< 0` 或 `>= length`（常见：`<= arr.length`、相邻对忘写 `length - 1`） |
| **运行期** | `StringIndexOutOfBoundsException` | `substring(a, b)` 满足 `a < 0`、`b > s.length()` 或 `a > b` |
| **运行期** | `IndexOutOfBoundsException` | `ArrayList` 的 `get`/`set`/`remove` 下标 `>= size()`，或 `add(i, obj)` 的 `i > size()` |
| **运行期** | `ArithmeticException` | 整数除以 0 或对 0 取余（注意：`double` 除以 `0.0` 得 `Infinity`/`NaN`，不抛该异常） |
| **运行期** | `ConcurrentModificationException` | 在增强型 `for-each` 循环体中调用 `list.add(...)` 或 `list.remove(...)` |

### 2. Eason 本学期真实错题与扣分复盘（逐条清零）

| 来源与成绩 | 当时的错误写法 / 误选 | 根因诊断与考场修正铁律 |
| :--- | :--- | :--- |
| **`PassReturnValues` Q1** (13/16) | 看到 `private static String maxWord` 误选「初始化后值不能修改」 | **混淆 `static` 与 `final`**：`static` 只表示全类唯一一份，值随时可改，`final` 才禁止重新赋值 |
| **`PassReturnValues` Q6** (13/16) | `BoolTest.isGreater(BoolTest other)` 漏选 `other.one`，只选 `other.getOne()` | **误把 `private` 当对象级权限**：同类源码内任何方法可直接访问同类另一对象的 `private` 字段 |
| **`PassReturnValues` Q14** (13/16) | 认为 `doSomething(aThing, amt)` 会同时把外部 `amt` 加 1 | **忽略基本类型 Pass-by-Value**：`item.increment()` 改堆对象生效，`value++` 只改栈帧副本，返回即销毁 |
| **`Constructor_Methods` Q6** | 试图把 `void raisePrice` 改返回 `double` 而不是写 `price += amount;` | Mutator 必须真正更新实例变量，仅仅 `return price + amount;` 不会保存新价格 |
| **`Constructor_Methods` Q11** | 以为 `changer(String x, int y)` 会改变调用者的 `s` 和 `n` | `String` 不可变，形参 `x = x + "peace"` 只改本地引用副本，原 `s` 仍是 `"world"` |
| **`Constructor_Methods` Q14 / Q17** | 漏看重载构造器偏移 `low` 到 `low + size - 1`，FRQ 构造器漏写 `public` | 读题圈出前置条件与边界公式，类头/构造器/公开方法头强制核对 `public` |
| **`Code Lab: Array Creation`** (9/10) | `ran[i] = (int)(Math.random() * 10);`（生成 `0–9` 而非 `1–9`） | 先算个数 `max - min + 1 = 9`，再加起点 `+ 1`：`(int)(Math.random() * 9) + 1` |
| **`FRQ: GameSpinner`** (8/9) | 写了 `if rand == 0` 漏括号、`(int)Math.random() * sector + 1` 缺括号、把状态更新塞进 `currentRun()` | `if (...)` 必须带括号，`Math.random()` 乘积必须整体括起来，accessor（getter）**绝不能带修改状态的副作用** |
| **`FRQ: Sound`** (12/22 提交图) | `limitAmplitude` 末尾在 `return valueChanged;` 前多打了一个 `}` | 手写方法每写完一对 `{ }` 立刻缩进对齐，交卷前从下往上数花括号配对 |
| **期中前老坑防复发** | `str += str + 0 + 8`、`double num = 9 / 4;`、`void` 塞进 `println`、交换缺 `temp`、`if` 顺序截断 | 代码追踪题**一律在草稿纸画变量状态表**，绝不靠心算跳步 |

---

## 五、FRQ 纸笔手写代码 10 秒自检清单

脱离 IntelliJ/OneCompiler 在答题纸手写代码时，写完每一小问按顺序扫完这 10 项：

1. **签名零差错**：类头 `public class Name`，构造器 `public Name(...)` **无返回类型**，方法头返回类型、方法名、形参类型与题目给定签名逐字一致。
2. **封装与修饰符**：所有实例变量声明 `private`，**方法内局部变量绝不加 `private`/`public`**。
3. **构造器完整初始化**：确认每个实例变量都已赋合理初值，同名形参一律用 `this.field = field;` 消除遮蔽。
4. **长度写法不串台**：Array 用 `.length`（无括号），`String` 用 `.length()`，`ArrayList` 用 `.size()`，2D 列数用 `m[0].length` 或 `m[r].length`。
5. **循环边界与步进**：单元素 `< len`，相邻对 `< len - 1`，滑窗 `<= s.length() - target.length()`，`ArrayList` 边删边遍历必用倒序或 `i--`。
6. **最值初值与除法精度**：找最大/最小值一律用 `arr[0]`（或 `Integer.MIN_VALUE`/`MAX_VALUE`）初始化而不用 `0`，求平均值前先 `(double) sum`。
7. **短路守卫防崩溃**：`null` 判断和下标范围判断永远写在 `&&` 左侧（如 `i < samples.length && samples[i] == 0`）。
8. **边界输入试跑**：手测 3 组极端输入：空数组/长度 1、全负数、全 0 或目标全不匹配，确认不越界且返回正确。
9. **Accessor 零副作用**：确认 getter / 只读查询方法不悄悄修改实例变量或传入的数组/列表。
10. **语法收尾三查**：逐行扫分号 `;`、检查 `if`/`while`/`for` 条件圆括号 `( )`、从头到尾配对花括号 `{ }` 且确保非 `void` 方法每条路径都有 `return`。
