# AGENTS.md — NEXUS WebOS 自动发布约定

本文件面向以后修改本项目的 AI 代理。用户已授权：**站点改完并验收通过后，默认自动发布上线，不需要再让用户手动拖 ZIP、手动运行 Netlify CLI 或额外确认。**

## 项目事实

- 项目根目录：`D:\学习\问卷星\网站`
- 唯一站点源码目录：`v8/`（只改这里；`archive/`、`releases/` 不手改）
- 正式站：https://likui-god.netlify.app/
- App 更新页：https://likui-god.netlify.app/xq.html
- 当前版本事实源：`v8/assets/version.js` 的 `NEXUS_VERSION`
- GitHub 仓库与生产分支：`Xp970580/nexus-v10` 的 `main`
- Netlify 已通过 GitHub App 连接仓库，推送 `main` 会自动构建发布；不要再用 Netlify Drop / 手动拖 ZIP / 本机 Netlify CLI 发布
- 自动发布详细说明：`docs/自动发布与App更新说明.md`

## 网站/页面改动后的强制流程

1. 只修改 `v8/` 下的站点源码。
2. 按项目原规则做本地检查：版本戳一致性 + 相关 QA（全量入口 `scripts\qa\run_all.ps1`；小改动也要至少跑相关测试并如实报告结果）。
3. 检查通过后，**自动执行**：

```powershell
Set-Location 'D:\学习\问卷星\网站'
pwsh -NoProfile -File scripts\deploy\publish-site.ps1 -Bump -Message "简洁说明这次改了什么"
```

脚本会自动：
- 生成并统一新版本戳（全部 HTML 的 `?v=` 与 `sw.js`）；
- 做版本一致性检查；
- 默认归档发布 ZIP（只本地归档，不再拖拽；赶时间可加 `-SkipArchive`）；
- 只暂存并提交 `v8/` 与 `netlify.toml`，推送到 `origin/main`；
- 轮询线上版本文件与更新清单，线上真的出现新版本才返回 PASS。

4. 只有用户明确说“不要发布 / 只本地预览 / 先别上线”时，才不要提交推送；此时用 `-NoDeploy` 只做本地检查与版本戳。
5. 发布脚本失败时如实报告失败步骤和错误，不要改用 Netlify Drop 或伪造线上成功；修复后重新运行脚本。若 push 成功但线上版本未更新，检查 Netlify 项目 `likui-god` 的 Deploys 构建日志。

## 手机象棋支招器出新 APK 后的强制流程

Android 源码在 `D:\xiangqi-helper`，站点只是更新展示/清单，不要手改 `v8/downloads/xiangqi/version.json` 或重建分片。

新 APK 构建并验证完成后，**自动执行**：

```powershell
Set-Location 'D:\学习\问卷星\网站'
pwsh -NoProfile -File scripts\deploy\publish-apk.ps1 `
  -ApkPath 'D:\学习\学习\手机象棋支招器\象棋支招器-v<新版本>.apk' `
  -Notes "v<新版本> 更新说明"
```

它会从 APK 读取真实包名/版本号/SHA-256，生成并上传 GitHub Release（APK + version.json），把站点更新清单的 `apkUrl` 指向本站 CDN 固定地址 `https://likui-god.netlify.app/downloads/xiangqi/xiangqi-helper.apk`，再调用 `publish-site.ps1 -Bump` 推送；Netlify 构建时由 `scripts/deploy/fetch-apk.mjs` 自动从 GitHub Release 最新版拉取 APK 到站内并校验大小/SHA-256，最终复验线上版本与站内 APK 字节数。GitHub CLI 已在 `tools\gh\bin\gh.exe` 并登录 `Xp970580`。不要用微信文件传输助手发安装包。

## 红线

- 不把密钥、Cookie、账号、病例等敏感信息写进仓库前端；不读取/输出密钥值。
- 不把旧站点 `likui-god-legacy.netlify.app` 当正式发布目标（它只用于回滚）。
- 不删除 `archive/`、`backup/` 或用户已有文件；不重新引入分片 APK 方案。
- 发布前必须确认改的是 `v8/` 当前源而不是旧备份。
