#!/usr/bin/env node
// 本地可视化资料导入与管理工作台（仅监听 127.0.0.1，零 npm 依赖）
// 用法：node tools/studio.mjs  （默认 http://127.0.0.1:4321/studio）
import http from 'node:http';
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, relative, resolve, sep } from 'node:path';
import {
  COLOR_PALETTE,
  MATERIALS_DIR,
  STUDY_ROOT,
  SUBJECT_PRESETS,
  formatBytes,
  parseDateAndTitleFromFilename,
  parseHtmlMetadata,
  readCatalog,
  readConfig,
  sanitizeFilename,
  syncDiskMaterials,
  writeCatalog,
  writeConfig,
} from './lib.mjs';

const PORT = Number(process.env.PORT || 4321);
const HOST = '127.0.0.1';
const MAX_BODY_BYTES = 64 * 1024 * 1024; // 64 MB for batch PDF/HTML uploads

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
};

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

function readJsonBody(req) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        rejectBody(new Error('请求体积过大（单次最多 64MB）'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolveBody(raw ? JSON.parse(raw) : {});
      } catch {
        rejectBody(new Error('JSON 格式解析失败'));
      }
    });
    req.on('error', rejectBody);
  });
}

function safeId(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '')
    .slice(0, 32);
}

function cleanTags(input) {
  if (Array.isArray(input)) {
    return input.map((t) => String(t).trim()).filter(Boolean).slice(0, 12);
  }
  return String(input || '')
    .split(/[,，、\s]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 12);
}

function uniqueFilePath(dir, filename) {
  const safe = sanitizeFilename(filename);
  const ext = extname(safe);
  const stem = safe.slice(0, safe.length - ext.length);
  let candidate = safe;
  let counter = 2;
  while (existsSync(join(dir, candidate))) {
    candidate = `${stem}-${counter}${ext}`;
    counter += 1;
  }
  return candidate;
}

function serveStatic(req, res, pathname) {
  let cleanPath = pathname;
  try {
    cleanPath = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }
  if (cleanPath === '/' || cleanPath === '') cleanPath = '/index.html';
  const rel = normalize(cleanPath).replace(/^(\.\.(\/|\\|$))+/, '').replace(/^\/+/, '');
  const full = resolve(STUDY_ROOT, rel);
  if (!full.startsWith(resolve(STUDY_ROOT))) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!existsSync(full) || statSync(full).isDirectory()) {
    const indexFallback = join(full, 'index.html');
    if (existsSync(indexFallback)) {
      res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' });
      res.end(readFileSync(indexFallback));
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
    return;
  }
  const ext = extname(full).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  res.end(readFileSync(full));
}

