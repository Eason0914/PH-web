#!/usr/bin/env python3
"""Aggregate Caddy JSON access logs for classflow.asia into a privacy-safe public stats.json.

Zero external dependencies (Python 3.7+ stdlib only).
Never writes IP addresses, user agents, or visitor hashes into the output JSON.
"""

from __future__ import annotations

import argparse
import glob
import gzip
import hashlib
import json
import os
import re
import sys
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from urllib.parse import unquote, urlsplit

CST = timezone(timedelta(hours=8))

BOT_RE = re.compile(
    r"(bot|spider|crawl|slurp|curl|wget|python|go-http-client|httpie|libwww|"
    r"headless|phantom|playwright|puppeteer|selenium|monitor|uptime|probe|"
    r"scanner|zgrab|censys|nuclei|masscan|ahrefs|semrush|mj12|dotbot|"
    r"bytespider|petalbot|bingpreview|facebookexternalhit|lighthouse|pagespeed|"
    r"yandex|sogou|360spider|gptbot|claudebot|anthropic|applebot|duckduckbot|"
    r"twitterbot|whatsapp|telegrambot|discordbot|slackbot|dataprovider|expanse|"
    r"internetmeasurement|paloaltonetworks|nessus|nikto|sqlmap|nmap)",
    re.IGNORECASE,
)

MOBILE_RE = re.compile(r"(iphone|android.*mobile|mobile|micromessenger|qq/|harmonyos)", re.IGNORECASE)
DESKTOP_WECHAT_RE = re.compile(r"(windowswechat|macwechat|windows nt|macintosh|x11; linux)", re.IGNORECASE)
TABLET_RE = re.compile(r"(ipad|tablet|android(?!.*mobile))", re.IGNORECASE)


def parse_ts(raw) -> float | None:
    if isinstance(raw, (int, float)):
        return float(raw)
    if isinstance(raw, str):
        try:
            s = raw.replace("Z", "+00:00")
            return datetime.fromisoformat(s).timestamp()
        except ValueError:
            return None
    return None


def get_header(headers: dict, name: str) -> str:
    if not isinstance(headers, dict):
        return ""
    lname = name.lower()
    for k, v in headers.items():
        if k.lower() == lname:
            if isinstance(v, list):
                return str(v[0]) if v else ""
            return str(v or "")
    return ""


def get_client_ip(req: dict) -> str:
    ip = req.get("client_ip") or req.get("remote_ip") or ""
    if not ip:
        ra = str(req.get("remote_addr") or "")
        if ra.startswith("[") and "]:" in ra:
            ip = ra[1 : ra.index("]:")]
        elif ":" in ra:
            ip = ra.rsplit(":", 1)[0]
        else:
            ip = ra
    return str(ip).strip()


def classify_device(ua: str) -> str:
    if TABLET_RE.search(ua):
        return "tablet"
    # Desktop WeChat / Mac / Windows should be classified as desktop even if MicroMessenger is present
    if DESKTOP_WECHAT_RE.search(ua) and not re.search(r"(iphone|android|harmonyos|mobile)", ua, re.IGNORECASE):
        return "desktop"
    if MOBILE_RE.search(ua):
        return "mobile"
    return "desktop"


def normalize_material_id(path: str) -> str | None:
    if not path.startswith("/materials/"):
        return None
    rel = unquote(path[len("/materials/") :]).strip("/")
    if not rel or ".." in rel or "\\" in rel:
        return None
    low = rel.lower()
    if not (low.endswith(".html") or low.endswith(".pdf")):
        return None
    return rel


def iter_log_lines(log_glob: str):
    paths = sorted(glob.glob(log_glob))
    for p in paths:
        if not os.path.isfile(p):
            continue
        opener = gzip.open if p.endswith(".gz") else open
        try:
            with opener(p, "rt", encoding="utf-8", errors="replace") as fh:
                for line in fh:
                    line = line.strip()
                    if line:
                        yield line
        except OSError:
            continue


