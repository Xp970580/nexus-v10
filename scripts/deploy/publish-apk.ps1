# 手机象棋支招器 · 一条命令发布新版 APK（GitHub Releases + 站点自动部署）
# 流程：读取 APK 版本 → 生成 GitHub Release 资产（APK + version.json）→ 上传到 GitHub Releases（留档）
#       → 更新站点 v8/downloads/xiangqi/version.json 指向本站 CDN 固定地址与 xq.html 兜底 → 推送触发 Netlify 构建
#       → Netlify 构建时由 fetch-apk.mjs 自动从 GitHub Release 拉取最新 APK 到站内并校验大小/SHA-256
#
# 用法：
#   pwsh -NoProfile -File scripts\deploy\publish-apk.ps1 -ApkPath "D:\学习\学习\手机象棋支招器\象棋支招器-v0.4.2.apk" -Notes "这一版改了什么"
#   -PrepareOnly 只在本地生成/更新更新源，不上传 GitHub、不提交推送
#   -NoPush 上传 GitHub Release 并更新本地更新源，但不 git push 网站
#   -SkipBump 不改站点版本戳
#
# 依赖：GitHub CLI（gh）已登录，或设置 GH_TOKEN；脚本优先查找 tools\gh\bin\gh.exe。
param(
  [Parameter(Mandatory = $true)][string]$ApkPath,
  [string]$LiteApkPath = '',
  [string]$Notes = '',
  [switch]$PrepareOnly,
  [switch]$NoPush,
  [switch]$SkipBump
)
$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
if (-not (Test-Path -LiteralPath $ApkPath)) { throw "找不到 APK：$ApkPath" }
$ApkPath = (Resolve-Path -LiteralPath $ApkPath).Path
$ExpectedPackage = 'com.jiahao.xiangqi'
$Repo = 'Xp970580/nexus-v10'
$LatestApkUrl = 'https://likui-god.netlify.app/downloads/xiangqi/xiangqi-helper.apk'
$LatestLiteApkUrl = 'https://likui-god.netlify.app/downloads/xiangqi/xiangqi-helper-lite.apk'

function Find-Gh {
  $envToken = if ($env:GH_TOKEN) { $env:GH_TOKEN } elseif ($env:GITHUB_TOKEN) { $env:GITHUB_TOKEN } else { '' }
  $candidates = @(
    (Join-Path $Root 'tools\gh\bin\gh.exe'),
    (Join-Path $Root 'tools\gh\gh.exe')
  ) + @((Get-Command gh -ErrorAction SilentlyContinue | ForEach-Object Source))
  foreach ($c in $candidates) { if ($c -and (Test-Path -LiteralPath $c)) { return $c } }
  if ($envToken) { return 'gh' }
  return $null
}

# 1) 从 APK 本身读取包名/版本（不依赖文件名）
$aaptCandidates = @(
  'D:\xiangqi-helper\.toolchain\android-sdk\build-tools\34.0.0\aapt2.exe'
) + @(Get-ChildItem 'D:\xiangqi-helper\.toolchain\android-sdk\build-tools' -Recurse -Filter aapt2.exe -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | ForEach-Object FullName)
$aapt = $aaptCandidates | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
if (-not $aapt) { throw '找不到 aapt2.exe，无法读取 APK 版本信息' }
$badging = (& $aapt dump badging $ApkPath 2>&1 | Select-Object -First 1 | Out-String).Trim()
if ($badging -notmatch "package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'") { throw "无法解析 APK 版本信息：$badging" }
$pkg, $codeText, $ver = $Matches[1], $Matches[2], $Matches[3]
if ($pkg -ne $ExpectedPackage) { throw "APK 包名不对：$pkg（应为 $ExpectedPackage）" }
$versionCode = [int]$codeText
$size = (Get-Item -LiteralPath $ApkPath).Length
$sha = (Get-FileHash -LiteralPath $ApkPath -Algorithm SHA256).Hash.ToLowerInvariant()
Write-Output "完整 APK：$pkg v$ver ($versionCode)，$([math]::Round($size / 1MB, 2)) MB，SHA-256=$sha"

