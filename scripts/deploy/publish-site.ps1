# NEXUS 站点自动发布：统一版本戳 → 校验/打包 → 用 Netlify CLI 发布到 likui-god → 上线复验
# 用法：
#   pwsh -NoProfile -File scripts\deploy\publish-site.ps1 -Bump
#   pwsh -NoProfile -File scripts\deploy\publish-site.ps1 -Version 20261230c -Message "改了什么"
#   pwsh -NoProfile -File scripts\deploy\publish-site.ps1 -NoDeploy -SkipArchive   # 只本地整理版本戳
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
$Site = 'likui-god'
$SiteUrl = "https://$Site.netlify.app"
$Node = (Get-Command node -ErrorAction Stop).Source
$Cli = Join-Path $Root 'tools\netlify-cli\node_modules\netlify-cli\bin\run.js'
$VerFile = Join-Path $Root 'v8\assets\version.js'
if (-not (Test-Path -LiteralPath $Cli)) { throw "缺少本地 Netlify CLI：$Cli" }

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
  Write-Output '[2/4] 构建并校验发布包（ZIP 仅作归档，不再手动拖拽）…'
  $zip = Join-Path $Root "releases\NEXUS-V10-$cur.zip"
  & python (Join-Path $Root 'scripts\build\build_release.py') --version $cur --force
  if ($LASTEXITCODE -ne 0) { throw 'build_release.py 校验失败，已中止发布' }
}
else { Write-Output '[2/4] 已跳过归档 ZIP 构建' }

if ($NoDeploy) { Write-Output "本地检查通过：$cur（NoDeploy，不发布）"; exit 0 }

Write-Output "[3/4] 发布到 Netlify 项目 $Site …"
$msg = if ($Message) { $Message } else { "NEXUS V10 $cur 自动发布" }
$outLines = & $Node $Cli deploy --prod --dir v8 --functions v8/netlify/functions --site $Site --no-build --message $msg --json 2>&1
$code = $LASTEXITCODE
$outText = ($outLines | Out-String).Trim()
$logPath = Join-Path $Root "releases\deploy-$Site-$cur.json"
[IO.File]::WriteAllText($logPath, $outText, [Text.UTF8Encoding]::new($false))
if ($code -ne 0) { Write-Output $outText; throw "Netlify 发布失败（退出码 $code），日志：$logPath" }
$start = $outText.IndexOf('{'); $end = $outText.LastIndexOf('}')
if ($start -lt 0 -or $end -le $start) { Write-Output $outText; throw '无法解析 Netlify 发布输出' }
$dep = $outText.Substring($start, $end - $start + 1) | ConvertFrom-Json
Write-Output "deploy_id=$($dep.deploy_id) url=$($dep.deploy_url)"

Write-Output '[4/4] 复验线上版本…'
$ok = $false
for ($i = 1; $i -le 12; $i++) {
  Start-Sleep -Seconds 3
  try {
    $r = Invoke-WebRequest -Uri "$SiteUrl/assets/version.js?t=$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())" -UseBasicParsing -TimeoutSec 20
    $h = Invoke-WebRequest -Uri "$SiteUrl/xq.html?t=$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())" -UseBasicParsing -TimeoutSec 20
    $m = Invoke-WebRequest -Uri "$SiteUrl/downloads/xiangqi/version.json?t=$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())" -UseBasicParsing -TimeoutSec 20
    if ($r.Content -match [regex]::Escape("NEXUS_VERSION = '$cur'") -and $h.Content -match [regex]::Escape("?v=$cur") -and $m.StatusCode -eq 200) {
      $ok = $true; break
    }
  } catch { $lastErr = $_.Exception.Message }
}
if (-not $ok) { throw "上线复验未通过：线上尚未出现版本 $cur（$lastErr）" }
$manifest = $m.Content | ConvertFrom-Json
Write-Output "PASS 线上已生效：站点版本 $cur；APK 版本 v$($manifest.versionName) / versionCode $($manifest.versionCode)；分片 $($manifest.apkParts.Count) 个"
Write-Output "线上首页：$SiteUrl/   更新页：$SiteUrl/xq.html"
