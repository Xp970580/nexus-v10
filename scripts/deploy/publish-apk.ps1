# 手机象棋支招器 · 一条命令发布新版 APK（切 4MB 分片 → 更新 version.json / 更新页兜底 → 自动发布网站）
# 用法：
#   pwsh -NoProfile -File scripts\deploy\publish-apk.ps1 -ApkPath "D:\学习\学习\手机象棋支招器\象棋支招器-v0.4.2.apk" -Notes "这一版改了什么"
#   -NoDeploy 只更新 v8 里的更新源文件，不发布线上；-SkipBump 不升站点版本戳。
param(
  [Parameter(Mandatory = $true)][string]$ApkPath,
  [string]$Notes = '',
  [switch]$NoDeploy,
  [switch]$SkipBump
)
$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
if (-not (Test-Path -LiteralPath $ApkPath)) { throw "找不到 APK：$ApkPath" }
$ApkPath = (Resolve-Path -LiteralPath $ApkPath).Path
$ExpectedPackage = 'com.jiahao.xiangqi'
$Chunk = 4194304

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
Write-Output "APK：$pkg v$ver ($versionCode)，$([math]::Round((Get-Item -LiteralPath $ApkPath).Length / 1MB, 2)) MB"

# 2) 切分片、算 SHA-256
$downloads = Join-Path $Root 'v8\downloads\xiangqi'
$partsDir = Join-Path $downloads 'parts'
if (-not (Test-Path -LiteralPath $downloads)) { throw "缺少站点目录：$downloads" }
New-Item -ItemType Directory -Path $partsDir -Force | Out-Null
$sha = (Get-FileHash -LiteralPath $ApkPath -Algorithm SHA256).Hash.ToLowerInvariant()
$size = (Get-Item -LiteralPath $ApkPath).Length
$partRels = New-Object System.Collections.Generic.List[string]
$fs = [IO.File]::OpenRead($ApkPath)
try {
  $buf = New-Object byte[] $Chunk
  $idx = 0
  while ($fs.Position -lt $fs.Length) {
    $read = 0
    while ($read -lt $Chunk) {
      $n = $fs.Read($buf, $read, $Chunk - $read)
      if ($n -le 0) { break }
      $read += $n
    }
    if ($read -eq 0) { break }
    $name = 'xiangqi-helper-v{0}.part{1:D2}' -f $ver, $idx
    $dest = Join-Path $partsDir $name
    $out = [IO.File]::Create($dest)
    try { $out.Write($buf, 0, $read) } finally { $out.Close() }
    $partRels.Add("parts/${name}?v=$ver")
    $idx++
  }
} finally { $fs.Close() }
$partCount = $partRels.Count
if ($partCount -eq 0) { throw 'APK 为空，未生成分片' }
# 只清理旧的“xiangqi-helper-v*.part*”生成分片，不碰其他下载文件
Get-ChildItem -LiteralPath $partsDir -Filter 'xiangqi-helper-v*.part*' -File | Where-Object { $_.Name -notlike "xiangqi-helper-v$ver.part*" } | Remove-Item -Force

# 3) 写 version.json
if (-not $Notes) {
  $oldNotes = ''
  $oldJsonPath = Join-Path $downloads 'version.json'
  if (Test-Path -LiteralPath $oldJsonPath) { try { $oldNotes = (Get-Content -LiteralPath $oldJsonPath -Raw -Encoding UTF8 | ConvertFrom-Json).notes } catch {} }
  $Notes = if ($oldNotes) { $oldNotes } else { "v$ver 更新" }
}
$manifest = [ordered]@{
  app = 'xiangqi-helper'
  packageName = $pkg
  versionCode = $versionCode
  versionName = $ver
  apkParts = @($partRels)
  sha256 = $sha
  size = $size
  publishedAt = (Get-Date -Format 'yyyy-MM-dd')
  pageUrl = '/xq.html'
  notes = $Notes
}
$jsonPath = Join-Path $downloads 'version.json'
[IO.File]::WriteAllText($jsonPath, ($manifest | ConvertTo-Json -Depth 6), [Text.UTF8Encoding]::new($false))
Write-Output "已生成 $partCount 个分片与 version.json，SHA-256=$sha"

# 4) 同步更新页的静态兜底（页面在线时仍以实时 version.json 为准）
$xqJsPath = Join-Path $Root 'v8\assets\xq.js'
$xqJs = Get-Content -LiteralPath $xqJsPath -Raw -Encoding UTF8
$xqJs = [regex]::Replace($xqJs, "var FALLBACK_VERSION = '[^']+'", "var FALLBACK_VERSION = '$ver'")
$xqJs = [regex]::Replace($xqJs, 'for \(var i = 0; i < \d+; i\+\+\)', "for (var i = 0; i < $partCount; i++)")
$xqJs = [regex]::Replace($xqJs, "parts/xiangqi-helper-v[0-9.]+\.part", "parts/xiangqi-helper-v$ver.part")
$xqJs = [regex]::Replace($xqJs, "part' \+ \(i < 10 \? '0' \+ i : i\) \+ '\?v=[0-9.]+'", "part' + (i < 10 ? '0' + i : i) + '?v=$ver'")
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

if ($NoDeploy) { Write-Output 'NoDeploy：已更新 v8/downloads/xiangqi 与更新页静态兜底，未发布'; exit 0 }
$args2 = @('-NoProfile', '-File', (Join-Path $Root 'scripts\deploy\publish-site.ps1'), '-Message', "发布手机象棋支招器 v$ver")
if (-not $SkipBump) { $args2 += '-Bump' }
& pwsh @args2
exit $LASTEXITCODE