const STUDIO_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>本地导入工作台 · 考前大作战 Studio</title>
<style>
  @font-face { font-family: "Lexend"; font-weight: 800; src: url("/assets/fonts/lexend-latin-800-normal.woff2") format("woff2"); }
  :root {
    --ink: #12121a;
    --bg: #fffdf2;
    --card: #ffffff;
    --pink: #ff2e88;
    --yellow: #ffe600;
    --cyan: #00d4ff;
    --lime: #a8ff29;
    --violet: #7c3cff;
    --orange: #ff6b1a;
    --line: 2.5px;
    --shadow: 4px 4px 0 var(--ink);
    --font: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
    --num: "Lexend", "Arial Black", var(--font);
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font: 15px/1.55 var(--font);
    color: var(--ink);
    background-color: var(--bg);
    background-image: radial-gradient(rgba(18, 18, 26, .09) 1.2px, transparent 1.4px);
    background-size: 14px 14px;
  }
  button, input, select, textarea { font: inherit; color: inherit; }
  .wrap { max-width: 1100px; margin: 0 auto; padding: 20px 20px 80px; }
  .top {
    display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;
    padding: 16px 20px; background: var(--card); border: var(--line) solid var(--ink); box-shadow: var(--shadow);
  }
  .top h1 { margin: 0; font-size: 24px; font-weight: 900; display: flex; align-items: center; gap: 10px; }
  .badge { display: inline-block; padding: 2px 10px; font-size: 12px; font-weight: 900; background: var(--yellow); border: 2px solid var(--ink); }
  .top-acts { display: flex; gap: 10px; flex-wrap: wrap; }
  .btn {
    display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; font-weight: 800; cursor: pointer;
    background: var(--card); border: var(--line) solid var(--ink); box-shadow: 3px 3px 0 var(--ink);
    text-decoration: none; transition: transform .1s, box-shadow .1s;
  }
  .btn:hover { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 var(--ink); }
  .btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--ink); }
  .btn.primary { background: var(--pink); color: #fff; }
  .btn.lime { background: var(--lime); }
  .btn.yellow { background: var(--yellow); }
  .btn.danger { background: #ffe4e8; color: #b80f3a; }
  .btn.sm { padding: 4px 10px; font-size: 13px; box-shadow: 2px 2px 0 var(--ink); }

  .tabs { display: flex; gap: 10px; flex-wrap: wrap; margin: 22px 0 18px; }
  .tab {
    padding: 10px 18px; font-weight: 900; cursor: pointer; background: var(--card);
    border: var(--line) solid var(--ink); box-shadow: 3px 3px 0 var(--ink);
  }
  .tab[aria-selected="true"] { background: var(--yellow); transform: translate(-2px, -2px); box-shadow: 5px 5px 0 var(--ink); }
  .panel { display: none; background: var(--card); border: var(--line) solid var(--ink); box-shadow: 6px 6px 0 var(--ink); padding: 22px; }
  .panel.active { display: block; }

  .dropzone {
    border: 3px dashed var(--ink); background: #fff9db; padding: 36px 20px; text-align: center; cursor: pointer;
    transition: background .15s, transform .15s;
  }
  .dropzone.over { background: var(--lime); transform: scale(1.01); }
  .dropzone strong { font-size: 18px; display: block; margin-bottom: 6px; }
  .muted { opacity: .7; font-size: 13px; }

  .grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-top: 16px; }
  label.fld { display: flex; flex-direction: column; gap: 5px; font-weight: 700; font-size: 13px; }
  .fld input[type="text"], .fld input[type="url"], .fld input[type="date"], .fld input[type="datetime-local"], .fld select, .fld textarea {
    padding: 8px 10px; border: 2px solid var(--ink); background: #fff; font-weight: 500;
  }
  .checks { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
  .pill-chk {
    display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border: 2px solid var(--ink);
    background: #fff; cursor: pointer; font-weight: 800; font-size: 13px;
  }
  .pill-chk:has(input:checked) { background: var(--lime); }

  .queue { list-style: none; padding: 0; margin: 16px 0 0; display: grid; gap: 10px; }
  .q-item {
    display: grid; grid-template-columns: 1fr auto; gap: 10px; padding: 12px 14px;
    border: 2px solid var(--ink); background: #fafafa;
  }
  .q-item input { width: 100%; padding: 5px 8px; border: 2px solid var(--ink); font-weight: 700; }

  .mat-list { display: grid; gap: 12px; }
  .mat-row {
    border: 2px solid var(--ink); padding: 14px; background: #fff; box-shadow: 3px 3px 0 var(--ink);
    display: grid; gap: 10px;
  }
  .mat-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
  .mat-title { font-weight: 900; font-size: 16px; }
  .tag { display: inline-block; padding: 2px 8px; font-size: 12px; font-weight: 800; border: 2px solid var(--ink); margin-right: 6px; background: #f4f4f4; }
  .tag.ess { background: var(--yellow); }
  .tag.html { background: #d6f7ff; }
  .tag.pdf { background: #ffe4e8; }
  .tag.link { background: #e9ddff; }

  .swatches { display: flex; gap: 6px; flex-wrap: wrap; }
  .swatch {
    width: 26px; height: 26px; border: 2px solid var(--ink); cursor: pointer; padding: 0;
  }
  .swatch.on { outline: 3px solid var(--ink); outline-offset: 2px; transform: scale(1.1); }
  .sub-card { border: 2px solid var(--ink); padding: 14px; margin-bottom: 12px; background: #fffdf7; }
  .toast {
    position: fixed; right: 20px; bottom: 20px; z-index: 99; padding: 12px 18px; font-weight: 900;
    background: var(--lime); border: var(--line) solid var(--ink); box-shadow: var(--shadow); display: none;
  }
  .toast.show { display: block; }
  .presets { display: flex; gap: 6px; flex-wrap: wrap; margin: 10px 0 16px; }
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <div>
      <h1>考前大作战 · 本地导入台 <span class="badge">仅本机运行 · 零后端</span></h1>
      <div class="muted">批量导入 HTML / PDF、添加外链、增删科目与月考/期末日期 —— 自动生成纯静态数据</div>
    </div>
    <div class="top-acts">
      <button class="btn" id="rescanBtn" type="button">🔄 扫描文件夹</button>
      <a class="btn lime" href="/" target="_blank" rel="noopener">👀 打开前台预览 ↗</a>
    </div>
  </header>

  <nav class="tabs" role="tablist">
    <button class="tab" data-tab="upload" aria-selected="true" type="button">🚀 批量导入 HTML / PDF</button>
    <button class="tab" data-tab="link" aria-selected="false" type="button">🔗 添加外链卡片</button>
    <button class="tab" data-tab="manage" aria-selected="false" type="button">📚 管理资料 (<span id="matCount">0</span>)</button>
    <button class="tab" data-tab="config" aria-selected="false" type="button">📅 科目与考期设置</button>
  </nav>

  <!-- TAB 1: UPLOAD -->
  <section class="panel active" id="tab-upload">
    <div class="dropzone" id="dropzone">
      <strong>把 .html 或 .pdf 学习资料拖到这里，或点击选择（支持多选批量导入）</strong>
      <div class="muted">自动识别 class-sum 课堂笔记 JSON、普通 HTML 标题/小节/交互实验与自测题数</div>
      <input type="file" id="fileInput" accept=".html,.htm,.pdf" multiple hidden>
    </div>

    <div class="grid2">
      <label class="fld">所属科目
        <select id="upSubject"></select>
      </label>
      <label class="fld">整理者昵称（选填）
        <input type="text" id="upAuthor" placeholder="如 @小明，留空则不显示">
      </label>
      <label class="fld">标签（逗号分隔，选填）
        <input type="text" id="upTags" placeholder="如：净离子, 三行表, FRQ">
      </label>
    </div>

    <div class="grid2" style="margin-top:12px">
      <div class="fld"><span>适用考期（可多选，方便月考资料期末复用）</span>
        <div class="checks" id="upExams"></div>
      </div>
      <div class="fld"><span>重点标记</span>
        <div class="checks">
          <label class="pill-chk"><input type="checkbox" id="upEssential"> ⚡ 必背 / 精华</label>
          <label class="pill-chk"><input type="checkbox" id="upPinned"> 📌 置顶展示</label>
        </div>
      </div>
    </div>

    <ul class="queue" id="queueList"></ul>

    <div style="margin-top:18px; display:flex; gap:10px; align-items:center; flex-wrap:wrap">
      <button class="btn primary" id="uploadBtn" type="button" disabled>⚡ 一键导入并生成静态数据</button>
      <button class="btn" id="clearQueueBtn" type="button">清空待导入列表</button>
    </div>
  </section>

  <!-- TAB 2: LINK -->
  <section class="panel" id="tab-link">
    <div class="grid2">
      <label class="fld">资料标题 *
        <input type="text" id="lkTitle" placeholder="如：AP Chem Quizlet 沉淀颜色速记词卡">
      </label>
      <label class="fld">外部链接 URL *
        <input type="url" id="lkUrl" placeholder="https://...">
      </label>
      <label class="fld">所属科目
        <select id="lkSubject"></select>
      </label>
      <label class="fld">整理者 / 推荐人（选填）
        <input type="text" id="lkAuthor" placeholder="留空不显示">
      </label>
    </div>
    <label class="fld" style="margin-top:12px">一句话说明 / 推荐理由
      <textarea id="lkSummary" rows="2" placeholder="说明这份链接最适合考前哪块内容复习"></textarea>
    </label>
    <div class="grid2">
      <div class="fld"><span>适用考期</span><div class="checks" id="lkExams"></div></div>
      <label class="fld">标签（逗号分隔）
        <input type="text" id="lkTags" placeholder="Quizlet, 词卡, Notion">
      </label>
    </div>
    <div class="checks" style="margin-top:12px">
      <label class="pill-chk"><input type="checkbox" id="lkEssential"> ⚡ 必背 / 精华</label>
      <label class="pill-chk"><input type="checkbox" id="lkPinned"> 📌 置顶</label>
    </div>
    <div style="margin-top:16px">
      <button class="btn primary" id="addLinkBtn" type="button">🔗 添加外链卡片</button>
    </div>
  </section>

  <!-- TAB 3: MANAGE -->
  <section class="panel" id="tab-manage">
    <div class="mat-list" id="matList"></div>
  </section>

  <!-- TAB 4: CONFIG -->
  <section class="panel" id="tab-config">
    <h3 style="margin-top:0">站点标题与刊号</h3>
    <div class="grid2">
      <label class="fld">主标题<input type="text" id="cfgTitle"></label>
      <label class="fld">副标题<input type="text" id="cfgSub"></label>
      <label class="fld">刊号角标<input type="text" id="cfgIssue"></label>
      <label class="fld">热血标语<input type="text" id="cfgTagline"></label>
    </div>

    <h3 style="margin-top:24px">考期设置（如 月考篇 / 期末篇）</h3>
    <div id="examsEditor"></div>
    <button class="btn sm" id="addExamBtn" type="button">+ 新增考期</button>

    <h3 style="margin-top:24px">科目与各考期时间</h3>
    <div class="muted">快速添加常用科目模板：</div>
    <div class="presets" id="presetBar"></div>
    <div id="subjectsEditor"></div>
    <div style="display:flex; gap:10px; margin-top:12px; flex-wrap:wrap">
      <button class="btn sm" id="addSubjectBtn" type="button">+ 自定义新科目</button>
      <button class="btn primary" id="saveConfigBtn" type="button">💾 保存全部设置并同步前台</button>
    </div>
  </section>
</div>

<div class="toast" id="toast"></div>

<script>
(() => {
  const $ = (id) => document.getElementById(id);
  let state = { config: {}, catalog: [], palette: [], presets: [] };
  let queue = [];

  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._tm);
    t._tm = setTimeout(() => t.classList.remove('show'), 2600);
  }

  async function api(url, opts = {}) {
    const r = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...opts,
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || '操作失败');
    return data;
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  document.querySelectorAll('.tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', b === btn));
      document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + btn.dataset.tab));
    });
  });

  function renderSelects() {
    const subs = state.config.subjects || [];
    const opts = subs.map((s) => '<option value="' + esc(s.id) + '">' + esc(s.name) + ' (' + esc(s.id) + ')</option>').join('');
    $('upSubject').innerHTML = opts;
    $('lkSubject').innerHTML = opts;

    const exams = state.config.exams || [];
    const mkExams = (prefix) => exams.map((e) =>
      '<label class="pill-chk"><input type="checkbox" data-' + prefix + '-exam="' + esc(e.id) + '" checked> ' + esc(e.short || e.name) + '</label>'
    ).join('');
    $('upExams').innerHTML = mkExams('up');
    $('lkExams').innerHTML = mkExams('lk');
  }

  // ---------- Queue / Drag & Drop ----------
  function quickExtractTitle(file, text) {
    if (!/\\.html?$/i.test(file.name)) {
      return file.name.replace(/^\\d{4}-\\d{2}-\\d{2}[-_\\s]*/, '').replace(/\\.pdf$/i, '');
    }
    const ld = text.match(/<script[^>]*id=["']lesson-data["'][^>]*>([\\s\\S]*?)<\\/script>/i);
    if (ld) {
      try {
        const j = JSON.parse(ld[1].trim());
        if (j.title) return j.title;
      } catch {}
    }
    const tm = text.match(/<title[^>]*>([\\s\\S]*?)<\\/title>/i);
    return tm ? tm[1].replace(/<[^>]+>/g, '').trim() : file.name.replace(/\\.html?$/i, '');
  }

  function arrayBufferToBase64(buf) {
    const bytes = new Uint8Array(buf);
    let bin = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
      bin += String.fromCharCode(...bytes.subarray(i, i + step));
    }
    return btoa(bin);
  }

  async function addFiles(fileList) {
    for (const file of fileList) {
      if (!/\\.(html?|pdf)$/i.test(file.name)) continue;
      const buf = await file.arrayBuffer();
      const base64 = arrayBufferToBase64(buf);
      let title = file.name;
      if (/\\.html?$/i.test(file.name)) {
        const txt = new TextDecoder('utf-8').decode(buf);
        title = quickExtractTitle(file, txt);
      } else {
        title = quickExtractTitle(file, '');
      }
      queue.push({ filename: file.name, size: file.size, title, contentBase64: base64 });
    }
    renderQueue();
  }

  function renderQueue() {
    $('uploadBtn').disabled = queue.length === 0;
    $('queueList').innerHTML = queue.map((q, idx) =>
      '<li class="q-item"><div>' +
        '<div class="muted" style="margin-bottom:4px">' + esc(q.filename) + ' · ' + Math.round(q.size / 1024) + ' KB</div>' +
        '<input type="text" data-qtitle="' + idx + '" value="' + esc(q.title) + '" placeholder="资料标题">' +
      '</div><button class="btn sm danger" type="button" data-qdel="' + idx + '">移除</button></li>'
    ).join('');
    $('queueList').querySelectorAll('[data-qtitle]').forEach((inp) => {
      inp.addEventListener('input', () => { queue[+inp.dataset.qtitle].title = inp.value; });
    });
    $('queueList').querySelectorAll('[data-qdel]').forEach((btn) => {
      btn.addEventListener('click', () => { queue.splice(+btn.dataset.qdel, 1); renderQueue(); });
    });
  }

  const dz = $('dropzone');
  dz.addEventListener('click', () => $('fileInput').click());
  $('fileInput').addEventListener('change', (e) => { addFiles(e.target.files); e.target.value = ''; });
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('over'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('over'));
  dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('over'); addFiles(e.dataTransfer.files); });
  $('clearQueueBtn').addEventListener('click', () => { queue = []; renderQueue(); });

  $('uploadBtn').addEventListener('click', async () => {
    const exams = [...document.querySelectorAll('[data-up-exam]:checked')].map((x) => x.dataset.upExam);
    try {
      $('uploadBtn').disabled = true;
      const res = await api('/api/upload', {
        method: 'POST',
        body: JSON.stringify({
          subject: $('upSubject').value,
          exams,
          essential: $('upEssential').checked,
          pinned: $('upPinned').checked,
          author: $('upAuthor').value.trim(),
          tags: $('upTags').value,
          files: queue,
        }),
      });
      queue = [];
      renderQueue();
      await reload();
      toast('✅ 已成功导入 ' + res.added.length + ' 份资料！前台已同步');
    } catch (err) {
      toast('❌ ' + err.message);
      $('uploadBtn').disabled = false;
    }
  });

  // ---------- Add Link ----------
  $('addLinkBtn').addEventListener('click', async () => {
    const title = $('lkTitle').value.trim();
    const url = $('lkUrl').value.trim();
    if (!title || !url) return toast('请填写标题和链接 URL');
    const exams = [...document.querySelectorAll('[data-lk-exam]:checked')].map((x) => x.dataset.lkExam);
    try {
      await api('/api/link', {
        method: 'POST',
        body: JSON.stringify({
          title,
          url,
          subject: $('lkSubject').value,
          summary: $('lkSummary').value.trim(),
          author: $('lkAuthor').value.trim(),
          tags: $('lkTags').value,
          exams,
          essential: $('lkEssential').checked,
          pinned: $('lkPinned').checked,
        }),
      });
      $('lkTitle').value = '';
      $('lkUrl').value = '';
      $('lkSummary').value = '';
      $('lkTags').value = '';
      await reload();
      toast('🔗 外链资料已添加！');
    } catch (err) {
      toast('❌ ' + err.message);
    }
  });

  // ---------- Manage Materials ----------
  function renderManage() {
    $('matCount').textContent = state.catalog.length;
    const exams = state.config.exams || [];
    const subs = state.config.subjects || [];
    if (!state.catalog.length) {
      $('matList').innerHTML = '<div class="muted">还没有资料，切到第一个标签拖拽导入 HTML 或 PDF 吧！</div>';
      return;
    }
    $('matList').innerHTML = state.catalog.map((m) => {
      const subOpts = subs.map((s) => '<option value="' + esc(s.id) + '"' + (s.id === m.subject ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('');
      const examChks = exams.map((e) =>
        '<label class="pill-chk"><input type="checkbox" data-ex="' + esc(e.id) + '"' + ((m.exams || []).includes(e.id) ? ' checked' : '') + '> ' + esc(e.short || e.name) + '</label>'
      ).join('');
      return '<div class="mat-row" data-mid="' + esc(m.id) + '">' +
        '<div class="mat-head"><div>' +
          '<span class="tag ' + esc(m.type) + '">' + esc(m.type.toUpperCase()) + '</span>' +
          (m.essential ? '<span class="tag ess">⚡ 必背</span>' : '') +
          '<span class="mat-title">' + esc(m.title) + '</span>' +
          '<div class="muted">' + esc(m.date || '') + (m.size ? ' · ' + esc(m.size) : '') + (m.stats?.sections ? ' · ' + m.stats.sections + ' 章节 / ' + (m.stats.quizzes || 0) + ' 自测 / ' + (m.stats.labs || 0) + ' 交互实验' : '') + '</div>' +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
          '<a class="btn sm" href="' + (m.type === 'link' ? esc(m.url) : '/#read/' + encodeURIComponent(m.id)) + '" target="_blank" rel="noopener">预览</a>' +
          '<button class="btn sm lime" type="button" data-save>保存修改</button>' +
          '<button class="btn sm danger" type="button" data-del>删除</button>' +
        '</div></div>' +
        '<div class="grid2" style="margin-top:0">' +
          '<label class="fld">标题<input type="text" data-f="title" value="' + esc(m.title) + '"></label>' +
          '<label class="fld">科目<select data-f="subject">' + subOpts + '</select></label>' +
          '<label class="fld">整理者昵称<input type="text" data-f="author" value="' + esc(m.author || '') + '"></label>' +
          '<label class="fld">标签（逗号分隔）<input type="text" data-f="tags" value="' + esc((m.tags || []).join(', ')) + '"></label>' +
        '</div>' +
        '<label class="fld">简介<input type="text" data-f="summary" value="' + esc(m.summary || '') + '"></label>' +
        '<div class="checks">' + examChks +
          '<label class="pill-chk"><input type="checkbox" data-f="essential"' + (m.essential ? ' checked' : '') + '> ⚡ 必背精华</label>' +
          '<label class="pill-chk"><input type="checkbox" data-f="pinned"' + (m.pinned ? ' checked' : '') + '> 📌 置顶</label>' +
        '</div>' +
      '</div>';
    }).join('');

    $('matList').querySelectorAll('.mat-row').forEach((row) => {
      const id = row.dataset.mid;
      row.querySelector('[data-save]').addEventListener('click', async () => {
        const body = {
          id,
          title: row.querySelector('[data-f="title"]').value.trim(),
          subject: row.querySelector('[data-f="subject"]').value,
          author: row.querySelector('[data-f="author"]').value.trim(),
          tags: row.querySelector('[data-f="tags"]').value,
          summary: row.querySelector('[data-f="summary"]').value.trim(),
          essential: row.querySelector('[data-f="essential"]').checked,
          pinned: row.querySelector('[data-f="pinned"]').checked,
          exams: [...row.querySelectorAll('[data-ex]:checked')].map((c) => c.dataset.ex),
        };
        try {
          await api('/api/material', { method: 'PATCH', body: JSON.stringify(body) });
          await reload();
          toast('💾 已保存修改');
        } catch (err) { toast('❌ ' + err.message); }
      });
      row.querySelector('[data-del]').addEventListener('click', async () => {
        if (!confirm('确认删除这份资料？（也会同步删除 materials 里的本地文件）')) return;
        try {
          await api('/api/material', { method: 'DELETE', body: JSON.stringify({ id, deleteFile: true }) });
          await reload();
          toast('🗑️ 已删除资料');
        } catch (err) { toast('❌ ' + err.message); }
      });
    });
  }

  // ---------- Config Editor ----------
  function renderConfig() {
    const c = state.config;
    $('cfgTitle').value = c.site?.title || '';
    $('cfgSub').value = c.site?.subtitle || '';
    $('cfgIssue').value = c.site?.issue || '';
    $('cfgTagline').value = c.site?.tagline || '';

    const exams = c.exams || [];
    $('examsEditor').innerHTML = exams.map((e, i) =>
      '<div class="sub-card"><div class="grid2" style="margin-top:0">' +
        '<label class="fld">考期 ID（英文）<input type="text" data-ef="id" data-ei="' + i + '" value="' + esc(e.id) + '"></label>' +
        '<label class="fld">完整名称<input type="text" data-ef="name" data-ei="' + i + '" value="' + esc(e.name) + '"></label>' +
        '<label class="fld">切换短名<input type="text" data-ef="short" data-ei="' + i + '" value="' + esc(e.short || '') + '"></label>' +
        '<label class="fld">漫画刊号标签<input type="text" data-ef="tag" data-ei="' + i + '" value="' + esc(e.tag || '') + '"></label>' +
      '</div>' +
      '<label class="fld" style="margin-top:8px">导语<input type="text" data-ef="desc" data-ei="' + i + '" value="' + esc(e.desc || '') + '"></label>' +
      (exams.length > 1 ? '<button class="btn sm danger" style="margin-top:8px" type="button" data-edel="' + i + '">删除考期</button>' : '') +
      '</div>'
    ).join('');

    $('examsEditor').querySelectorAll('[data-ef]').forEach((inp) => {
      inp.addEventListener('input', () => { state.config.exams[+inp.dataset.ei][inp.dataset.ef] = inp.value; });
    });
    $('examsEditor').querySelectorAll('[data-edel]').forEach((btn) => {
      btn.addEventListener('click', () => { state.config.exams.splice(+btn.dataset.edel, 1); renderConfig(); });
    });

    const existingIds = new Set((c.subjects || []).map((s) => s.id));
    $('presetBar').innerHTML = state.presets
      .filter((p) => !existingIds.has(p.id))
      .map((p) => '<button class="btn sm" type="button" data-preset="' + esc(p.id) + '">+ ' + esc(p.name) + '</button>')
      .join('') || '<span class="muted">全部常用预设科目都已添加</span>';

    $('presetBar').querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = state.presets.find((x) => x.id === btn.dataset.preset);
        if (!p) return;
        const examDates = {};
        for (const e of state.config.exams) examDates[e.id] = '';
        state.config.subjects.push({ ...p, exams: examDates });
        renderConfig();
      });
    });

    const subs = c.subjects || [];
    $('subjectsEditor').innerHTML = subs.map((s, i) => {
      const dateInputs = exams.map((e) =>
        '<label class="fld">' + esc(e.short || e.name) + ' 时间<input type="datetime-local" data-sdate="' + esc(e.id) + '" data-si="' + i + '" value="' + esc((s.exams && s.exams[e.id]) || '') + '"></label>'
      ).join('');
      const swatches = state.palette.map((col) =>
        '<button type="button" class="swatch' + (s.color === col.id ? ' on' : '') + '" style="background:' + col.hex + '" title="' + esc(col.label) + '" data-scol="' + col.id + '" data-si="' + i + '"></button>'
      ).join('');
      return '<div class="sub-card"><div class="grid2" style="margin-top:0">' +
        '<label class="fld">ID（文件夹名）<input type="text" data-sf="id" data-si="' + i + '" value="' + esc(s.id) + '"></label>' +
        '<label class="fld">中文科目名<input type="text" data-sf="name" data-si="' + i + '" value="' + esc(s.name) + '"></label>' +
        '<label class="fld">英文名<input type="text" data-sf="en" data-si="' + i + '" value="' + esc(s.en || '') + '"></label>' +
        '<label class="fld">大字学科符号<input type="text" data-sf="glyph" data-si="' + i + '" value="' + esc(s.glyph || '') + '"></label>' +
      '</div><div class="grid2">' + dateInputs + '</div>' +
      '<div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">' +
        '<div class="swatches">' + swatches + '</div>' +
        (subs.length > 1 ? '<button class="btn sm danger" type="button" data-sdel="' + i + '">移除科目</button>' : '') +
      '</div></div>';
    }).join('');

    $('subjectsEditor').querySelectorAll('[data-sf]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const s = state.config.subjects[+inp.dataset.si];
        s[inp.dataset.sf] = inp.value;
        if (inp.dataset.sf === 'id') s.code = inp.value.toUpperCase().slice(0, 5);
      });
    });
    $('subjectsEditor').querySelectorAll('[data-sdate]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const s = state.config.subjects[+inp.dataset.si];
        s.exams = s.exams || {};
        s.exams[inp.dataset.sdate] = inp.value;
      });
    });
    $('subjectsEditor').querySelectorAll('[data-scol]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.config.subjects[+btn.dataset.si].color = btn.dataset.scol;
        renderConfig();
      });
    });
    $('subjectsEditor').querySelectorAll('[data-sdel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.config.subjects.splice(+btn.dataset.sdel, 1);
        renderConfig();
      });
    });
  }

  $('addExamBtn').addEventListener('click', () => {
    const n = (state.config.exams || []).length + 1;
    state.config.exams.push({ id: 'exam' + n, name: '新考期 ' + n, short: '考期' + n, tag: 'VOL.' + n, accent: 'cyan', desc: '' });
    renderConfig();
  });

  $('addSubjectBtn').addEventListener('click', () => {
    const n = (state.config.subjects || []).length + 1;
    const col = state.palette[n % state.palette.length]?.id || 'cobalt';
    state.config.subjects.push({ id: 'subj' + n, name: '新科目', en: 'Subject', code: 'SUB' + n, glyph: '★', color: col, exams: {} });
    renderConfig();
  });

  $('saveConfigBtn').addEventListener('click', async () => {
    state.config.site = {
      title: $('cfgTitle').value.trim() || '考前大作战！',
      subtitle: $('cfgSub').value.trim(),
      issue: $('cfgIssue').value.trim(),
      tagline: $('cfgTagline').value.trim(),
    };
    try {
      await api('/api/config', { method: 'PUT', body: JSON.stringify(state.config) });
      await reload();
      toast('💾 科目与考期配置已保存并同步前台！');
    } catch (err) { toast('❌ ' + err.message); }
  });

  $('rescanBtn').addEventListener('click', async () => {
    try {
      await api('/api/rescan', { method: 'POST', body: '{}' });
      await reload();
      toast('🔄 已重新扫描 materials 文件夹！');
    } catch (err) { toast('❌ ' + err.message); }
  });

  async function reload() {
    state = await api('/api/state');
    renderSelects();
    renderManage();
    renderConfig();
  }

  reload();
})();
</script>
</body>
</html>`;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  const { pathname } = url;

  try {
    if (pathname === '/studio' || pathname === '/studio/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(STUDIO_HTML);
      return;
    }

    if (pathname === '/api/state' && req.method === 'GET') {
      sendJson(res, 200, {
        config: readConfig(),
        catalog: readCatalog(),
        palette: COLOR_PALETTE,
        presets: SUBJECT_PRESETS,
      });
      return;
    }

    if (pathname === '/api/rescan' && req.method === 'POST') {
      const result = syncDiskMaterials();
      sendJson(res, 200, { ok: true, count: result.catalog.length });
      return;
    }

    if (pathname === '/api/config' && req.method === 'PUT') {
      const body = await readJsonBody(req);
      const next = {
        site: body.site || {},
        exams: (Array.isArray(body.exams) ? body.exams : []).map((e) => ({
          id: safeId(e.id) || 'exam',
          name: String(e.name || '').trim() || '考期',
          short: String(e.short || e.name || '').trim() || '考期',
          tag: String(e.tag || '').trim(),
          accent: String(e.accent || 'magenta'),
          desc: String(e.desc || '').trim(),
        })),
        subjects: (Array.isArray(body.subjects) ? body.subjects : []).map((s) => {
          const id = safeId(s.id) || 'subj';
          mkdirSync(join(MATERIALS_DIR, id), { recursive: true });
          return {
            id,
            name: String(s.name || '').trim() || id,
            en: String(s.en || '').trim(),
            code: String(s.code || id).toUpperCase().slice(0, 6),
            glyph: String(s.glyph || '★').slice(0, 6),
            color: String(s.color || 'magenta'),
            exams: s.exams && typeof s.exams === 'object' ? s.exams : {},
          };
        }),
      };
      writeConfig(next);
      sendJson(res, 200, { ok: true, config: next });
      return;
    }

    if (pathname === '/api/upload' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const subject = safeId(body.subject) || 'chem';
      const files = Array.isArray(body.files) ? body.files : [];
      if (!files.length) return sendJson(res, 400, { error: '没有收到文件' });

      const dir = join(MATERIALS_DIR, subject);
      mkdirSync(dir, { recursive: true });

      const config = readConfig();
      const examIds = Array.isArray(body.exams) && body.exams.length
        ? body.exams
        : (config.exams || []).map((e) => e.id);
      const tags = cleanTags(body.tags);
      const catalog = readCatalog();
      const added = [];

      for (const f of files) {
        const origName = String(f.filename || 'note.html');
        const ext = extname(origName).toLowerCase();
        if (!['.html', '.htm', '.pdf'].includes(ext)) continue;

        const buf = Buffer.from(String(f.contentBase64 || ''), 'base64');
        const savedName = uniqueFilePath(dir, origName);
        const fullPath = join(dir, savedName);
        writeFileSync(fullPath, buf);

        const id = `${subject}/${savedName}`;
        const relPath = relative(STUDY_ROOT, fullPath).split(sep).join('/');
        const today = new Date().toISOString().slice(0, 10);

        let entry;
        if (ext === '.pdf') {
          const parsed = parseDateAndTitleFromFilename(savedName);
          const title = String(f.title || '').trim() || parsed.title || savedName;
          entry = {
            id,
            type: 'pdf',
            subject,
            title,
            summary: String(f.summary || '').trim() || 'PDF 复习讲义，支持页内预览与原件下载。',
            date: f.date || parsed.date || today,
            file: relPath,
            size: formatBytes(buf.length),
            exams: examIds,
            essential: !!body.essential,
            pinned: !!body.pinned,
            author: String(body.author || '').trim(),
            tags,
            sections: [],
            heads: [],
            stats: { sections: 0, quizzes: 0, labs: 0, keyPoints: 0, interactive: false },
            searchText: [title, ...tags].join(' '),
          };
        } else {
          const html = buf.toString('utf8');
          const meta = parseHtmlMetadata(html, savedName, today);
          const title = String(f.title || '').trim() || meta.title || savedName;
          const summary = String(f.summary || '').trim() || meta.summary;
          entry = {
            id,
            type: 'html',
            subject,
            title,
            summary,
            date: f.date || meta.date || today,
            file: relPath,
            size: formatBytes(buf.length),
            template: meta.template,
            exams: examIds,
            essential: !!body.essential,
            pinned: !!body.pinned,
            author: String(body.author || '').trim(),
            tags,
            sections: meta.sections,
            heads: meta.heads,
            stats: meta.stats,
            searchText: [title, summary, ...tags, meta.searchText].join(' ').replace(/\s+/g, ' ').trim().slice(0, 2800),
          };
        }

        catalog.push(entry);
        added.push(entry);
      }

      writeCatalog(catalog);
      sendJson(res, 200, { ok: true, added });
      return;
    }

    if (pathname === '/api/link' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const title = String(body.title || '').trim();
      const rawUrl = String(body.url || '').trim();
      if (!title || !/^https?:\/\//i.test(rawUrl)) {
        return sendJson(res, 400, { error: '请填写标题和以 http:// 或 https:// 开头的链接' });
      }
      const subject = safeId(body.subject) || 'chem';
      const config = readConfig();
      const exams = Array.isArray(body.exams) && body.exams.length
        ? body.exams
        : (config.exams || []).map((e) => e.id);
      const tags = cleanTags(body.tags);
      const summary = String(body.summary || '').trim();
      const item = {
        id: `link/${subject}-${Date.now().toString(36)}`,
        type: 'link',
        subject,
        title,
        summary,
        date: new Date().toISOString().slice(0, 10),
        url: rawUrl,
        exams,
        essential: !!body.essential,
        pinned: !!body.pinned,
        author: String(body.author || '').trim(),
        tags,
        sections: [],
        heads: [],
        stats: { sections: 0, quizzes: 0, labs: 0, keyPoints: 0, interactive: false },
        searchText: [title, summary, rawUrl, ...tags].join(' '),
      };
      const catalog = readCatalog();
      catalog.push(item);
      writeCatalog(catalog);
      sendJson(res, 200, { ok: true, item });
      return;
    }

    if (pathname === '/api/material' && req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const catalog = readCatalog();
      const idx = catalog.findIndex((x) => x.id === body.id);
      if (idx < 0) return sendJson(res, 404, { error: '未找到该资料' });
      const cur = catalog[idx];
      const nextSubject = safeId(body.subject) || cur.subject;

      // Move local file if subject changed
      if (cur.file && nextSubject !== cur.subject) {
        const oldFull = resolve(STUDY_ROOT, cur.file);
        const newDir = join(MATERIALS_DIR, nextSubject);
        mkdirSync(newDir, { recursive: true });
        const fileName = cur.file.split('/').pop();
        const savedName = uniqueFilePath(newDir, fileName);
        const newFull = join(newDir, savedName);
        if (existsSync(oldFull)) renameSync(oldFull, newFull);
        cur.file = relative(STUDY_ROOT, newFull).split(sep).join('/');
        cur.id = `${nextSubject}/${savedName}`;
      }

      cur.subject = nextSubject;
      if (body.title !== undefined) cur.title = String(body.title).trim() || cur.title;
      if (body.summary !== undefined) cur.summary = String(body.summary).trim();
      if (body.author !== undefined) cur.author = String(body.author).trim();
      if (body.tags !== undefined) cur.tags = cleanTags(body.tags);
      if (Array.isArray(body.exams)) cur.exams = body.exams;
      if (body.essential !== undefined) cur.essential = !!body.essential;
      if (body.pinned !== undefined) cur.pinned = !!body.pinned;
      cur.searchText = [cur.title, cur.summary, ...(cur.tags || []), ...(cur.heads || []), cur.searchText || '']
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 2800);

      writeCatalog(catalog);
      sendJson(res, 200, { ok: true, item: cur });
      return;
    }

    if (pathname === '/api/material' && req.method === 'DELETE') {
      const body = await readJsonBody(req);
      const catalog = readCatalog();
      const idx = catalog.findIndex((x) => x.id === body.id);
      if (idx < 0) return sendJson(res, 404, { error: '未找到该资料' });
      const [removed] = catalog.splice(idx, 1);
      if (body.deleteFile && removed.file) {
        const full = resolve(STUDY_ROOT, removed.file);
        if (full.startsWith(resolve(MATERIALS_DIR)) && existsSync(full)) {
          unlinkSync(full);
        }
      }
      writeCatalog(catalog);
      sendJson(res, 200, { ok: true });
      return;
    }

    serveStatic(req, res, pathname);
  } catch (err) {
    sendJson(res, 500, { error: err?.message || '服务器错误' });
  }
});

// Ensure data JS files are fresh on startup
syncDiskMaterials();

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('  ⚡ 考前大作战 · 本地导入工作台已启动（仅本机可访问）');
  console.log(`  👉 导入与管理台：http://${HOST}:${PORT}/studio`);
  console.log(`  👀 前台网站预览：http://${HOST}:${PORT}/`);
  console.log('');
});
