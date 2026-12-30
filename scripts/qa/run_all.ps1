param(
  [switch]$SkipServer,
  [switch]$KeepServer
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$site = Join-Path $root 'v8'
$tests = Join-Path $root 'docs\plans\NEXUS-X\v3\impl-tests'
$reports = Join-Path $root 'docs\reports'
New-Item -ItemType Directory -Force -Path $reports | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$log = Join-Path $reports ("qa-$stamp.log")
$server = $null

function Test-Server {
  try {
    $r = Invoke-WebRequest -Uri 'http://127.0.0.1:8765/index.html' -UseBasicParsing -TimeoutSec 2
    return $r.StatusCode -eq 200
  } catch { return $false }
}

try {
  if (-not $SkipServer -and -not (Test-Server)) {
    Write-Output 'QA: starting local server on 127.0.0.1:8765'
    $server = Start-Process -FilePath 'python' -ArgumentList '-m','http.server','8765','--bind','127.0.0.1' -WorkingDirectory $site -WindowStyle Hidden -PassThru
    $ready = $false
    for ($i = 0; $i -lt 20; $i++) {
      Start-Sleep -Milliseconds 500
      if (Test-Server) { $ready = $true; break }
    }
    if (-not $ready) { throw 'local server did not become ready' }
  }

  $suites = @(
    'resurface.test.js',
    'sim-7d.test.js',
    'browser.test.js',
    'crosspage.test.js',
    'edge.test.js',
    'a11y.test.js',
    'a11y-keyboard.test.js',
    'offline.test.js',
    'export.test.js',
    'empty.test.js',
    'handled.test.js',
    'smoke.test.js',
    'mobile-smoke.test.js',
    'nav6.test.js',
    'audit-pages.test.js',
    'perf-audit.test.js',
    'perf-gzip.test.js',
    'xuanji-19.test.js',
    'xuanji-split.test.js',
    'xuanji-overlay.test.js',
    'a11y-structure.test.js',
    'a11y-contrast.test.js',
    'headers-order.test.js',
    'registry-consistency.test.js',
    'a11y-focus.test.js',
    'offline-fallback.test.js',
    'storage-failure.test.js',
    'a11y-motion.test.js',
    'concurrency.test.js',
    'data-roundtrip.test.js',
    'security-xss.test.js',
    'xuanji-boundary.test.js',
    'sw-upgrade.test.js',
    'deploy-readiness.test.js',
    'tools-functional.test.js',
    'a11y-touch.test.js',
    'a11y-reflow.test.js',
    'dialog-focus.test.js',
    'seo-meta.test.js',
    'a11y-bypass.test.js',
    'a11y-forms.test.js',
    'a11y-p2.test.js',
    'form-invalid.test.js',
    'fuzz-input.test.js',
    'storage-corrupt.test.js',
    'assets-hygiene.test.js',
    'race-submit.test.js',
    'deeplink-fuzz.test.js',
    'link-safety.test.js',
    'sw-cache-hygiene.test.js',
    'print-style.test.js',
    'structure-consistency.test.js',
    'bulk-data.test.js',
    'keyboard-flow.test.js',
    'import-compat.test.js',
    'command-palette.test.js',
    'runtime-links.test.js',
    'theme-contrast.test.js',
    'viewport-overflow.test.js',
    'share-roundtrip.test.js',
    'xuanji-router.test.js',
    'xuanji-datetime.test.js',
    'html-hygiene.test.js',
    'manifest.test.js',
    'ledger-truth.test.js',
    'sw-rollback.test.js',
    'suite-registry.test.js',
    'perf-budget.test.js'
  )

  $failed = @()

  # sw-upgrade 需要一份站点副本（Node 的 fs.cpSync 在这棵目录树上会让进程崩掉，改用 robocopy）
  $swCopy = Join-Path $env:TEMP ('nexus-sw-copy-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
  $swCopyNeeded = $suites -contains 'sw-upgrade.test.js'
  if ($swCopyNeeded) {
    robocopy $site $swCopy /E /NFL /NDL /NJH /NJS /NP | Out-Null
    $env:NEXUS_SW_COPY = $swCopy
  }
  foreach ($name in $suites) {
    $path = Join-Path $tests $name
    if (-not (Test-Path -LiteralPath $path)) {
      Write-Output "MISSING $name"
      $failed += $name
      continue
    }
    Write-Output "RUN $name"
    & node $path 2>&1 | Tee-Object -FilePath $log -Append
    if ($LASTEXITCODE -ne 0) { $failed += $name }
  }

  $rollback = Join-Path $tests 'rollback.test.ps1'
  if (Test-Path -LiteralPath $rollback) {
    Write-Output 'RUN rollback.test.ps1'
    & pwsh -NoProfile -ExecutionPolicy Bypass -File $rollback 2>&1 | Tee-Object -FilePath $log -Append
    if ($LASTEXITCODE -ne 0) { $failed += 'rollback.test.ps1' }
  }

  if ($failed.Count) {
    Write-Output ('QA_FAIL: ' + ($failed -join ', '))
    Write-Output ('LOG: ' + $log)
    exit 1
  }

  Write-Output 'QA_PASS'
  Write-Output ('LOG: ' + $log)
}
finally {
  if ($server -and -not $KeepServer) {
    Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue
  }
  if ($swCopyNeeded -and $swCopy -and (Test-Path -LiteralPath $swCopy)) {
    Remove-Item -LiteralPath $swCopy -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item Env:NEXUS_SW_COPY -ErrorAction SilentlyContinue
  }
}
