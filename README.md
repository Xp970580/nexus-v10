# NEXUS · 个人 WebOS（V9）

一个本地优先的极客个人门户：情报、资源、工具、AI、玄学与个人中枢。
纯 HTML / CSS / 原生 JavaScript，无框架、无构建步骤、可直接静态托管。
当前版本：`20261210x`（六项真缺陷修复（含 RUN-23 非法日期静默无反馈） + 把 RUN-20 修出来的跳转链接回归也修掉；68 个套件登记，全量 69 RUN；发布包 117 文件 / 810,338 B / SHA256 `504acda5f82710bba16c933556f25f3101353843ed200e7808b98a87f1d110bc`）。上一版 `20261210t`：页首单跳转链接 + 键盘全流程门禁。

## 目录结构

```text
网站/
├─ README.md               本说明
├─ index.html              部署入口：自动跳转到 v8/index.html
├─ netlify.toml            Netlify 发布目录：v8
├─ releases/
│  └─ NEXUS-V9-20261210x.zip 可直接拖到 Netlify Drop 的整站包
├─ docs/
│  ├─ plans/               功能扩展方案、P0 施工图、统一施工计划
│  ├─ audits/              功能审计、逐条审计表、验收与补漏报告
│  ├─ community-supabase.md 同频广场远程社区建表 / RLS / 验证说明
│  ├─ ai-proxy.md          智谱 AI 服务端代理 / Key 安全 / 部署说明
│  ├─ deploy-checklist.md  上线方式、Key 轮换、Netlify 部署与验收清单
│  └─ README.md            文档索引
├─ scripts/
│  ├─ build/               发布包构建、资源检查与复验脚本
│  ├─ qa/                  全量 QA 唯一入口 run_all.ps1（旧探针已归档）
│  └─ reports/             链接检查结果
├─ archive/                旧版、备份与历次工作目录（不参与部署）
│  ├─ original/            最早的静态工具站与 NEXUS 2/3 旧版
│  ├─ source/              外部接入源的原始单文件存档（xuanji-1.0.0-source.html）
│  ├─ backup-v8-before-gapfix-20261114/
│  ├─ legacy-root-xuanji-20261211/ 根目录旧玄机页（已由跳转页替代）
│  ├─ qa-edge-profiles-2026-12/    旧 Edge 临时配置（可删，重跑 QA 会重建）
│  ├─ qa-legacy-scripts-2026-12/   旧探针脚本与日志
│  ├─ work/release-checks-2026-12/ 发布自检副本
│  ├─ work/2026-11-13/     扩展方案工作目录
│  ├─ work/2026-11-14/     施工图、基础设施、验收工作目录
│  └─ temp-screenshots/
└─ v8/                     当前版本，部署这一层
   ├─ index.html           首页 / Bento 门户
   ├─ news.html            情报雷达
   ├─ resources.html       深渊虫洞 / 公开资源索引
   ├─ tools.html           工具矩阵 + 一键工具链配方
   ├─ capabilities.html     能力中枢（49 张能力卡 / 工作流 / 边界）
   ├─ automation.html       自动化工坊（9 个 PowerShell 配方）
   ├─ filelab.html          文件工坊（图片压缩 / SHA-256）
   ├─ datavault.html        数据保险库（导出 / 导入 / 缓存）
   ├─ workbench.html        文本工作台（多操作一次输入）
   ├─ community.html        同频广场（本机旧数据直达页；默认隐藏，不再作为主入口）
   ├─ timeline.html         我的内容（本机时间线与每周回捞）
   ├─ share.html            只读分享结果页（URL fragment 本地解码，不上传）
   ├─ ai.html               AI 外脑
   ├─ zen.html             电子木鱼 / 抽签 / 本地公屏
   ├─ profile.html         个人中枢 / 等级 / 加密便签 / 本机身份
   ├─ card.html            公开名片（浏览器本地解码，无服务器）
   ├─ about.html
   ├─ privacy.html
   ├─ manifest.webmanifest
   ├─ sw.js
   ├─ assets/              公共样式、脚本、资源索引数据、PWA 图标
   ├─ xuanji/              玄机排盘子应用（index.html + xuanji.css + xuanji.js，19 个术数模块）
   └─ tools/               20 个独立工具页（含 CSV / JSON、Markdown、文本对比、哈希、时区、单位、URL、JWT）；另有文本工作台，共 21 个工具入口
```

