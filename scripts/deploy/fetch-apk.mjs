// Netlify 构建时执行：从 GitHub Release 拉取 APK 到站点静态目录，供手机下载。
// 双包模式（version.json 含 fullSize/fullSha256）：
//   - xiangqi-helper.apk     完整安装包（含 NNUE 模型，网页新用户下载）
//   - xiangqi-helper-lite.apk 精简更新包（不含 NNUE，App 内更新快速下载）
// 每个包都严格按 version.json 对应大小/SHA-256 校验，不合格直接让构建失败。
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
const repo = process.env.GITHUB_REPOSITORY || 'Xp970580/nexus-v10';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function sha256File(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

function isValidSha(s) {
  return typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);
}

const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
if (!Number.isFinite(Number(manifest.size)) || !isValidSha(String(manifest.sha256 || '').toLowerCase())) {
  throw new Error('[fetch-apk] version.json 缺少有效的 size / sha256');
}
await mkdir(downloadsDir, { recursive: true });

const hasDual = Number.isFinite(Number(manifest.fullSize)) && isValidSha(String(manifest.fullSha256 || '').toLowerCase());
let jobs;
if (hasDual) {
  jobs = [
    {
      label: '完整包',
      sourceUrl: process.env.NEXUS_APK_SOURCE || `https://github.com/${repo}/releases/latest/download/xiangqi-helper.apk`,
      destPath: path.join(downloadsDir, 'xiangqi-helper.apk'),
      expectedSize: Number(manifest.fullSize),
      expectedSha: String(manifest.fullSha256).toLowerCase(),
    },
    {
      label: '精简更新包',
      sourceUrl: process.env.NEXUS_LITE_APK_SOURCE || `https://github.com/${repo}/releases/latest/download/xiangqi-helper-lite.apk`,
      destPath: path.join(downloadsDir, 'xiangqi-helper-lite.apk'),
      expectedSize: Number(manifest.size),
      expectedSha: String(manifest.sha256).toLowerCase(),
    },
  ];
} else {
  jobs = [
    {
      label: 'APK',
      sourceUrl: process.env.NEXUS_APK_SOURCE || `https://github.com/${repo}/releases/latest/download/xiangqi-helper.apk`,
      destPath: path.join(downloadsDir, 'xiangqi-helper.apk'),
      expectedSize: Number(manifest.size),
      expectedSha: String(manifest.sha256).toLowerCase(),
    },
  ];
}

async function fetchVerified(job) {
  const tmpPath = job.destPath + '.tmp';
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      console.log(`[fetch-apk] 下载${job.label} ${job.sourceUrl}（第 ${attempt}/${maxAttempts} 次）`);
      const res = await fetch(job.sourceUrl, {
        redirect: 'follow',
        headers: { 'User-Agent': 'NEXUS-Netlify-Build/1.0' },
      });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      await rm(tmpPath, { force: true });
      await pipeline(Readable.fromWeb(res.body), createWriteStream(tmpPath));
      const info = await stat(tmpPath);
      if (info.size !== job.expectedSize) {
        throw new Error(`大小不符：下载 ${info.size} 字节，清单 ${job.expectedSize} 字节`);
      }
      const actualSha = await sha256File(tmpPath);
      if (actualSha !== job.expectedSha) {
        throw new Error(`SHA-256 不符：下载 ${actualSha}，清单 ${job.expectedSha}`);
      }
      await rm(job.destPath, { force: true });
      await rename(tmpPath, job.destPath);
      console.log(`[fetch-apk] PASS ${job.label} ${info.size} 字节，SHA-256 ${actualSha}`);
      return;
    } catch (err) {
      await rm(tmpPath, { force: true }).catch(() => {});
      console.warn(`[fetch-apk] ${job.label} 第 ${attempt} 次失败：${err?.message || err}`);
      if (attempt === maxAttempts) throw err;
      await sleep(attempt * 2000);
    }
  }
}

for (const job of jobs) {
  await fetchVerified(job);
}
