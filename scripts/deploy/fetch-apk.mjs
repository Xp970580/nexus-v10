// Netlify 构建时执行：从 GitHub Release 拉取最新 APK 到站点静态目录，供手机从 Netlify CDN 下载。
// 拉取后严格按 v8/downloads/xiangqi/version.json 的 size / sha256 校验，不合格直接让构建失败。
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readFile, rename, rm, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const downloadsDir = path.join(root, 'v8', 'downloads', 'xiangqi');
const manifestPath = path.join(downloadsDir, 'version.json');
const destPath = path.join(downloadsDir, 'xiangqi-helper.apk');
const tmpPath = destPath + '.tmp';
const repo = process.env.GITHUB_REPOSITORY || 'Xp970580/nexus-v10';
const sourceUrl = process.env.NEXUS_APK_SOURCE || `https://github.com/${repo}/releases/latest/download/xiangqi-helper.apk`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function sha256File(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
if (!Number.isFinite(Number(manifest.size)) || typeof manifest.sha256 !== 'string' || manifest.sha256.length !== 64) {
  throw new Error('[fetch-apk] version.json 缺少有效的 size / sha256');
}
const expectedSize = Number(manifest.size);
const expectedSha = manifest.sha256.toLowerCase();
await mkdir(downloadsDir, { recursive: true });

const maxAttempts = 3;
for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
  try {
    console.log(`[fetch-apk] 下载 ${sourceUrl}（第 ${attempt}/${maxAttempts} 次）`);
    const res = await fetch(sourceUrl, {
      redirect: 'follow',
      headers: { 'User-Agent': 'NEXUS-Netlify-Build/1.0' },
    });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
    await rm(tmpPath, { force: true });
    await pipeline(Readable.fromWeb(res.body), createWriteStream(tmpPath));
    const info = await stat(tmpPath);
    if (info.size !== expectedSize) {
      throw new Error(`大小不符：下载 ${info.size} 字节，清单 ${expectedSize} 字节`);
    }
    const actualSha = await sha256File(tmpPath);
    if (actualSha !== expectedSha) {
      throw new Error(`SHA-256 不符：下载 ${actualSha}，清单 ${expectedSha}`);
    }
    await rm(destPath, { force: true });
    await rename(tmpPath, destPath);
    console.log(`[fetch-apk] PASS ${info.size} 字节，SHA-256 ${actualSha}`);
    process.exit(0);
  } catch (err) {
    await rm(tmpPath, { force: true }).catch(() => {});
    console.warn(`[fetch-apk] 第 ${attempt} 次失败：${err?.message || err}`);
    if (attempt === maxAttempts) throw err;
    await sleep(attempt * 2000);
  }
}
