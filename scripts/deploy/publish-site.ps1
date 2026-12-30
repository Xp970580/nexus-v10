# NEXUS 站点自动发布（GitHub → Netlify）
# 流程：统一版本戳 → 本地校验/归档 → git commit → git push origin main → Netlify 自动构建 → 线上版本复验
#
# 用法：
#   pwsh -NoProfile -File scripts\deploy\publish-site.ps1 -Bump -Message "改了什么"
#   pwsh -NoProfile -File scripts\deploy\publish-site.ps1 -Version 20261230e -Message "改了什么"
#   pwsh -NoProfile -File scripts\deploy\publish-site.ps1 -NoDeploy -SkipArchive   # 只本地整理版本戳，不提交不推送
#
# 说明：不再使用本机 Netlify CLI 上传，也不再手动拖 ZIP。推送到 main 后由 Netlify 的 GitHub 集成自动部署。
param(
  [string]$Version = '',
  [switch]$Bump,
  [string]$Message = '',
  [switch]$SkipArchive,
  [switch]$NoDeploy
)
$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Set-Location $Root
$Branch = 'main'
$Remote = 'origin'
$SiteUrl = 'https://likui-god.netlify.app'
$VerFile = Join-Path $Root 'v8\assets\version.js'
$Git = (Get-Command git -ErrorAction Stop).Source
$Node = (Get-Command node -ErrorAction Stop).Source

function Get-SiteVersion {
  $t = Get-Content -LiteralPath $VerFile -Raw -Encoding UTF8
  $m = [regex]::Match($t, "NEXUS_VERSION\s*=\s*'([^']+)'")
  if (-not $m.Success) { throw 'v8/assets/version.js 未找到 NEXUS_VERSION' }
  return $m.Groups[1].Value
}
function Get-NextVersion([string]$cur) {
  $today = Get-Date -Format 'yyyyMMdd'
  if ($cur -match "^$today([a-z])$") {
    $c = [char]([int][char]$Matches[1] + 1)
    if ($c -le 'z') { return "$today$c" }
  }
  return "${today}a"
}

# 确认仓库、分支、远端都正确
$top = (& $Git rev-parse --show-toplevel 2>$null | Out-String).Trim()
if ($LASTEXITCODE -ne 0 -or (Resolve-Path $top).Path -ne $Root) { throw "当前目录不是 NEXUS Git 仓库根目录：$Root" }
$curBranch = (& $Git rev-parse --abbrev-ref HEAD).Trim()
if ($curBranch -ne $Branch) { throw "当前在分支 $curBranch，自动部署只允许 $Branch；请先切换。" }
$remoteUrl = (& $Git remote get-url $Remote 2>$null | Out-String).Trim()
if ($LASTEXITCODE -ne 0 -or -not $remoteUrl) { throw "未配置 Git 远端 $Remote" }

$cur = Get-SiteVersion
if ($Bump -and -not $Version) { $Version = Get-NextVersion $cur }
if ($Version) {
  if ($Version -notmatch '^\d{8}[a-z]$') { throw "版本号格式应为 YYYYMMDDx：$Version" }
  $t = Get-Content -LiteralPath $VerFile -Raw -Encoding UTF8
  $t2 = [regex]::Replace($t, "(NEXUS_VERSION\s*=\s*')[^']+(')", "`${1}$Version`${2}", 1)
  [IO.File]::WriteAllText($VerFile, $t2, [Text.UTF8Encoding]::new($false))
  $cur = $Version
  Write-Output "版本号：$cur"
}

Write-Output '[1/4] 统一 HTML/SW 版本戳并检查版本一致性…'
& pwsh -NoProfile -File (Join-Path $Root 'tools\stamp-version.ps1')
if ($LASTEXITCODE -ne 0) { throw 'stamp-version.ps1 失败' }
& pwsh -NoProfile -File (Join-Path $Root 'tools\version-check.ps1')
if ($LASTEXITCODE -ne 0) { throw 'version-check.ps1 失败' }

if (-not $SkipArchive) {
  Write-Output '[2/4] 构建并校验发布包（ZIP 仅作本地归档，不再上传或拖拽）…'
  & python (Join-Path $Root 'scripts\build\build_release.py') --version $cur --force
  if ($LASTEXITCODE -ne 0) { throw 'build_release.py 校验失败，已中止发布' }
}
else { Write-Output '[2/4] 已跳过归档 ZIP 构建' }

if ($NoDeploy) { Write-Output "本地检查通过：$cur（NoDeploy，不提交、不推送）"; exit 0 }