## 本地运行

在 `v8/` 目录启动任意静态服务器：

```powershell
cd "D:\学习\问卷星\网站\v8"
python -m http.server 8765
```

然后打开 <http://127.0.0.1:8765/index.html>。

不要只双击 `index.html`：`file://` 下 Service Worker 不会注册，热榜/天气/AI 的跨域请求也会受限。

## 部署（已切换为自动部署）

正式站：<https://likui-god.netlify.app/>。`Xp970580/nexus-v10` 的 `main` 分支已通过 GitHub App 连接 Netlify 项目 `likui-god`，推送到 `main` 后自动构建 `v8/` 并上线；**不再手动拖 ZIP，也不再用本机 Netlify CLI 发布。**

**给 AI 的约定**：详见根目录 `AGENTS.md`。站点改动并通过验收后，默认自动执行：

```powershell
cd 'D:\学习\问卷星\网站'
pwsh -NoProfile -File scripts\deploy\publish-site.ps1 -Bump -Message "这次改了什么"
```

脚本会自动统一版本戳、跑版本检查、归档、提交推送，并轮询线上确认新版本生效。

App 更新页 <https://likui-god.netlify.app/xq.html> 的清单与 GitHub Releases 单文件 APK 联动；出新 APK 用 `scripts\deploy\publish-apk.ps1` 一条命令上传并自动部署，详见 `docs\自动发布与App更新说明.md`。

旧的手动上传站保留在 `https://likui-god-legacy.netlify.app/` 作回滚，不要再作为发布目标。`netlify.toml` 已把发布目录设为 `v8`，函数目录为 `v8/netlify/functions`，不会把 `archive/` 发布出去。

## 已实现

### G1 收口（20261210g）

- **玄机首屏惰性挂载**：`xuanji/index.html` 里 18 个非默认模块的 section 内容封进 `<template data-tpl>`，首次进入该路由才克隆进 DOM（`xuanji.js` 的 `hydrateRoute`）。首屏 DOM 1679 → **522**（−69%）；19 模块、跨模块入互参、直达 `#hash`、离线与 CSP 口径全部保持。
- **首页资源索引按需**：40 KB 的 `resources-data.js` 不再首屏拉取，`#recommendResources` 进入视口前 400px 才加载并渲染 4 张卡。首页解码传输 557.9 → **519.3 KB**，gzip 154.2 → **146.5 KB**。
- **时间线长列表**：`.timeline-item` 加 `content-visibility:auto; contain-intrinsic-size:280px 120px`，离屏卡片跳过布局/绘制。
- **导出隐私**：个人中枢「导出本地数据」默认只含计数与元数据，便签/帖子/草稿正文与事件日志需勾选「导出时包含敏感数据」；数据保险库「全量导出」点击前弹出点名条数的确认框；新增「清除回捞记录」单键入口（不动便签与收藏）。
- **键盘与可访问名称**：More 面板 Esc 关闭后焦点回到 summary 并同步 `aria-expanded`；撤销区改为 `role="status"` live region；Wrapped 弹窗关闭按钮补「关闭回顾」；情报行补 `aria-label`。
- **性能门禁**：新增 `perf-budget.test.js`（平均传输 ≤460 KB、首页 ≤600 KB / DOM ≤500、玄机传输 ≤600 KB 或 DOM ≤700、关键页 DCL ≤250 ms、gzip 五项阈值），接入 `run_all.ps1`，且已验证"能失败"。
- **验证**：`run_all.ps1` 18 个套件全绿（含新增 `xuanji-19`、`a11y-keyboard`、`perf-budget`）；41 页审计 0 问题；发布包 116 文件 / 787.9 KB / SHA256 `7f6ce940…`。

