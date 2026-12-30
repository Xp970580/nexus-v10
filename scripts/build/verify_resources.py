#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
NEXUS V8 · 资源库链接复验脚本
-------------------------------
只读 v8/assets/resources-data.js，不修改站点文件。
输出：
  - scripts/reports/link-check-report.json   全量 89 条的最新检查结果（兼容旧 schema，额外字段见下）
  - scripts/reports/link-check-summary.md     给人看的失败条目摘要（可 --no-summary 关闭）

用法：
  python verify_resources.py                          # 默认路径，检查全部条目
  python verify_resources.py --only alternativeto,coolors
  python verify_resources.py --timeout 15 --retries 2

判定口径（重要）：
  2xx/3xx            -> ok
  401/403/406/429    -> blocked：多为反爬/地域/授权拦截，不等于链接失效
  404/410            -> gone：基本可判定失效
  其他 4xx/5xx       -> http_error：服务端异常或临时故障
  URLError/超时       -> unreachable：从本机网络不可达，需结合 DNS/TLS 诊断看
                        （dns_ok=False 基本是本机/运营商 DNS 问题，不是站点下线）
每条失败记录都会附带 dns_ok / tls_ok / reason，便于区分「站点死了」和「本机连不上」。
"""

import argparse
import concurrent.futures
import json
import re
import socket
import ssl
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
# 以脚本所在站点根定位，复制脚本或从任意工作目录运行都不会漂移
WORKSPACE = ROOT
DEFAULT_DATA = WORKSPACE / "v8" / "assets" / "resources-data.js"
DEFAULT_REPORT = WORKSPACE / "scripts" / "reports" / "link-check-report.json"
DEFAULT_SUMMARY = WORKSPACE / "scripts" / "reports" / "link-check-summary.md"

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

BASE_HEADERS = {
    "User-Agent": UA,
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    "Accept-Encoding": "identity",
    "Upgrade-Insecure-Requests": "1",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
    "Sec-Fetch-User": "?1",
    "Cache-Control": "no-cache",
}

# 第二轮换一套更“像浏览器”的头，专门绕过基于头部的简单反爬
RETRY_HEADERS = dict(BASE_HEADERS)
RETRY_HEADERS.update({
    "Referer": "https://www.google.com/",
    "sec-ch-ua": '"Chromium";v="131", "Not_A Brand";v="24"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"Windows"',
})

BLOCK_CODES = {401, 403, 406, 429, 451}


def parse_entries(path: Path):
    text = path.read_text(encoding="utf-8")
    entries = []
    # 数据文件里同时存在单引号 JS 风格与双引号 JSON 风格，两种都要兼容
    for m in re.finditer(r"\{\s*\n\s*[\"']?id[\"']?\s*:\s*['\"]([^'\"]+)['\"]([\s\S]*?)\n\s*\}", text):
        rid, block = m.group(1), m.group(2)

        def field(name):
            hit = re.search(rf"[\"']?{name}[\"']?\s*:\s*['\"]((?:[^'\"\\]|\\.)*)['\"]", block)
            return hit.group(1) if hit else ""

        entries.append({
            "id": rid,
            "title": field("title"),
            "category": field("category"),
            "platform": field("platform"),
            "url": field("url"),
        })
    # 去重，保留首次出现
    seen, unique = set(), []
    for e in entries:
        if e["id"] in seen:
            continue
        seen.add(e["id"])
        unique.append(e)
    return unique


def diagnose(host: str, port: int = 443, timeout: float = 8.0):
    """DNS + TLS 独立诊断，用于区分站点下线与本机网络不可达。"""
    out = {"dns_ok": False, "ip": None, "tls_ok": False, "detail": ""}
    try:
        infos = socket.getaddrinfo(host, port, proto=socket.IPPROTO_TCP)
        out["dns_ok"] = True
        out["ip"] = sorted({i[4][0] for i in infos})[0]
    except Exception as exc:  # noqa: BLE001
        out["detail"] = f"DNS:{type(exc).__name__}"
        return out
    try:
        ctx = ssl.create_default_context()
        with socket.create_connection((host, port), timeout=timeout) as sock:
            with ctx.wrap_socket(sock, server_hostname=host):
                out["tls_ok"] = True
    except Exception as exc:  # noqa: BLE001
        out["detail"] = (out["detail"] + " " if out["detail"] else "") + f"TLS:{type(exc).__name__}"
    return out


def http_probe(url: str, headers: dict, timeout: float):
    req = urllib.request.Request(url, method="GET", headers=headers)
    started = time.time()
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        body = resp.read(512)  # 只读一点点，确认有响应体
        return {
            "status": resp.status,
            "final_url": resp.geturl(),
            "bytes": len(body),
            "elapsed_ms": int((time.time() - started) * 1000),
        }


def classify(status, error):
    if status is None:
        return "unreachable"
    if 200 <= status < 400:
        return "ok"
    if status in BLOCK_CODES:
        return "blocked"
    if status in (404, 410):
        return "gone"
    return "http_error"


def check(item, timeout: float, retries: int):
    url = item["url"]
    host = re.sub(r"^https?://", "", url).split("/")[0].split(":")[0]
    attempts = []
    last = {}
    for attempt in range(retries + 1):
        headers = BASE_HEADERS if attempt == 0 else RETRY_HEADERS
        try:
            res = http_probe(url, headers, timeout)
            last = {"status": res["status"], "error": None, "final_url": res["final_url"],
                    "bytes": res["bytes"], "elapsed_ms": res["elapsed_ms"]}
            attempts.append({"try": attempt + 1, "status": res["status"], "error": None})
            if 200 <= res["status"] < 400:
                break
            # 只有被拦截/5xx 才值得换头重试；404 重试无意义
            if res["status"] in BLOCK_CODES or res["status"] >= 500:
                time.sleep(1.2)
                continue
            break
        except urllib.error.HTTPError as exc:
            last = {"status": exc.code, "error": "HTTPError", "final_url": url,
                    "bytes": 0, "elapsed_ms": 0}
            attempts.append({"try": attempt + 1, "status": exc.code, "error": "HTTPError"})
            if exc.code in BLOCK_CODES or exc.code >= 500:
                time.sleep(1.2)
                continue
            break
        except Exception as exc:  # noqa: BLE001
            reason = type(exc).__name__
            if isinstance(getattr(exc, "reason", None), socket.gaierror):
                reason = "gaierror"
            elif isinstance(getattr(exc, "reason", None), ssl.SSLError):
                reason = "ssl_error"
            elif isinstance(exc, (socket.timeout, TimeoutError)) or "timed out" in str(exc):
                reason = "timeout"
            last = {"status": None, "error": reason, "final_url": url, "bytes": 0, "elapsed_ms": 0}
            attempts.append({"try": attempt + 1, "status": None, "error": reason})
            time.sleep(0.8)

    status = last.get("status")
    verdict = classify(status, last.get("error"))
    record = {
        "id": item["id"],
        "title": item["title"],
        "category": item["category"],
        "url": url,
        "status": status,
        "ok": verdict == "ok",
        "verdict": verdict,
        "error": last.get("error"),
        "finalUrl": last.get("final_url"),
        "elapsedMs": last.get("elapsed_ms", 0),
        "attempts": attempts,
        "checkedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }
    if verdict != "ok":
        diag = diagnose(host)
        record.update(diag)
        # 结论标注：站点可达但被拦 vs 本机不可达
        if verdict == "blocked" and diag["dns_ok"] and diag["tls_ok"]:
            record["evidence"] = "站点 DNS/TLS 正常，仅 HTTP 层返回拦截码，判为反爬/授权拦截"
        elif verdict == "unreachable" and not diag["dns_ok"]:
            record["evidence"] = "DNS 解析失败，属本机网络/DNS 环境问题，不能判站点失效"
        elif verdict == "unreachable" and diag["dns_ok"] and not diag["tls_ok"]:
            record["evidence"] = "DNS 正常但 TLS 握手失败，可能被网络阻断或站点证书异常"
        elif verdict == "unreachable":
            record["evidence"] = "DNS/TLS 正常但 HTTP 超时，可能站点限流、防火墙或临时故障"
        else:
            record["evidence"] = ""
    return record


def main():
    ap = argparse.ArgumentParser(description="NEXUS V8 资源库链接复验")
    ap.add_argument("--data", default=str(DEFAULT_DATA))
    ap.add_argument("--report", default=str(DEFAULT_REPORT))
    ap.add_argument("--summary", default=str(DEFAULT_SUMMARY))
    ap.add_argument("--timeout", type=float, default=12.0)
    ap.add_argument("--retries", type=int, default=2)
    ap.add_argument("--workers", type=int, default=8)
    ap.add_argument("--only", default="", help="只检查指定 id，逗号分隔")
    ap.add_argument("--no-summary", action="store_true")
    args = ap.parse_args()

    data_path = Path(args.data)
    if not data_path.exists():
        sys.exit(f"[ERR] 找不到资源数据文件：{data_path}")
    entries = parse_entries(data_path)
    if args.only:
        wanted = {s.strip() for s in args.only.split(",") if s.strip()}
        entries = [e for e in entries if e["id"] in wanted]
    if not entries:
        sys.exit("[ERR] 没有解析到任何资源条目")

    print(f"[1/3] 解析到 {len(entries)} 条资源，开始检查（timeout={args.timeout}s, retries={args.retries}）...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        results = list(pool.map(lambda e: check(e, args.timeout, args.retries), entries))
    results.sort(key=lambda r: (r["ok"], r["id"]))

    ok = [r for r in results if r["ok"]]
    bad = [r for r in results if not r["ok"]]
    buckets = {}
    for r in bad:
        buckets[r["verdict"]] = buckets.get(r["verdict"], 0) + 1

    report_path = Path(args.report)
    report_path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "checkedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "source": str(data_path),
        "total": len(results),
        "ok": len(ok),
        "bad": len(bad),
        "buckets": buckets,
        "results": results,
    }
    report_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[2/3] 报告已写入：{report_path}")
    print(f"      total={len(results)} ok={len(ok)} bad={len(bad)} buckets={buckets}")

    if not args.no_summary:
        lines = [
            "# 资源库链接复验摘要",
            "",
            f"- 检查时间：{payload['checkedAt']}",
            f"- 条目总数：{payload['total']}，正常：{payload['ok']}，异常：{payload['bad']}",
            f"- 异常分类：{json.dumps(buckets, ensure_ascii=False)}",
            "",
            "| id | 状态 | 结论 | DNS/TLS | 证据 | 链接 |",
            "| --- | --- | --- | --- | --- | --- |",
        ]
        for r in bad:
            diag = f"{'OK' if r.get('dns_ok') else 'FAIL'}/{'OK' if r.get('tls_ok') else 'FAIL'}"
            lines.append(
                f"| {r['id']} | {r['status'] if r['status'] is not None else r['error']} | "
                f"{r['verdict']} | {diag} | {r.get('evidence', '')} | {r['url']} |"
            )
        summary_path = Path(args.summary)
        summary_path.parent.mkdir(parents=True, exist_ok=True)
        summary_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        print(f"[3/3] 摘要已写入：{summary_path}")

    for r in bad:
        print(f"BAD  {r['id']:<18} {str(r['status']):>4}  {r['verdict']:<12} "
              f"dns={'Y' if r.get('dns_ok') else 'N'} tls={'Y' if r.get('tls_ok') else 'N'}  {r['url']}")


if __name__ == "__main__":
    main()
