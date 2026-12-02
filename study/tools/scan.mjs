#!/usr/bin/env node
// 扫描 study/materials/<科目>/*.{html,pdf} 并同步 data/config.js 与 data/catalog.js
// 用法：node tools/scan.mjs
import { syncDiskMaterials } from './lib.mjs';

const { config, catalog } = syncDiskMaterials();
console.log(`已同步 ${catalog.length} 份复习资料：`);
for (const s of config.subjects) {
  const n = catalog.filter((x) => x.subject === s.id).length;
  console.log(`  - ${s.name} (${s.id}): ${n} 份`);
}
const extra = catalog.filter((x) => !config.subjects.some((s) => s.id === x.subject));
if (extra.length) {
  console.log(`  - 未登记科目 (${extra.length} 份): ${[...new Set(extra.map((x) => x.subject))].join(', ')}`);
}
