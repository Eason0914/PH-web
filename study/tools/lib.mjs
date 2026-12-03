import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const STUDY_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = join(STUDY_ROOT, 'data');
export const MATERIALS_DIR = join(STUDY_ROOT, 'materials');
export const CONFIG_JSON = join(DATA_DIR, 'config.json');
export const CONFIG_JS = join(DATA_DIR, 'config.js');
export const CATALOG_JSON = join(DATA_DIR, 'catalog.json');
export const CATALOG_JS = join(DATA_DIR, 'catalog.js');

export const COLOR_PALETTE = [
  { id: 'magenta', label: '荧光桃红', hex: '#ff2e88' },
  { id: 'cobalt', label: '电光钴蓝', hex: '#2864ff' },
  { id: 'tangerine', label: '热血柑橘', hex: '#ff6b1a' },
  { id: 'violet', label: '超能电紫', hex: '#7c3cff' },
  { id: 'emerald', label: '翡翠青绿', hex: '#00b87c' },
  { id: 'cyan', label: '赛博青蓝', hex: '#00b8e6' },
  { id: 'coral', label: '珊瑚烈红', hex: '#ff4252' },
  { id: 'gold', label: '爆裂琥珀', hex: '#f5a600' },
  { id: 'indigo', label: '深空靛蓝', hex: '#4b47ff' },
  { id: 'rose', label: '莓果粉紫', hex: '#e829b6' },
  { id: 'teal', label: '薄荷湖绿', hex: '#00a896' },
  { id: 'lime', label: '酸橙电绿', hex: '#7acc00' },
];

export const SUBJECT_PRESETS = [
  { id: 'chem', name: 'AP 化学', en: 'AP Chemistry', code: 'CHEM', glyph: 'H⁺', color: 'magenta' },
  { id: 'calc', name: '微积分 BC', en: 'AP Calculus BC', code: 'CALC', glyph: '∫', color: 'cobalt' },
  { id: 'phys', name: '物理 C 力学', en: 'AP Physics C', code: 'PHYS', glyph: 'F=ma', color: 'tangerine' },
  { id: 'bio', name: 'AP 生物', en: 'AP Biology', code: 'BIO', glyph: 'DNA', color: 'emerald' },
  { id: 'econ', name: 'AP 经济', en: 'AP Economics', code: 'ECON', glyph: 'S/D', color: 'gold' },
  { id: 'cs', name: '计算机 CSA', en: 'AP Computer Science', code: 'CSA', glyph: '{ }', color: 'cyan' },
  { id: 'stat', name: 'AP 统计', en: 'AP Statistics', code: 'STAT', glyph: 'σ²', color: 'violet' },
  { id: 'eng', name: '英语文学', en: 'English Literature', code: 'ENG', glyph: 'Aa', color: 'coral' },
  { id: 'hist', name: '世界历史', en: 'World History', code: 'HIST', glyph: 'Ω', color: 'indigo' },
  { id: 'psych', name: 'AP 心理', en: 'AP Psychology', code: 'PSYC', glyph: 'Ψ', color: 'rose' },
];

