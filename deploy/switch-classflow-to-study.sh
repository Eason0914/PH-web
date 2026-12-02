#!/usr/bin/env bash
# 在阿里云香港 ECS 上以 root 执行：
# 1) 拉取最新 /opt/openph（包含 study/ 与 deploy/study.caddy）
# 2) 安全下架 ClassFlow（停用 classflow.service 与 classflow.caddy，保留 /opt/classflow/data 数据不删）
# 3) 将 classflow.asia 切换为托管 /opt/openph/study，并校验重载 Caddy
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "请使用 root 权限运行本脚本（如 sudo bash $0）" >&2
  exit 1
fi

REPO_DIR="/opt/openph"
CONF_DIR="/etc/caddy/conf.d"
CADDYFILE="/etc/caddy/Caddyfile"

echo "==> 1. 更新仓库 $REPO_DIR"
if [ -d "$REPO_DIR/.git" ]; then
  git -C "$REPO_DIR" fetch origin
  git -C "$REPO_DIR" pull --ff-only origin main
else
  git clone https://github.com/Eason0914/PH-web.git "$REPO_DIR"
fi

if [ ! -f "$REPO_DIR/study/index.html" ] || [ ! -f "$REPO_DIR/deploy/study.caddy" ]; then
  echo "错误：未找到 $REPO_DIR/study/index.html 或 deploy/study.caddy" >&2
  exit 1
fi

echo "==> 2. 下架 ClassFlow 服务（保留 /opt/classflow/data 与备份）"
if systemctl list-unit-files | grep -q '^classflow\.service'; then
  systemctl disable --now classflow.service || true
  echo "    已停止并禁用 classflow.service"
fi

if [ -f "$CONF_DIR/classflow.caddy" ]; then
  mv -f "$CONF_DIR/classflow.caddy" "$CONF_DIR/classflow.caddy.disabled"
  echo "    已停用 $CONF_DIR/classflow.caddy -> classflow.caddy.disabled"
fi

echo "==> 3. 安装 study.caddy（绑定 classflow.asia -> /opt/openph/study）"
mkdir -p "$CONF_DIR"
cp "$REPO_DIR/deploy/study.caddy" "$CONF_DIR/study.caddy"

if caddy validate --config "$CADDYFILE"; then
  systemctl reload caddy
  echo "    Caddy 校验通过并已重载！"
else
  echo "Caddy 校验失败，正在自动回滚！" >&2
  rm -f "$CONF_DIR/study.caddy"
  if [ -f "$CONF_DIR/classflow.caddy.disabled" ]; then
    mv -f "$CONF_DIR/classflow.caddy.disabled" "$CONF_DIR/classflow.caddy"
  fi
  exit 1
fi

echo "==> 4. 线上自检 https://classflow.asia/"
sleep 1
curl -sSI https://classflow.asia/ | head -n 10
echo ""
echo "完成！现在访问 https://classflow.asia/ 即可看到「考前大作战！」。"
echo "以后更新资料：本地跑 studio 导入 -> git push -> 服务器执行 git -C /opt/openph pull 即可。"
