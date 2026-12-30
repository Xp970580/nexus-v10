#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
NEXUS V10 · 发布包构建与校验
============================
一条命令从 v8/ 生成本地归档/校验用 ZIP（正式上线走 scripts/deploy/publish-site.ps1 的 GitHub→Netlify 自动部署）：
  - ZIP 根目录就是 index.html，不套 v8/ 这一层
  - 排除备份、中间产物、.docx/.zip/.py 等不该发布的文件
  - 构建前在临时副本上做版本戳统一、结构/引用/敏感信息检查
  - 构建后重新打开 ZIP 复验，并以独立 manifest 记录文件清单与 SHA256
  - 绝不写入 v8/；默认输出到 releases/，已存在同名包时拒绝覆盖（除非 --force）

版本号单一来源：v8/assets/version.js 的 `NEXUS_VERSION`（sw.js 用 importScripts 读取）
构建时自动把该版本写进包内所有 HTML 的 ?v= 参数和 sw.js，无需手工逐页改。

常用命令：
  python build_release.py                          # 构建，版本取 v8/assets/version.js
  python build_release.py --version 20261114b      # 指定版本（热修/回滚重打）
  python build_release.py --source <副本> --out <zip>  # 在临时副本上试跑
  python build_release.py --check releases/NEXUS-V10-20261114a.zip   # 只校验现成包
  python build_release.py --suggest-version        # 只打印下一个建议版本号