# 1b) 可选精简更新包（不含 NNUE 模型，供 App 内更新快速下载）；版本必须与完整包一致
$hasLite = -not [string]::IsNullOrWhiteSpace($LiteApkPath)
$liteSize = $size
$liteSha = $sha
if ($hasLite) {
  if (-not (Test-Path -LiteralPath $LiteApkPath)) { throw "找不到精简更新包：$LiteApkPath" }
  $LiteApkPath = (Resolve-Path -LiteralPath $LiteApkPath).Path
  $liteBadging = (& $aapt dump badging $LiteApkPath 2>&1 | Select-Object -First 1 | Out-String).Trim()
  if ($liteBadging -notmatch "package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'") { throw "无法解析精简更新包版本信息：$liteBadging" }
  $litePkg, $liteCodeText, $liteVer = $Matches[1], $Matches[2], $Matches[3]
  if ($litePkg -ne $ExpectedPackage) { throw "精简更新包包名不对：$litePkg（应为 $ExpectedPackage）" }
  if ([int]$liteCodeText -ne $versionCode -or $liteVer -ne $ver) {
    throw "精简更新包版本与完整包不一致：$liteVer ($liteCodeText) vs $ver ($versionCode)"
  }
  $liteSize = (Get-Item -LiteralPath $LiteApkPath).Length
  $liteSha = (Get-FileHash -LiteralPath $LiteApkPath -Algorithm SHA256).Hash.ToLowerInvariant()
  Write-Output "精简更新包：$litePkg v$liteVer ($liteCodeText)，$([math]::Round($liteSize / 1MB, 2)) MB，SHA-256=$liteSha"
}

# 2) 准备 GitHub Release 资产（本地暂存，release/ 已被 .gitignore 忽略）
if (-not $Notes) {
  $oldNotes = ''
  $oldJsonPath = Join-Path $Root 'v8\downloads\xiangqi\version.json'
  if (Test-Path -LiteralPath $oldJsonPath) { try { $oldNotes = (Get-Content -LiteralPath $oldJsonPath -Raw -Encoding UTF8 | ConvertFrom-Json).notes } catch {} }
  $Notes = if ($oldNotes) { $oldNotes } else { "v$ver 更新" }
}
$releaseDir = Join-Path $Root "releases\github\v$ver"
New-Item -ItemType Directory -Path $releaseDir -Force | Out-Null
$apkAsset = Join-Path $releaseDir 'xiangqi-helper.apk'
$liteApkAsset = Join-Path $releaseDir 'xiangqi-helper-lite.apk'
$manifestAsset = Join-Path $releaseDir 'version.json'
$notesAsset = Join-Path $releaseDir 'release-notes.md'
if (-not $PrepareOnly) {
  Copy-Item -LiteralPath $ApkPath -Destination $apkAsset -Force
  if ($hasLite) { Copy-Item -LiteralPath $LiteApkPath -Destination $liteApkAsset -Force }
}

# 旧版 App（<=v0.5.5）只认识 apkUrl/size/sha256：有精简包时指向精简包，保证 App 内更新下载小包；
# 网页端下载完整包，使用 fullApkUrl/fullSize/fullSha256；没有精简包时全部指向完整包。
$manifest = [ordered]@{
  app = 'xiangqi-helper'
  packageName = $pkg
  versionCode = $versionCode
  versionName = $ver
  apkUrl = if ($hasLite) { $LatestLiteApkUrl } else { $LatestApkUrl }
  sha256 = if ($hasLite) { $liteSha } else { $sha }
  size = if ($hasLite) { $liteSize } else { $size }
  fullApkUrl = $LatestApkUrl
  fullSha256 = $sha
  fullSize = $size
  publishedAt = (Get-Date -Format 'yyyy-MM-dd')
  pageUrl = 'https://likui-god.netlify.app/xq.html'
  notes = $Notes
}
$manifestJson = $manifest | ConvertTo-Json -Depth 6
[IO.File]::WriteAllText($manifestAsset, $manifestJson, [Text.UTF8Encoding]::new($false))
[IO.File]::WriteAllText($notesAsset, $Notes, [Text.UTF8Encoding]::new($false))

# 3) 更新站点更新清单（指向本站 CDN 固定地址；Netlify 构建会自动同步 APK，不再使用分片）
$downloads = Join-Path $Root 'v8\downloads\xiangqi'
if (-not (Test-Path -LiteralPath $downloads)) { throw "缺少站点目录：$downloads" }
[IO.File]::WriteAllText((Join-Path $downloads 'version.json'), $manifestJson, [Text.UTF8Encoding]::new($false))