def aggregate(log_glob: str, now_ts: float | None = None) -> dict:
    now_dt = datetime.fromtimestamp(now_ts, tz=CST) if now_ts is not None else datetime.now(CST)
    now_epoch = now_dt.timestamp()
    today_str = now_dt.strftime("%Y-%m-%d")
    cutoff_15m = now_epoch - 15 * 60
    cutoff_24h = now_epoch - 24 * 3600

    # Collect valid events first so we can sort chronologically for accurate short-window dedup
    events: list[tuple[float, str, str, str, str]] = []
    # (ts, visitor_hash, kind ('home'|'material'), target_id, device)

    for line in iter_log_lines(log_glob):
        try:
            rec = json.loads(line)
        except json.JSONDecodeError:
            continue
        req = rec.get("request")
        if not isinstance(req, dict):
            continue
        if req.get("method") != "GET":
            continue
        status = rec.get("status")
        if status not in (200, 304):
            continue
        ts = parse_ts(rec.get("ts"))
        if ts is None:
            continue

        ua = get_header(req.get("headers") or {}, "User-Agent").strip()
        if not ua or BOT_RE.search(ua):
            continue

        uri = str(req.get("uri") or "")
        path = urlsplit(uri).path or "/"

        if path in ("/", "/index.html"):
            kind = "home"
            target = "/"
        else:
            mat_id = normalize_material_id(path)
            if not mat_id:
                continue
            kind = "material"
            target = mat_id

        ip = get_client_ip(req)
        if not ip:
            continue

        # In-memory visitor key: IP + UA distinguishes classmates behind shared school Wi-Fi NAT
        vhash = hashlib.sha256(f"{ip}|{ua}".encode("utf-8", errors="ignore")).hexdigest()[:16]
        device = classify_device(ua)
        events.append((ts, vhash, kind, target, device))

    events.sort(key=lambda x: x[0])

    all_visitors: set[str] = set()
    today_visitors: set[str] = set()
    recent_24h_visitors: set[str] = set()
    active_15m_visitors: set[str] = set()
    visitor_device: dict[str, str] = {}

    home_views_total = 0
    home_views_today = 0
    mat_views_total = 0
    mat_views_today = 0

    mat_views: dict[str, int] = defaultdict(int)
    mat_today_views: dict[str, int] = defaultdict(int)
    mat_readers: dict[str, set[str]] = defaultdict(set)

    daily_visitors: dict[str, set[str]] = defaultdict(set)
    daily_views: dict[str, int] = defaultdict(int)
    daily_mat_views: dict[str, int] = defaultdict(int)
    hourly_today = [0] * 24

    last_seen: dict[tuple[str, str], float] = {}
    earliest_ts: float | None = None

    for ts, vhash, kind, target, device in events:
        # Deduplicate accidental double-hits on the exact same page within 5 seconds
        dedup_key = (vhash, target)
        prev_ts = last_seen.get(dedup_key)
        if prev_ts is not None and (ts - prev_ts) < 5.0:
            continue
        last_seen[dedup_key] = ts

        if earliest_ts is None or ts < earliest_ts:
            earliest_ts = ts

        dt = datetime.fromtimestamp(ts, tz=CST)
        day = dt.strftime("%Y-%m-%d")

        all_visitors.add(vhash)
        visitor_device.setdefault(vhash, device)
        daily_visitors[day].add(vhash)
        daily_views[day] += 1

        if day == today_str:
            today_visitors.add(vhash)
            hourly_today[dt.hour] += 1
        if ts >= cutoff_24h:
            recent_24h_visitors.add(vhash)
        if ts >= cutoff_15m:
            active_15m_visitors.add(vhash)

        if kind == "home":
            home_views_total += 1
            if day == today_str:
                home_views_today += 1
        else:
            mat_views_total += 1
            daily_mat_views[day] += 1
            mat_views[target] += 1
            mat_readers[target].add(vhash)
            if day == today_str:
                mat_views_today += 1
                mat_today_views[target] += 1

    # Build last 14 days trend (always include today even if 0)
    daily_list = []
    for i in range(13, -1, -1):
        d = (now_dt - timedelta(days=i)).strftime("%Y-%m-%d")
        if d in daily_views or i == 0:
            daily_list.append(
                {
                    "date": d,
                    "visitors": len(daily_visitors[d]),
                    "views": daily_views[d],
                    "material_views": daily_mat_views[d],
                }
            )

    dev_counts = {"mobile": 0, "desktop": 0, "tablet": 0}
    for dev in visitor_device.values():
        dev_counts[dev] = dev_counts.get(dev, 0) + 1

    materials_out = {}
    for mid in sorted(mat_views.keys(), key=lambda k: (-mat_views[k], k)):
        materials_out[mid] = {
            "views": mat_views[mid],
            "readers": len(mat_readers[mid]),
            "today_views": mat_today_views[mid],
        }

    since_str = (
        datetime.fromtimestamp(earliest_ts, tz=CST).strftime("%Y-%m-%d %H:%M")
        if earliest_ts is not None
        else now_dt.strftime("%Y-%m-%d %H:%M")
    )

    return {
        "schema": 1,
        "updated_at": now_dt.isoformat(timespec="seconds"),
        "since": since_str,
        "visitors_total": len(all_visitors),
        "visitors_today": len(today_visitors),
        "visitors_24h": len(recent_24h_visitors),
        "active_15m": len(active_15m_visitors),
        "views_total": home_views_total + mat_views_total,
        "views_today": home_views_today + mat_views_today,
        "home_views_total": home_views_total,
        "home_views_today": home_views_today,
        "material_views_total": mat_views_total,
        "material_views_today": mat_views_today,
        "devices": dev_counts,
        "hourly_today": hourly_today,
        "daily": daily_list,
        "materials": materials_out,
    }