### G1 第一刀（20261210f）

- **导航 7 → 6**：今日 / 内容 / 工具 / 情报 / 玄学 / 我的；能力中枢撤出主航，保留在“更多”、工具页“新工坊”和页脚。“更多”按工作台 / 情报与玄学 / 系统分组，二级页面主航高亮父级。
- **首页回捞优先**：有可回捞内容时，“今天这 3 条”自动排到捕获条之前；空状态仍先显示捕获。
- **可访问性补丁**：时间线 5 个“复制摘要”按钮增加含标题的唯一可访问名称，屏幕阅读器可区分（F-08 关闭）。
- **一条命令 QA**：`scripts/qa/run_all.ps1` 串跑 15 个 Node 套件 + 回滚演练；日志落到 `docs/reports/`。
- **发布门禁**：`build_release.py` 的 `REQUIRED_TOOLS` 补到 20 个，并加入 Gate 0.5 资源与 timeline/home/tools 脚本。
- **验证**：41 页审计 0 问题；6 导航 7 页通过；390px dock 5 项；发布包 116 文件 / 785.5 KB / SHA256 `93cc11de…`。

### V9 能力层（20261210a 全站优化）

- **能力中枢**：49 张能力卡，按工具、AI、自动化、文件、数据、创作、玄学、情报、系统筛选；带 6 条跨页面工作流与能力边界说明。
- **自动化工坊**：9 个 PowerShell 配方，生成带注释、UTF-8 BOM 的可审查脚本；默认只预览，`-Apply` 才执行；浏览器不执行脚本，也不碰微信/QQ。
- **文件工坊**：图片批量压缩、改尺寸、转 WebP/JPEG/PNG；Canvas 本地处理，不上传；任意文件 SHA-256。
- **数据保险库**：NEXUS 本机数据导出/导入、导入预览、自动备份、数据体检、存储估算、PWA 缓存清理、`DELETE` 危险区。
- **AI 工作流**：最近便签总结、今日复盘、工具结果解释、长文行动清单、代码排查、论文提纲；AI 回答可存为便签。
- **全站接线**：6 项主导航与“更多”面板、首页四卡入口、工具页“新工坊”、全局命令面板、页脚、manifest shortcuts、Service Worker 预缓存。
- 验证：41 个 HTML 静态检查 0 问题；41 个 HTML 在严格 CSP 下 1440/390 均无横向溢出、0 控制台错误、每页 1 个 h1；41 页在 320px 与 768px 均 0 横向溢出；40 页可访问名称 0 未命名、暗/浅主题对比度 0 违规；24/24 工具用例、33/33 页面交互；PWA 离线能力中枢 49 卡、20/20 工具页均可用；9 个脚本配方通过 PowerShell 语法解析。