# 4) 同步更新页静态兜底（页面在线时仍以实时 version.json 为准）
$xqJsPath = Join-Path $Root 'v8\assets\xq.js'
$xqJs = Get-Content -LiteralPath $xqJsPath -Raw -Encoding UTF8
$xqJs = [regex]::Replace($xqJs, "var FALLBACK_VERSION = '[^']+'", "var FALLBACK_VERSION = '$ver'")
$xqJs = [regex]::Replace($xqJs, "var FALLBACK_APK_URL = '[^']+'", "var FALLBACK_APK_URL = '$LatestApkUrl'")
$xqJs = [regex]::Replace($xqJs, 'size: \d+', "size: $size")
[IO.File]::WriteAllText($xqJsPath, $xqJs, [Text.UTF8Encoding]::new($false))

$xqHtmlPath = Join-Path $Root 'v8\xq.html'
$html = Get-Content -LiteralPath $xqHtmlPath -Raw -Encoding UTF8
$escNotes = [Net.WebUtility]::HtmlEncode($Notes)
$html = [regex]::Replace($html, '(<span id="xqVersion">)[^<]*(</span>)', "`${1}$ver`${2}")
$html = [regex]::Replace($html, '(<span id="xqDate">)[^<]*(</span>)', "`${1}$(Get-Date -Format yyyy-MM-dd)`${2}")
$html = [regex]::Replace($html, '(<p class="xq-lead" id="xqNotes">)[^<]*(</p>)', "`${1}$escNotes`${2}")
$html = [regex]::Replace($html, '(<dd id="xqCode">)[^<]*(</dd>)', "`${1}$versionCode`${2}")
$html = [regex]::Replace($html, '(<dd id="xqSize">)[^<]*(</dd>)', "`${1}$($size.ToString('N0')) 字节`${2}")
$html = [regex]::Replace($html, '(<dd><code class="xq-hash" id="xqHash">)[^<]*(</code></dd>)', "`${1}$sha`${2}")
$mb = [math]::Round($size / 1MB, 1)
$html = [regex]::Replace($html, '(<button type="button" class="xq-btn xq-btn-primary" id="xqDownload">)[^<]*(</button>)', "`${1}下载 APK（约 $mb MB）`${2}")
[IO.File]::WriteAllText($xqHtmlPath, $html, [Text.UTF8Encoding]::new($false))

if ($PrepareOnly) {
  Write-Output "PrepareOnly：已生成本地发布资产（$releaseDir）并更新站点更新源，未上传 GitHub、未提交推送。"
  exit 0
}

# 5) 上传到 GitHub Releases（APK + version.json 两个资产）
$gh = Find-Gh
if (-not $gh) { throw "未找到已登录的 GitHub CLI（gh）。请把 gh.exe 放到 tools\gh\bin\gh.exe，或设置 GH_TOKEN 后重试；也可以先加 -PrepareOnly 只准备本地文件。" }
$tag = "v$ver"
$releaseTitle = "手机象棋支招器 v$ver"
& $gh auth status --hostname github.com *> $null
if ($LASTEXITCODE -ne 0) { throw 'GitHub CLI 尚未登录。请运行 gh auth login（或设置 GH_TOKEN）后重试。' }
& $gh release view $tag --repo $Repo *> $null
$releaseExists = ($LASTEXITCODE -eq 0)
$uploadAssets = @($apkAsset, $manifestAsset)
if ($hasLite) { $uploadAssets += $liteApkAsset }
if ($releaseExists) {
  Write-Output "Release $tag 已存在，覆盖上传 APK 与 version.json…"
  & $gh release upload $tag @uploadAssets --repo $Repo --clobber
} else {
  Write-Output "创建 GitHub Release $tag 并上传 APK 与 version.json…"
  & $gh release create $tag @uploadAssets --repo $Repo --title $releaseTitle --notes-file $notesAsset
}
if ($LASTEXITCODE -ne 0) { throw 'GitHub Release 上传失败' }

# 6) 提交并推送站点更新清单，触发 Netlify 自动部署
if (-not $NoPush) {
  $args2 = @('-NoProfile', '-File', (Join-Path $Root 'scripts\deploy\publish-site.ps1'), '-Message', "发布手机象棋支招器 v$ver")
  if (-not $SkipBump) { $args2 += '-Bump' }
  & pwsh @args2
  if ($LASTEXITCODE -ne 0) { throw '站点发布失败（GitHub Release 已上传；本地更新源已生成，可修复后重跑 publish-site.ps1）' }
} else {
  Write-Output 'NoPush：GitHub Release 已上传、本地更新源已更新，未推送网站。'
}