def write_atomic(out_path: str, data: dict) -> None:
    parent = os.path.dirname(os.path.abspath(out_path))
    os.makedirs(parent, exist_ok=True)
    tmp = f"{out_path}.tmp.{os.getpid()}"
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
    with open(tmp, "w", encoding="utf-8") as fh:
        fh.write(payload)
    os.chmod(tmp, 0o644)
    os.replace(tmp, out_path)


def print_report(stats: dict) -> None:
    print(f"=== classflow.asia 访问统计 ({stats['updated_at']}) ===")
    print(f"统计起点:   {stats['since']}")
    print(f"累计访客:   {stats['visitors_total']} 人 (今日 {stats['visitors_today']} 人 / 近24h {stats['visitors_24h']} 人 / 近15m活跃 {stats['active_15m']} 人)")
    print(f"累计浏览:   {stats['views_total']} 次 (主页 {stats['home_views_total']} + 讲义 {stats['material_views_total']}; 今日 {stats['views_today']} 次)")
    dev = stats["devices"]
    print(f"设备分布:   手机 {dev['mobile']} / 电脑 {dev['desktop']} / 平板 {dev['tablet']}")
    if stats["materials"]:
        print("\n讲义阅读排行:")
        for mid, info in stats["materials"].items():
            print(f"  - {mid}: {info['readers']} 人读过 · {info['views']} 次 (今日 {info['today_views']})")
    else:
        print("\n讲义阅读排行: 暂无记录")


def main() -> int:
    ap = argparse.ArgumentParser(description="Aggregate Caddy JSON access logs for study site")
    ap.add_argument("--log-glob", default="/var/log/caddy/study-access*.log*", help="Glob for Caddy JSON access logs")
    ap.add_argument("--out", default="/var/lib/study-stats/stats.json", help="Output path for public stats.json")
    ap.add_argument("--report", action="store_true", help="Print human-readable report to stdout")
    ap.add_argument("--dry-run", action="store_true", help="Do not write output file")
    args = ap.parse_args()

    stats = aggregate(args.log_glob)
    if not args.dry_run:
        write_atomic(args.out, stats)
    if args.report:
        print_report(stats)
    return 0


if __name__ == "__main__":
    sys.exit(main())
