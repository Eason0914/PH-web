# OpenPH

PH 学生自己做的校园工具、学习资料和校园痛点许愿池。

> **当前状态：静态预览版。** 页面上的数字、工具、痛点和人物都是示例数据，页面顶部有提示条。投票和收藏只保存在访问者自己的浏览器里（localStorage），没有后端。

## 页面

| 文件 | 页面 |
| :--- | :--- |
| `site/index.html` | 首页 |
| `site/tools.html` | 工具市场（场景、课程体系筛选，搜索） |
| `site/tool.html` | 工具详情（以“选课冲突检查器”为例，含可交互的冲突演示） |
| `site/board.html` | 校园痛点许愿池（按状态筛选、“我也是”投票） |
| `site/impact.html` | Impact 报告页（英文） |

`site/assets/` 里是样式、交互脚本和自托管字体（Lexend、Inter，SIL Open Font License，见 `site/assets/fonts/`）。中文使用系统字体，不依赖 Google Fonts 等境外 CDN。

## 本地预览

```bash
python3 -m http.server 8765 --directory site
```

然后打开 http://localhost:8765 。

## 部署

纯静态文件，任何 Web 服务器都可以。`deploy/nginx.conf` 是给 nginx 的配置：把 `site/` 里的内容放到 `/var/www/openph`，再把配置放到 `/etc/nginx/conf.d/openph.conf`，`nginx -t && systemctl reload nginx`。

还没有域名，配置先监听服务器公网 IP 的 80 端口。买好域名后把 `server_name` 改成域名，并用 certbot 等工具加上 HTTPS。

## 设计

视觉方向参考了 Berkeleytime 的克制和“数据即内容”，以及 Fiveable 的浅色分区、墨色细描边和真实素材拼贴：白底、墨线、薄荷分区，校绿是品牌色，橙色只用于“新”和“已解决”。
