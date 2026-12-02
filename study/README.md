# 考前大作战！（`study/`）

热血日漫 / 波普分镜风的纯静态复习平台：零构建、零后端运维、自托管字体（国内网络与微信内置浏览器秒开），同时配套仅在本地运行的可视化导入工作台。

## 日常使用：本地导入工作台（推荐）

在 `study/` 目录下运行（需要 Node.js，**无需 `npm install`**）：

```bash
cd study
node tools/studio.mjs
```

打开浏览器即可同时使用：
- **本地导入与管理台**：http://127.0.0.1:4321/studio
  - **批量拖拽导入 HTML / PDF**：自动识别 `class-sum` 模板 JSON 与普通 HTML 的标题、摘要、章节直达锚点、自测题数和交互实验数量
  - **添加外链卡片**：支持 Notion / Quizlet / 网盘 / 练习网站
  - **管理现有资料**：随时改标题、打 `⚡ 必背精华` 标签、设置适用考期（月考 / 期末复用）、填整理者昵称或删除
  - **科目与考期设置**：当前聚焦化学；以后需要加微积分、物理、生物、经济等科目时，在「科目与考期设置」里一键点预设模板并填月考/期末时间即可，首页会自动从「单科特刊封面」无缝升级为「多科紧迫度雷达 + 我的课表筛选」
- **前台网站预览**：http://127.0.0.1:4321/

### 命令行快速扫描（备选）

如果直接把新的 `.html` / `.pdf` 放进 `study/materials/<科目>/` 文件夹，也可以运行：

```bash
node tools/scan.mjs
```

会自动同步 `data/config.js` 和 `data/catalog.js`，同时保留你已标注的「必背精华」、标签、整理者昵称和外链卡片。

## 部署上线

`study/` 是纯静态目录，全部使用相对路径：

1. **阿里云香港 ECS（Caddy）**：参考 [deploy/study.caddy](../deploy/study.caddy)，已专门为 `/materials/*` 放行交互式 HTML 所需的内联脚本与 KaTeX / Marked CDN，同时屏蔽 `/tools/*`。更新资料只需本地导入后 `git push`，服务器 `git pull` 即生效。
2. **GitHub Pages**：直接将 `study/` 作为静态站点或子目录发布即可（例如 `https://<user>.github.io/<repo>/study/`）。