export function decodeHtml(input) {
  return String(input || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripMarkdown(input) {
  return String(input || '')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]+\$/g, (m) => m.slice(1, -1))
    .replace(/\[老师\]|\[Teacher\]/g, '')
    .replace(/[*_`#>|~]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizeFilename(name) {
  const ext = extname(name).toLowerCase();
  const base = name.slice(0, name.length - ext.length)
    .normalize('NFKC')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return (base || 'material') + (ext || '.html');
}

export function parseDateAndTitleFromFilename(filename) {
  const m = filename.match(/^(\d{4}-\d{2}-\d{2})[-_\s]*(.*)\.(html?|pdf)$/i);
  if (m) {
    return {
      date: m[1],
      title: m[2].replace(/[-_]+/g, ' ').trim(),
    };
  }
  return {
    date: '',
    title: filename.replace(/\.(html?|pdf)$/i, '').replace(/[-_]+/g, ' ').trim(),
  };
}

export function parseHtmlMetadata(html, filename = '', fallbackDate = '') {
  const fromFile = parseDateAndTitleFromFilename(filename);
  const meta = {
    title: '',
    summary: '',
    date: fromFile.date || fallbackDate || new Date().toISOString().slice(0, 10),
    sections: [],
    heads: [],
    stats: {
      sections: 0,
      quizzes: 0,
      labs: 0,
      keyPoints: 0,
      interactive: false,
    },
    searchText: '',
    template: 'html',
  };

  // 1) Try structured <script id="lesson-data" type="application/json"> (class-sum template)
  const lessonMatch = html.match(/<script[^>]*id=["']lesson-data["'][^>]*>([\s\S]*?)<\/script>/i);
  if (lessonMatch) {
    try {
      const data = JSON.parse(lessonMatch[1].trim());
      meta.template = 'class-sum';
      if (data.title) meta.title = stripMarkdown(data.title);
      if (data.date && /^\d{4}-\d{2}-\d{2}/.test(String(data.date))) {
        meta.date = String(data.date).slice(0, 10);
      }
      if (data.summary) meta.summary = stripMarkdown(data.summary);

      const sections = Array.isArray(data.sections) ? data.sections : [];
      let quizCount = 0;
      let labCount = 0;
      const searchParts = [meta.title, meta.summary];

      for (let i = 0; i < sections.length; i++) {
        const sec = sections[i] || {};
        const secId = sec.id || `s${i + 1}`;
        const secTitle = stripMarkdown(sec.title || '');
        if (secTitle) {
          meta.sections.push({ id: secId, title: secTitle });
          meta.heads.push(secTitle);
          searchParts.push(secTitle);
        }
        if (Array.isArray(sec.quiz)) quizCount += sec.quiz.length;
        if (sec.viz_html && String(sec.viz_html).trim()) labCount += 1;
        if (sec.body_md) {
          searchParts.push(stripMarkdown(sec.body_md).slice(0, 320));
        }
      }

      const keyPoints = Array.isArray(data.key_points) ? data.key_points : [];
      const pitfalls = Array.isArray(data.pitfalls) ? data.pitfalls : [];
      for (const kp of keyPoints) searchParts.push(stripMarkdown(kp));
      for (const pf of pitfalls.slice(0, 6)) searchParts.push(stripMarkdown(pf));

      if (pitfalls.length) {
        meta.sections.push({ id: 'pitfalls', title: '易错点与存疑' });
      }
      if (Array.isArray(data.homework) && data.homework.length) {
        meta.sections.push({ id: 'homework', title: '作业与考前清单' });
      }

      meta.stats = {
        sections: sections.length,
        quizzes: quizCount,
        labs: labCount,
        keyPoints: keyPoints.length,
        interactive: quizCount > 0 || labCount > 0,
      };
      meta.searchText = searchParts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 2600);
      return meta;
    } catch {
      // Fall through to generic HTML extraction if JSON fails
    }
  }

  // 2) Generic standalone HTML extraction
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([\s\S]*?)["'][^>]*>/i)
    || html.match(/<meta[^>]*content=["']([\s\S]*?)["'][^>]*name=["']description["'][^>]*>/i);

  meta.title = decodeHtml(titleMatch?.[1] || '') || fromFile.title || filename;
  meta.summary = decodeHtml(descMatch?.[1] || '');

  const headingRegex = /<h([1-3])([^>]*)>([\s\S]*?)<\/h\1>/gi;
  let hm;
  while ((hm = headingRegex.exec(html)) !== null) {
    const text = decodeHtml(hm[3]);
    if (!text || text === meta.title) continue;
    const idMatch = hm[2].match(/\bid=["']([^"']+)["']/i);
    meta.heads.push(text);
    meta.sections.push({ id: idMatch ? idMatch[1] : '', title: text });
    if (meta.heads.length >= 40) break;
  }

  const bodyOnly = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const plainText = decodeHtml(bodyOnly);
  if (!meta.summary && plainText) {
    meta.summary = plainText.slice(0, 140) + (plainText.length > 140 ? '…' : '');
  }

  const hasScript = /<script[\s>]/i.test(html);
  const hasInputs = /<(input|select|canvas|svg)[\s>]/i.test(html);
  meta.stats = {
    sections: meta.heads.length,
    quizzes: 0,
    labs: 0,
    keyPoints: 0,
    interactive: hasScript || hasInputs,
  };
  meta.searchText = [meta.title, meta.summary, ...meta.heads, plainText.slice(0, 1200)]
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 2400);

  return meta;
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function readConfig() {
  if (!existsSync(CONFIG_JSON)) {
    return {
      site: {
        title: '考前大作战！',
        subtitle: 'PH 考神特刊',
        issue: 'ISSUE #01',
        tagline: '每一章难点，画成热血漫画一页通关！',
      },
      exams: [
        { id: 'monthly', name: '月考篇', short: '月考篇', tag: 'VOL.1 月考冲刺', accent: 'magenta', desc: '' },
        { id: 'final', name: '期末篇', short: '期末篇', tag: 'VOL.2 期末总攻', accent: 'violet', desc: '' },
      ],
      subjects: [],
    };
  }
  return JSON.parse(readFileSync(CONFIG_JSON, 'utf8'));
}

export function writeConfig(config) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(CONFIG_JSON, JSON.stringify(config, null, 2) + '\n', 'utf8');
  writeFileSync(
    CONFIG_JS,
    '// 由 tools/scan.mjs 或 tools/studio.mjs 自动同步，请勿手动改格式\nwindow.STUDY_CONFIG = ' +
      JSON.stringify(config, null, 2) +
      ';\n',
    'utf8'
  );
}

export function readCatalog() {
  if (!existsSync(CATALOG_JSON)) return [];
  try {
    const parsed = JSON.parse(readFileSync(CATALOG_JSON, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeCatalog(items) {
  mkdirSync(DATA_DIR, { recursive: true });
  const sorted = [...items].sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    if (!!a.essential !== !!b.essential) return a.essential ? -1 : 1;
    return String(b.date || '').localeCompare(String(a.date || ''));
  });
  writeFileSync(CATALOG_JSON, JSON.stringify(sorted, null, 2) + '\n', 'utf8');
  writeFileSync(
    CATALOG_JS,
    '// 由 tools/scan.mjs 或 tools/studio.mjs 自动生成\nwindow.STUDY_CATALOG = ' +
      JSON.stringify(sorted, null, 2) +
      ';\n',
    'utf8'
  );
  return sorted;
}

export function syncDiskMaterials({ defaultExams } = {}) {
  const config = readConfig();
  const examIds = defaultExams || (config.exams || []).map((e) => e.id);
  const existing = readCatalog();
  const byId = new Map(existing.map((item) => [item.id, item]));
  const keptLinks = existing.filter((item) => item.type === 'link');
  const nextFiles = [];

  mkdirSync(MATERIALS_DIR, { recursive: true });

  const subjectFolders = new Set((config.subjects || []).map((s) => s.id));
  for (const entry of readdirSync(MATERIALS_DIR, { withFileTypes: true })) {
    if (entry.isDirectory() && !entry.name.startsWith('.')) {
      subjectFolders.add(entry.name);
    }
  }

  for (const subject of subjectFolders) {
    const dir = join(MATERIALS_DIR, subject);
    if (!existsSync(dir)) continue;
    const files = readdirSync(dir)
      .filter((f) => !f.startsWith('.') && /\.(html?|pdf)$/i.test(f))
      .sort();

    for (const file of files) {
      const fullPath = join(dir, file);
      const stat = statSync(fullPath);
      const id = `${subject}/${file}`;
      const relPath = relative(STUDY_ROOT, fullPath).split(sep).join('/');
      const prev = byId.get(id);
      const isPdf = /\.pdf$/i.test(file);
      const mtimeDate = stat.mtime.toISOString().slice(0, 10);
      const versionTag = Math.floor(stat.mtimeMs / 1000).toString(36) + '-' + stat.size.toString(36);

      if (isPdf) {
        const parsed = parseDateAndTitleFromFilename(file);
        nextFiles.push({
          id,
          type: 'pdf',
          subject: prev?.subject || subject,
          title: prev?.title || parsed.title || file,
          summary: prev?.summary || 'PDF 复习讲义，支持页内预览与原件下载。',
          date: prev?.date || parsed.date || mtimeDate,
          file: relPath,
          v: versionTag,
          size: formatBytes(stat.size),
          exams: Array.isArray(prev?.exams) && prev.exams.length ? prev.exams : examIds,
          essential: prev?.essential ?? false,
          pinned: prev?.pinned ?? false,
          author: prev?.author || '',
          tags: Array.isArray(prev?.tags) ? prev.tags : [],
          sections: [],
          heads: [],
          stats: { sections: 0, quizzes: 0, labs: 0, keyPoints: 0, interactive: false },
          searchText: [prev?.title || parsed.title || file, prev?.summary || '', ...(prev?.tags || [])].join(' '),
        });
      } else {
        const html = readFileSync(fullPath, 'utf8');
        const meta = parseHtmlMetadata(html, file, mtimeDate);
        nextFiles.push({
          id,
          type: 'html',
          subject: prev?.subject || subject,
          title: prev?.title || meta.title || file,
          summary: prev?.summary || meta.summary || '',
          date: prev?.date || meta.date || mtimeDate,
          file: relPath,
          v: versionTag,
          size: formatBytes(stat.size),
          template: meta.template,
          exams: Array.isArray(prev?.exams) && prev.exams.length ? prev.exams : examIds,
          essential: prev?.essential ?? false,
          pinned: prev?.pinned ?? false,
          author: prev?.author || '',
          tags: Array.isArray(prev?.tags) ? prev.tags : [],
          sections: meta.sections,
          heads: meta.heads,
          stats: meta.stats,
          searchText: [prev?.title || meta.title, prev?.summary || '', ...(prev?.tags || []), meta.searchText]
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 2800),
        });
      }
    }
  }

  writeConfig(config);
  const merged = writeCatalog([...nextFiles, ...keptLinks]);
  return { config, catalog: merged };
}