- 全站统一导航、Footer、星空粒子背景、玻璃拟态、Bento 网格、移动端适配。
- 热榜主源 `api.vvhan.com` 与备用源 `api.codelife.cc` 并行竞速，谁先返回有效数据就用谁；codelife 的知乎/B站 hashid 已校正，三个标签可同时取到实时榜；失败时使用缓存或明确标注的演示数据。
- 天气：`get.geojs.io` 取城市 + `wttr.in` 取天气；自动定位城市缓存 6 小时，减少重复外部请求；接口失败时显示“天气暂不可用”，不再用固定的假温度冒充实时天气；可点击天气行手动改城市并保存。
- 情报真实化：金融行情接 `open.er-api.com`（USD/CNY）、`api.gateio.ws`（BTC/USDT）、`api.gold-api.com`（黄金）；极客前沿接 Hacker News Algolia，失败回退 GitHub；节假日接 `timor.tech`。全部保留缓存与失败回退，并标注 LIVE / CACHE / DEMO 来源。
- 首页“最近 / 常用工具”按真实使用记录动态排序；无记录时给出默认工具。
- 21 个本地工具入口：密码、BMI、日期倒数、英寸换算、随机数、JSON、CSV/JSON、Markdown、Cron、Base64、时间戳、颜色、正则测试、二维码生成、文本对比、哈希、时区、单位、URL 编解码、JWT 解码，以及文本工作台。正则测试为本地计算；二维码库从公开 CDN 加载，加载失败会明确提示。文本工作台一次输入可同时做 Base64/URL 编解码、SHA-256、JSON 格式化与字数/行统计。
- AI：本地规则兜底；智谱 GLM 走站内服务端代理（本地 `server/ai_proxy.py`，线上 Netlify Function），浏览器不保存智谱 Key；自定义 OpenAI 兼容接口仍支持 SSE 流式；请求可停止、60 秒超时、失败可重试上一条；HTTPS 页面拒绝 `http://` 混合内容。
- 玄学：WebAudio 合成木鱼、每日一签、本地公屏、阅后即焚倒计时、赛博电台（雨声/咖啡馆/电子脉冲，本地合成）、2048·静室版（键盘 + 触摸）；页面顶部新增「玄机排盘」入口卡。
- 玄机排盘（2.0 接入）：独立子页 `v8/xuanji/index.html`，四柱八字、紫微斗数、六爻、梅花、奇门、大六壬、小六壬、测字、择日、堪舆、姓名、七政、一掌经、称骨、流年、今日运势、前运校验等 19 个模块；零外部依赖，出生信息不出本机。结果区可「存为 NEXUS 便签」，测算历史并入「我的内容」时间线的「玄学」筛选并可深链回原模块。子页使用独立 CSP（`style-src 'self'`、`connect-src 'none'`），带 `noindex`；不占 SW 安装预缓存，在线打开任意 NEXUS 页后由 `core.js` 触发后台补齐，之后可离线冷启动。
- 每日一签首页与玄学页共用同一支签；本地公屏明确标注“只在这台设备上”。
- 个人中枢：8 个等级、14 个成就、连续签到、最近 35 天签到日历、普通便签时间线、AES-GCM + PBKDF2 加密便签。普通便签支持标签、搜索、置顶、编辑和逐条删除，旧版单条便签会自动迁移到列表；选中网页文字、工具结果可进入同一条时间线。普通便签与加密便签分开记录。经验值每日上限 60，按来源写入 `nexus.v8.exp.ledger.<date>`，同一来源默认每天只计一次，避免反复刷木鱼或刷新工具页无限升级。
- 首页七区：今日状态、快速捕获、今日简报、今日状态（天气/节日/时钟/运势）、继续上次、今日推荐、成长条；底部提供站内与全网搜索。全站 `Ctrl+K` 统一搜索页面、工具、资源、便签和热榜，`Ctrl+Shift+K` 打开快速捕获。
- 统一收藏：工具、资源、情报、便签共用 `nexus.v8.favorites`，个人中枢可按类型筛选、打开或移除；资源页旧收藏会自动迁移。
- 工具结果去向：21 个工具入口（含文本工作台）统一提供“复制结果 / 下载文本 / 存入便签 / 收藏工具 / 带着结果问 AI / 存为工具链 / 接力到下一个工具”，并自动保留最近 5 条本机结果与最近输入。
- P1/P2 增量层：`assets/plus.js` + `assets/plus.css`。包含明暗主题、成就进度提示、首页今日简报、首页布局自定义、7/30/90 天每日回顾、随机漫步、全年热力图、月度/年度 Wrapped、Now 卡、情报静音/关注/已读/稍后读、热榜历史与趋势、资源场景筛选/同类替代/什么时候用、失效报告汇总、多源 RSS（代理失败可手动粘贴）、本机请求探测、静室 3 轨混音与专注计时、AI 本地便签问答、工具链接力。失效报告按来源域名分组；Now 卡与 Wrapped 可导出 JSON；每日回顾无便签时给出 3 个可填写的回顾问题；每张增强卡可隐藏并在“首页布局”里恢复。
- 20261210a 增强接线：个人中枢恢复每日回顾、随机漫步、全年热力图、月度/年度 Wrapped、Now、首页布局六类卡片；静室恢复 25/50 分钟专注计时；情报页恢复静音/关注/已读、稍后读、热榜历史与多源 RSS。此前这些模块只在旧外壳运行，V9 页面看不到。
- 20261210a 新工具：CSV / JSON 双向转换（引号、逗号/Tab/分号、表头、对象数组）、Markdown 安全预览（标题、列表、引用、代码块、受限链接；原始 HTML 转义）与五段式 Cron 表达式解析（范围、步长、列表、月份/周缩写、未来 5 次），均为本地处理，已接入工具库、命令面板、能力中枢、工具链和 PWA 预缓存。
- 20261210a PWA：manifest 增加 `share_target`，安装后可从系统分享菜单把文字/链接投递到只读 `share.html`；分享页只从查询串读取并渲染，不写入本机。
- 工具链：`nexus.v8.chains` 保存最近 8 条链路，`nexus.v8.chain.pending` 把当前结果带进下一个工具输入框；`tools.html` 内置五条配方（JSON 清洗链、表格指纹链、文档预览链、安全分享链、文本指纹链），用 `nexus.v8.chain.recipe` 记录进度，工具页会显示“第 N / 总步数”并预选下一步。结果只写本机。
- 全局体验（A4/A5）：页面进入动效、顶部加载进度条、离线提示、统一空/错误状态、骨架屏、`NexusUI`（`skeleton/empty/error/clear/state`）、`prefers-reduced-motion`；移动端底部 dock（首页、情报、工具、创作、我的 + 捕获，首页不显示 dock 以免遮挡捕获动作）、安全区适配、键盘弹起时隐藏 dock 并写 `--vvh`、左侧边缘右滑返回。
- 同频广场（C1/C2）：默认本机模式，帖子、草稿、共鸣、隐藏、清单都只写 `localStorage`；不伪造在线人数或机器人回复。**20261209b 起默认隐藏导航入口、加入 `noindex`，旧数据仍可在 `community.html` 直达查看，不作为主入口。**
- P1.1 本机身份与公开名片：`assets/identity.js` 保存昵称、头像、简介、公开开关和逐条勾选内容；默认全部私密。`card.html` 只把用户主动选择的帖子/工具/收藏编码进链接，浏览器本地解码，不经过服务器；危险协议链接会被过滤。
- P1.2 可执行搜索：`Ctrl+K` 面板的每条结果都能「复制 / 存便签 / 填入当前页」，空面板显示最近 6 条搜索；搜索历史键 `nexus.v8.search.recent`。
- P1.3 社区回访：本机身份署名与头像；远程模式可开启真实回应通知（页面内提醒 + 可选浏览器通知，60 秒轮询，无 WebSocket）；「本周周报」只汇总真实帖子，生成可编辑草稿，不自动发布。
- A/B/C 本轮增量：全站跳过导航、`aria-current`、44px 触控与 16px 表单；工具/工作台结果可打开 `share.html` 只读分享页（URL fragment 不上传，不含 Key、身份、便签原文与 AI 对话）；社区页新增真实本周倒计时与求助/分享/复盘/随便聊聊四类发帖模板，只填表单、不自动发布。
- 事件与统一写入口：`NexusBus` 派发 `exp/capture/favorite/store/tool:used/intel:read`，`NexusStore.write` 同步落盘并去抖广播；新增键统一记录 schema 版本。
- 数据备份：导出默认排除 AI Key、AI 对话、加密便签与远程社区配置；可勾选包含敏感数据（Base64 不是加密）；玄机排盘的 4 个 `xj_*` 键纳入备份与恢复，导入时按 JSON 结构校验；导入只接受已知键与天气/签文/经验账本等前缀，带结构、类型、长度和总量校验，导入前预览覆盖项，失败自动回滚。
- PWA：manifest、192/512 PNG 图标、Service Worker 缓存同源静态资源；新增 404 与离线页；资源采用 stale-while-revalidate，新版本会自动清理旧缓存。
- 质量基线：`plus.css` 不再被 `plus.js` 重复注入；搜索框与动态表单补齐 `aria-label`；`_headers` 增加 `X-Frame-Options`、`Permissions-Policy`，并对带版本参数的 JS/CSS 设置长缓存。
- 搜索：兼容旧 Service Worker 缓存问题，静态资源带版本查询参数；搜索失败时在当前页兜底打开。
- 网盘资料索引已改为“公开资源索引”：89 条官方、开放获取与公开文档入口；支持关键词、分类、来源、状态筛选，详情抽屉，“我的收藏”与 JSON 导出。标记收藏/失效只写入本机 localStorage，不保存文件、不抓取未授权网盘分享，也不公开收录个人转存合集。
- 资源维护：`scripts/build/check_resources.py` 可重跑 89 条链接检查，结果写入 `scripts/reports/link-check-report.json`；被 403/401 或超时拦截的条目在详情里显示“待复验”，不冒充已验证。