退出码：0 通过（可能有警告）；1 参数/环境错误；2 校验不通过。
"""

import argparse
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile
import zipfile
from datetime import datetime
from pathlib import Path

WORKSPACE = Path(r"D:\学习\问卷星\网站")
DEFAULT_SOURCE = WORKSPACE / "v8"
DEFAULT_OUT_DIR = WORKSPACE / "releases"
VERSION_RE = re.compile(r"^\d{8}[a-z]\d*$")

REQUIRED_FILES = [
    "index.html", "news.html", "resources.html", "tools.html", "capabilities.html",
    "automation.html", "filelab.html", "datavault.html", "community.html", "timeline.html",
    "share.html", "workbench.html", "ai.html",
    "zen.html", "profile.html", "card.html", "about.html", "privacy.html",
    "404.html", "offline.html", "manifest.webmanifest", "sw.js", "_headers", "robots.txt",
    "lab.html", "games.html", "assets/lab.css", "assets/lab.js",
    "assets/games.css", "assets/games.js", "assets/xiangqi-core.js",
    "assets/v10.css", "assets/online-config.js", "assets/online.js",
    "xuanji/index.html", "xuanji/xuanji.css", "xuanji/xuanji.js", "xuanji/xuanji-rest.js",
    "assets/vendor/qrcode.min.js", "assets/pages/qrcode.js", "assets/pages/offline.js",
    "assets/pages/t-csv.js", "assets/pages/t-markdown.js", "assets/pages/t-cron.js",
    "assets/workshop.css", "assets/hub.css", "assets/og-cover.png", "assets/capabilities.js", "assets/automation-recipes.js",
    "assets/automation.js", "assets/filelab.js", "assets/datavault.js",
    "assets/resurface-state.js", "assets/resurface.js", "assets/resurface-metrics.js", "assets/resurface.css",
    "assets/timeline.js", "assets/home.js", "assets/tools.js",
]
REQUIRED_TOOLS = [
    "password.html", "bmi.html", "date.html", "inch.html", "random.html",
    "json.html", "csv.html", "markdown.html", "cron.html", "base64.html", "timestamp.html", "color.html", "regex.html", "qrcode.html",
    "textdiff.html", "hash.html", "timezone.html", "unit.html", "url.html", "jwt.html",
]

EXCLUDE_DIRS = {
    "_backup", "backup", "backups", ".git", ".github", ".vscode", ".idea",
    "node_modules", "__pycache__", "work", "dist", "temp", "tmp", ".screenshots",
    ".cache", ".pytest_cache",
}
EXCLUDE_NAME_RE = re.compile(
    r"(?:\.docx?|\.zip|\.7z|\.rar|\.bak|\.tmp|\.log|\.py|\.pyc|\.psd|\.ai|"
    r"\.sketch|\.fig|\.xlsx?|\.pptx?|\.swp)$",
    re.I,
)
EXCLUDE_EXACT = {".DS_Store", "Thumbs.db", "desktop.ini"}

TEXT_EXT = {".html", ".css", ".js", ".json", ".webmanifest", ".txt", ".xml", ".svg", ""}
SECRET_PATTERNS = [
    (re.compile(r"sk-[A-Za-z0-9]{20,}"), "疑似 OpenAI 风格密钥"),
    (re.compile(r"AIza[0-9A-Za-z_\-]{35}"), "疑似 Google API Key"),
    (re.compile(r"ghp_[A-Za-z0-9]{30,}"), "疑似 GitHub Token"),
    (re.compile(r"(?<![0-9A-Fa-f])[0-9A-Fa-f]{32}\.[A-Za-z0-9]{16}(?![A-Za-z0-9])"), "疑似智谱 API Key"),
    (re.compile(r"-----BEGIN (?:RSA |EC )?PRIVATE KEY-----"), "疑似私钥"),
]
LOCAL_PATH_RE = re.compile(r"(?:file:///|[A-Za-z]:\\\\)")


# ----------------------------------------------------------------------------
# 基础工具
# ----------------------------------------------------------------------------
def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def is_excluded(rel: Path) -> bool:
    parts = rel.parts
    for p in parts[:-1]:
        if p in EXCLUDE_DIRS or p.startswith("."):
            return True
    name = parts[-1]
    if name in EXCLUDE_EXACT or name.startswith(".") or name.startswith("~$"):
        return True
    return bool(EXCLUDE_NAME_RE.search(name))


def iter_source_files(source: Path):
    for root, dirs, files in os.walk(source):
        dirs[:] = sorted(d for d in dirs if d not in EXCLUDE_DIRS and not d.startswith("."))
        for name in sorted(files):
            path = Path(root) / name
            rel = path.relative_to(source)
            if is_excluded(rel):
                continue
            yield rel


def read_version(sw_path: Path) -> str:
    """版本唯一真值在 assets/version.js（NEXUS_VERSION），sw.js 只 importScripts 读取。"""
    ver_file = Path(sw_path).parent / "assets" / "version.js"
    if not ver_file.is_file():
        raise ValueError(f"找不到版本文件 {ver_file}")
    text = ver_file.read_text(encoding="utf-8")
    m = re.search(r"NEXUS_VERSION\s*=\s*['\"]([^'\"]+)['\"]", text)
    if not m:
        raise ValueError(f"无法从 {ver_file} 读取 NEXUS_VERSION")
    return m.group(1)


def stamp_version(root: Path, version: str):
    """在构建副本上统一版本号：HTML 的 ?v= 与 sw.js 的 VERSION。"""
    changed = []
    for rel in iter_source_files(root):
        path = root / rel
        if path.suffix.lower() == ".html":
            text = path.read_text(encoding="utf-8")
            new = re.sub(r"(\?v=)[A-Za-z0-9._\-]+", rf"\g<1>{version}", text)
            if new != text:
                path.write_text(new, encoding="utf-8")
                changed.append(str(rel))
    ver_file = root / "assets" / "version.js"
    if ver_file.exists():
        text = ver_file.read_text(encoding="utf-8")
        new = re.sub(r"(NEXUS_VERSION\s*=\s*['\"])[^'\"]+(['\"])", rf"\g<1>{version}\g<2>", text, count=1)
        if new != text:
            ver_file.write_text(new, encoding="utf-8")
            changed.append("assets/version.js")
    sw = root / "sw.js"
    if sw.exists():
        text = sw.read_text(encoding="utf-8")
        # 构建戳必须随版本走：浏览器只在 sw.js 字节变化时才重装 SW
        new = re.sub(r"(const\s+BUILD_STAMP\s*=\s*['\"])[^'\"]+(['\"])", rf"\g<1>{version}\g<2>", text, count=1)
        if new != text:
            sw.write_text(new, encoding="utf-8")
            if "sw.js" not in changed:
                changed.append("sw.js")
    return changed


# ----------------------------------------------------------------------------
# 校验
# ----------------------------------------------------------------------------
def verify_tree(root: Path):
    """返回 (errors, warnings, info)。root 可以是解包目录或临时的 ZIP 解包目录。"""
    errors, warnings, info = [], [], []

    missing = [f for f in REQUIRED_FILES if not (root / f).is_file()]
    if missing:
        errors.append(f"缺少必需文件：{', '.join(missing)}")
    for tool in REQUIRED_TOOLS:
        if not (root / "tools" / tool).is_file():
            errors.append(f"缺少工具页：tools/{tool}")
    if not (root / "index.html").is_file():
        errors.append("包根目录没有 index.html（发布包顶层必须直接是站点文件）")

    # 版本一致性
    try:
        version = read_version(root / "sw.js")
    except Exception as exc:  # noqa: BLE001
        version = None
        errors.append(f"sw.js 版本号读取失败：{exc}")
    version_mismatch = []
    for rel in iter_source_files(root):
        if rel.suffix.lower() != ".html":
            continue
        text = (root / rel).read_text(encoding="utf-8", errors="replace")
        for v in set(re.findall(r"\?v=([A-Za-z0-9._\-]+)", text)):
            if version and v != version:
                version_mismatch.append(f"{rel} -> ?v={v}")
    if version_mismatch:
        errors.append("HTML 版本参数与 sw.js VERSION 不一致：" + "; ".join(sorted(set(version_mismatch))[:8]))

    # 本地引用是否存在
    ref_re = re.compile(r'(?:src|href)\s*=\s*["\']([^"\']+)["\']', re.I)
    css_url_re = re.compile(r"url\(\s*['\"]?([^'\")]+)")
    broken = []
    for rel in iter_source_files(root):
        ext = rel.suffix.lower()
        if ext not in (".html", ".css"):
            continue
        text = (root / rel).read_text(encoding="utf-8", errors="replace")
        refs = ref_re.findall(text) if ext == ".html" else []
        refs += css_url_re.findall(text) if ext == ".css" else []
        for ref in refs:
            ref = ref.strip()
            if not ref or ref.startswith(("http:", "https:", "//", "data:", "mailto:", "tel:",
                                          "javascript:", "#", "about:")):
                continue
            clean = ref.split("?", 1)[0].split("#", 1)[0]
            if not clean:
                continue
            target = (root / clean.lstrip("/")) if clean.startswith("/") else (root / rel).parent / clean
            try:
                target = target.resolve()
            except OSError:
                broken.append(f"{rel} -> {ref}")
                continue
            if not target.exists():
                broken.append(f"{rel} -> {ref}")
    if broken:
        errors.append("引用了包内不存在的本地文件：" + "; ".join(sorted(set(broken))[:12]))

    # sw.js 预缓存清单是否都能在包内找到
    sw_text = (root / "sw.js").read_text(encoding="utf-8", errors="replace") if (root / "sw.js").exists() else ""
    m = re.search(r"const\s+BUILD\s*=\s*\[([\s\S]*?)\];", sw_text)
    if m:
        build_urls = re.findall(r"['\"]([^'\"]+)['\"]", m.group(1))
        missing_sw = []
        for u in build_urls:
            clean = u.split("?", 1)[0]
            if clean.startswith(("http:", "https:", "//")):
                continue
            if not (root / clean.lstrip("./")).exists():
                missing_sw.append(u)
        if missing_sw:
            errors.append("sw.js 预缓存列表指向不存在的文件：" + ", ".join(missing_sw[:10]))

    # 不该发布的文件
    forbidden = []
    for rel in iter_source_files(root):
        if is_excluded(rel):
            forbidden.append(str(rel))
    if forbidden:
        errors.append("包含不应发布的文件：" + ", ".join(forbidden[:10]))

    # 敏感信息与本地绝对路径
    for rel in iter_source_files(root):
        if rel.suffix.lower() not in TEXT_EXT:
            continue
        try:
            text = (root / rel).read_text(encoding="utf-8")
        except UnicodeDecodeError:
            warnings.append(f"{rel} 不是 UTF-8 文本")
            continue
        for pattern, label in SECRET_PATTERNS:
            if pattern.search(text):
                errors.append(f"{rel} 命中敏感信息特征：{label}")
        if LOCAL_PATH_RE.search(text):
            warnings.append(f"{rel} 含本地绝对路径（file:/// 或盘符路径），发布后可能失效")

    # 资源索引完整性（轻量检查，不联网）
    res = root / "assets" / "resources-data.js"
    if res.exists():
        body = res.read_text(encoding="utf-8", errors="replace")
        ids = re.findall(r"[\"']?id[\"']?\s*:\s*['\"]([^'\"]+)['\"]", body)
        if len(ids) != len(set(ids)):
            dup = sorted({i for i in ids if ids.count(i) > 1})
            errors.append(f"resources-data.js 存在重复 id：{', '.join(dup[:10])}")
        urls = re.findall(r"[\"']?url[\"']?\s*:\s*['\"]([^'\"]+)['\"]", body)
        bad_scheme = [u for u in urls if not u.startswith(("http://", "https://"))]
        if bad_scheme:
            errors.append(f"资源 url 非 http/https：{', '.join(bad_scheme[:5])}")
        info.append(f"资源索引条目数：{len(set(ids))}")

    # 空文件 / 超大文件提示
    for rel in iter_source_files(root):
        size = (root / rel).stat().st_size
        if size == 0:
            warnings.append(f"空文件：{rel}")
        elif size > 5 * 1024 * 1024:
            warnings.append(f"超大文件（>5MB）：{rel} {size / 1048576:.1f}MB")

    return errors, warnings, info


def zip_root_ok(zip_path: Path):
    """检查 ZIP 顶层是否直接是 index.html，并做 CRC 校验。"""
    errors = []
    with zipfile.ZipFile(zip_path) as zf:
        names = zf.namelist()
        if "index.html" not in names:
            errors.append("ZIP 根目录没有 index.html")
        tops = {n.split("/", 1)[0] for n in names}
        if tops == {"v8"} or (len(tops) == 1 and not any(n == "index.html" for n in names)):
            errors.append("ZIP 里套了一层目录，拖到 Netlify 会 404")
        bad = zf.testzip()
        if bad:
            errors.append(f"ZIP CRC 校验失败：{bad}")
        for name in names:
            p = Path(name)
            if is_excluded(p):
                errors.append(f"ZIP 内含不应发布的文件：{name}")
            if name.endswith("/"):
                continue
    return errors


def build_zip(root: Path, out_zip: Path):
    files = list(iter_source_files(root))
    out_zip.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for rel in sorted(files):
            zf.write(root / rel, arcname=rel.as_posix())
    return files


def write_manifest(out_zip: Path, root: Path, version: str, files, source: Path):
    entries = []
    for rel in sorted(files):
        p = root / rel
        entries.append({"path": rel.as_posix(), "bytes": p.stat().st_size, "sha256": sha256_file(p)})
    manifest = {
        "name": "NEXUS-V10",
        "version": version,
        "builtAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "source": str(source),
        "zip": out_zip.name,
        "zipBytes": out_zip.stat().st_size,
        "zipSha256": sha256_file(out_zip),
        "fileCount": len(entries),
        "files": entries,
    }
    manifest_path = out_zip.with_suffix(".manifest.json")
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    return manifest_path, manifest


def print_result(errors, warnings, info, title):
    print(f"\n== {title} ==")
    for i in dict.fromkeys(info):
        print(f"  [INFO] {i}")
    for w in dict.fromkeys(warnings):
        print(f"  [WARN] {w}")
    for e in dict.fromkeys(errors):
        print(f"  [FAIL] {e}")
    if errors:
        print(f"  结果：不通过（{len(set(errors))} 个错误，{len(set(warnings))} 个警告）")
    else:
        print(f"  结果：通过（{len(set(warnings))} 个警告）")


def cmd_check(zip_path: Path):
    if not zip_path.is_file():
        sys.exit(f"[ERR] 找不到 ZIP：{zip_path}")
    with tempfile.TemporaryDirectory(prefix="nexus-v8-check-") as tmp:
        tmp_root = Path(tmp)
        with zipfile.ZipFile(zip_path) as zf:
            zf.extractall(tmp_root)
        errors, warnings, info = verify_tree(tmp_root)
        errors = zip_root_ok(zip_path) + errors
        print_result(errors, warnings, info, f"校验发布包 {zip_path.name}")
    return 0 if not errors else 2


def main():
    ap = argparse.ArgumentParser(description="NEXUS V10 发布包构建与校验")
    ap.add_argument("--source", default=str(DEFAULT_SOURCE), help="站点源目录（默认 v8/）")
    ap.add_argument("--out", default="", help="输出 ZIP 路径；默认 releases/NEXUS-V10-<version>.zip")
    ap.add_argument("--version", default="", help="覆盖版本号（默认读取 v8/sw.js）")
    ap.add_argument("--force", action="store_true", help="允许覆盖已存在的 ZIP")
    ap.add_argument("--check", default="", help="只校验指定 ZIP，不构建")
    ap.add_argument("--suggest-version", action="store_true", help="打印下一个建议版本号后退出")
    args = ap.parse_args()

    if args.check:
        sys.exit(cmd_check(Path(args.check)))

    source = Path(args.source).resolve()
    if not (source / "index.html").is_file():
        sys.exit(f"[ERR] 源目录不像 v8 站点（缺 index.html）：{source}")
    try:
        source_version = read_version(source / "sw.js")
    except Exception as exc:  # noqa: BLE001
        sys.exit(f"[ERR] {exc}")

    if args.suggest_version:
        print(next_version(source_version))
        return

    version = args.version or source_version
    if not VERSION_RE.match(version):
        sys.exit(f"[ERR] 版本号格式不对：{version}（应为 YYYYMMDD + 一个小写字母，如 20261114a）")

    out_zip = Path(args.out) if args.out else DEFAULT_OUT_DIR / f"NEXUS-V10-{version}.zip"
    out_zip = out_zip.resolve()
    if source in out_zip.parents:
        sys.exit("[ERR] 输出路径不能位于源目录内，避免污染 v8/")
    if out_zip.exists() and not args.force:
        sys.exit(f"[ERR] 目标已存在，拒绝覆盖：{out_zip}\n      如需覆盖请加 --force，或换一个 --out")

    print(f"源目录：{source}")
    print(f"版本号：{version}（sw.js 中为 {source_version}）")
    print(f"输出包：{out_zip}")

    staging_parent = tempfile.mkdtemp(prefix="nexus-v8-build-")
    staging = Path(staging_parent) / "pkg"
    try:
        print("\n[1/5] 复制源文件到临时构建目录（自动排除备份/中间产物）...")
        staging.mkdir(parents=True)
        copied = 0
        for rel in iter_source_files(source):
            dest = staging / rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source / rel, dest)
            copied += 1
        print(f"      已复制 {copied} 个文件")

        print("[2/5] 统一版本号（HTML ?v= 与 sw.js VERSION）...")
        changed = stamp_version(staging, version)
        print(f"      更新 {len(changed)} 个文件")

        print("[3/5] 构建前校验...")
        errors, warnings, info = verify_tree(staging)
        print_result(errors, warnings, info, "构建目录校验")
        if errors:
            print("\n构建中止：先修复以上问题，再重新打包。")
            sys.exit(2)

        print("[4/5] 生成 ZIP（根目录直接是 index.html）...")
        files = build_zip(staging, out_zip)
        print(f"      写入 {len(files)} 个文件，{out_zip.stat().st_size / 1024:.1f} KB")

        print("[5/5] 重新打开 ZIP 复验...")
        zip_errors = zip_root_ok(out_zip)
        with tempfile.TemporaryDirectory(prefix="nexus-v8-verify-") as tmp:
            with zipfile.ZipFile(out_zip) as zf:
                zf.extractall(tmp)
            tree_errors, tree_warnings, tree_info = verify_tree(Path(tmp))
        all_errors = zip_errors + tree_errors
        all_warnings = warnings + tree_warnings
        print_result(all_errors, all_warnings, info + tree_info, "ZIP 复验")
        if all_errors:
            out_zip.unlink(missing_ok=True)
            print("\n复验失败，已删除问题包。")
            sys.exit(2)

        manifest_path, manifest = write_manifest(out_zip, staging, version, files, source)
        print(f"\n完成：{out_zip}")
        print(f"清单：{manifest_path}")
        print(f"SHA256：{manifest['zipSha256']}")
        print(f"文件数：{manifest['fileCount']}  压缩包：{manifest['zipBytes'] / 1024:.1f} KB")
        print("\n说明：ZIP 仅作本地归档与校验；正式上线请运行 scripts\\deploy\\publish-site.ps1 自动推送部署，不再手动拖 Netlify Drop。")
    finally:
        shutil.rmtree(staging_parent, ignore_errors=True)


def next_version(current: str) -> str:
    today = datetime.now().strftime("%Y%m%d")
    if current.startswith(today) and VERSION_RE.match(current):
        letter = current[-1]
        return today + ("a" if letter == "z" else chr(ord(letter) + 1))
    return today + "a"


if __name__ == "__main__":
    main()