Write-Output "[3/4] 提交并推送 $Branch，触发 Netlify 自动部署…"
& $Git add -A -- v8 netlify.toml
if ($LASTEXITCODE -ne 0) { throw 'git add 失败' }
& $Git diff --cached --quiet
if ($LASTEXITCODE -eq 0) { throw '没有可提交的站点改动（v8 / netlify.toml）；如只改版本号请确认版本号有变化。' }
$msg = if ($Message) { $Message } else { "NEXUS V10 $cur 自动发布" }
& $Git commit -m $msg
if ($LASTEXITCODE -ne 0) { throw 'git commit 失败' }
$commit = (& $Git rev-parse --short HEAD).Trim()
$pushed = $false
for ($i = 1; $i -le 3; $i++) {
  & $Git push $Remote $Branch
  if ($LASTEXITCODE -eq 0) { $pushed = $true; break }
  Write-Output "git push 第 $i 次失败，稍后重试…"
  Start-Sleep -Seconds 4
}
if (-not $pushed) { throw 'git push 失败；本地提交已保留，可稍后手动 git push origin main' }
Write-Output "已推送 commit $commit 到 $Remote/$Branch"

Write-Output '[4/4] 等待 Netlify 自动构建并复验线上版本…'
$ok = $false
$lastErr = ''
for ($i = 1; $i -le 48; $i++) {
  Start-Sleep -Seconds 5
  try {
    $stamp = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    $r = Invoke-WebRequest -Uri "$SiteUrl/assets/version.js?t=$stamp" -UseBasicParsing -TimeoutSec 20
    $h = Invoke-WebRequest -Uri "$SiteUrl/xq.html?t=$stamp" -UseBasicParsing -TimeoutSec 20
    $m = Invoke-WebRequest -Uri "$SiteUrl/downloads/xiangqi/version.json?t=$stamp" -UseBasicParsing -TimeoutSec 20
    $mj = $m.Content | ConvertFrom-Json
    if ($r.Content -match [regex]::Escape("NEXUS_VERSION = '$cur'") -and $h.Content -match [regex]::Escape("?v=$cur") -and $m.StatusCode -eq 200) {
      # 用 curl -I 只取响应头，避免 Invoke-WebRequest 对大文件 HEAD 异常耗时
      $fullSize = if ($mj.fullSize) { [int64]$mj.fullSize } else { [int64]$mj.size }
      $headText = (& curl.exe -sS -I --max-time 20 "$SiteUrl/downloads/xiangqi/xiangqi-helper.apk" 2>&1 | Out-String)
      $statusMatch = [regex]::Match($headText, '(?m)^HTTP/\S+\s+(\d+)')
      $lenMatch = [regex]::Match($headText, '(?im)^Content-Length:\s*(\d+)')
      $apkLen = if ($lenMatch.Success) { [int64]$lenMatch.Groups[1].Value } else { -1 }
      $fullReady = ($statusMatch.Success -and [int]$statusMatch.Groups[1].Value -eq 200 -and $apkLen -eq $fullSize)
      # 双包清单：额外确认精简更新包也已同步到站内
      $liteReady = $true
      $liteErr = ''
      if ($fullReady -and $mj.fullSize) {
        $liteHead = (& curl.exe -sS -I --max-time 20 "$SiteUrl/downloads/xiangqi/xiangqi-helper-lite.apk" 2>&1 | Out-String)
        $liteStatus = [regex]::Match($liteHead, '(?m)^HTTP/\S+\s+(\d+)')
        $liteLenMatch = [regex]::Match($liteHead, '(?im)^Content-Length:\s*(\d+)')
        $liteLen = if ($liteLenMatch.Success) { [int64]$liteLenMatch.Groups[1].Value } else { -1 }
        $liteReady = ($liteStatus.Success -and [int]$liteStatus.Groups[1].Value -eq 200 -and $liteLen -eq [int64]$mj.size)
        if (-not $liteReady) { $liteErr = "；精简更新包未就绪：HTTP=$($liteStatus.Groups[1].Value)，Content-Length=$liteLen，期望=$($mj.size)" }
      }
      if ($fullReady -and $liteReady) { $ok = $true; $manifest = $mj; break }
      $lastErr = "APK 尚未就绪：HTTP=$($statusMatch.Groups[1].Value)，Content-Length=$apkLen，期望=$fullSize$liteErr"
    }
  } catch { $lastErr = $_.Exception.Message }
}
if (-not $ok) { throw "推送成功，但 $SiteUrl 尚未出现版本 $cur 或站内 APK 未就绪（请到 Netlify 项目 likui-god 的 Deploys 查看构建日志；$lastErr）" }
Write-Output "PASS 自动部署已生效：站点版本 $cur；APK v$($manifest.versionName) / versionCode $($manifest.versionCode)"
Write-Output "线上首页：$SiteUrl/   更新页：$SiteUrl/xq.html"