## 边界与未实现

以下内容来自产品文档，但当前版本选择不做或改为本地模拟，避免伪造能力：

- 不做真实支付、Pro 会员拦截、激活码收费。
- 不放置微信引流二维码。
- 不做网盘爬虫、盗版影视/电子书聚合；资源页只索引官方、开放获取或合法公开入口，网盘分享链接逐条核验后追加。
- 多源 RSS 为条件实现：情报页可保存最多 6 个自选源，优先通过公共只读代理抓取；代理受 CORS、限流或网络影响失败时，地址会保留，并支持手动粘贴 RSS/Atom XML 解析。不承诺所有第三方源稳定可用。
- 站点可用性只做“本机请求探测”：`no-cors` 读不到 HTTP 状态码，页面只展示请求是否发出、耗时和失败提示，不冒充“站点正常”，也不做服务端拨测。
- 不做多设备同步、账号体系与网页全文归档 / OCR / 文件转码。
- 自动化工坊只生成 PowerShell 脚本，不在浏览器内执行；运行前必须自己审查，默认只预览，确认后才加 `-Apply`。
- 文件工坊当前只处理图片与文件 SHA-256，不做 PDF 合并 / 拆分、视频转码或 OCR。
- `ai.html`、`workbench.html` 等旧页面已在 20261209d 迁移到 V9 外壳；20261210a 继续统一新增页面与增强卡。
- 公开名片不做可撤销的公开主页；链接发出后无法撤回，只能不再分享新链接。名片不包含便签正文、API Key 或加密内容。
- 不做 WebSocket 公屏；玄学页当前仍是明确标注的 localStorage 单机公屏。同频广场的“远程模式”是可选的 Supabase REST 社区，不是实时聊天，也不伪造在线人数。
- 同频广场远程模式需要用户自建 Supabase 表并配置 RLS；未配置时只运行本机模式。公开匿名写入可能被刷，正式开放前建议加 Edge Function 验证码/口令或频率限制。
- 不做浏览器端 AI 抠图。
- 不做 AI 每日 5 次强制限制。
- 不伪造广告位。

## 安全说明

- 不硬编码任何 API Key 或代理地址。
- 智谱模式：Key 只存在 `server/.env.local`（本机）或 Netlify 环境变量（线上）；浏览器请求 `/api/ai`，不发送 `Authorization`，智谱模式下 `localStorage` 不保存 Key。
- 自定义 AI 接口：密钥只由用户填入，以 Base64 写入 `localStorage`；Base64 只是混淆，**不是加密**。
- 上线前请轮换曾在聊天/截图里出现过的 Key，只把新 Key 填进部署环境变量。
- 导出备份默认排除 AI Key、AI 对话、加密便签与远程社区配置；需要完整备份时必须手动勾选“包含敏感数据”。身份、普通社区帖子、草稿、搜索历史等会在默认导出中保留，便于换机迁移。
- 外部链接统一经过 `http/https` 校验后才打开。
- 热榜/天气/金融依赖第三方公开 API，可能限流、跨域或停服；失败时页面会显示缓存或明确标注的演示数据。
- 静态资源带版本查询参数，Service Worker 使用 stale-while-revalidate；部署更新后不必手动清缓存，旧缓存会被新版本清理。



