#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""生成 sitemap.xml（以及可选写入 robots.txt 的 Sitemap 行）。

为什么不在仓库里放一份固定 sitemap：
    站点尚未部署、正式域名还没定（Netlify 无凭据/域名）。sitemap 里的 <loc> 必须是绝对地址，
    随便写个 example.com 等于给搜索引擎递假情报。所以做成"部署前用真实域名跑一次"的脚本。

用法：
    python scripts/build/build_sitemap.py --base https://你的域名
    python scripts/build/build_sitemap.py --base https://你的域名 --write-robots

规则：
    - 收录 v8/ 下所有 .html，排除以下划线开头的模板、404.html、offline.html；
    - 排除带 robots=noindex 的页面（目前是 xuanji/ 子应用），以及 xuanji/ 目录整体；
    - lastmod 用文件修改日期；priority 首页 1.0、一级页 0.8、tools/ 与二级页 0.6；
    - 只写 sitemap.xml（和可选的 robots.txt 一行），不碰页面本身。
"""
import argparse
import io
import os
import re
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
V8 = os.path.join(ROOT, 'v8')

EXCLUDE_FILES = {'404.html', 'offline.html'}
EXCLUDE_DIRS = {'xuanji', 'node_modules'}


def is_noindex(path):
    try:
        head = io.open(path, encoding='utf-8', errors='ignore').read(4000)
    except OSError:
        return False
    m = re.search(r'<meta\s+name="robots"\s+content="([^"]*)"', head, re.I)
    return bool(m and 'noindex' in m.group(1).lower())


def collect():
    out = []
    for dirpath, dirnames, filenames in os.walk(V8):
        dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS and not d.startswith('.')]
        for f in filenames:
            if not f.endswith('.html') or f.startswith('_') or f in EXCLUDE_FILES:
                continue
            full = os.path.join(dirpath, f)
            rel = os.path.relpath(full, V8).replace('\\', '/')
            if is_noindex(full):
                continue
            out.append((rel, full))
    out.sort()
    return out


def priority(rel):
    if rel == 'index.html':
        return '1.0'
    depth = rel.count('/')
    if depth == 0:
        return '0.8'
    return '0.6'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', required=True, help='站点根地址，例如 https://nexus.example.com')
    ap.add_argument('--write-robots', action='store_true', help='同时把 Sitemap: 一行写进 robots.txt')
    ap.add_argument('--out', default=os.path.join(V8, 'sitemap.xml'))
    args = ap.parse_args()

    base = args.base.rstrip('/')
    if not re.match(r'^https?://[^/]+', base):
        sys.exit('--base 必须是 http(s):// 开头的绝对地址')

    items = collect()
    if not items:
        sys.exit('没有找到可收录页面')

    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for rel, full in items:
        loc = base + '/' + ('' if rel == 'index.html' else rel)
        lastmod = time.strftime('%Y-%m-%d', time.localtime(os.path.getmtime(full)))
        lines.append('  <url>')
        lines.append('    <loc>%s</loc>' % loc)
        lines.append('    <lastmod>%s</lastmod>' % lastmod)
        lines.append('    <priority>%s</priority>' % priority(rel))
        lines.append('  </url>')
    lines.append('</urlset>')
    io.open(args.out, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
    print('sitemap 写入 %s，收录 %d 页（跳过 noindex / 404 / offline）' % (args.out, len(items)))

    if args.write_robots:
        rp = os.path.join(V8, 'robots.txt')
        raw = io.open(rp, encoding='utf-8').read() if os.path.exists(rp) else ''
        raw = re.sub(r'(?m)^Sitemap:.*\n?', '', raw).rstrip() + '\n'
        if 'Sitemap:' not in raw:
            raw += 'Sitemap: %s/sitemap.xml\n' % base
        io.open(rp, 'w', encoding='utf-8', newline='\n').write(raw)
        print('robots.txt 已指向 %s/sitemap.xml' % base)


if __name__ == '__main__':
    main()
