/* NEXUS · Automation recipe compiler
   Pure string generation. Nothing is executed by the browser.
   Exported as window.NexusAutomationRecipes and module.exports for Node tests. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.NexusAutomationRecipes = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  function psDq(value) {
    return '"' + String(value == null ? '' : value)
      .replace(/`/g, '``')
      .replace(/"/g, '`"')
      .replace(/\$\(/g, '`$(') + '"';
  }

  function psSq(value) {
    return "'" + String(value == null ? '' : value).replace(/'/g, "''") + "'";
  }

  function intVal(value, fallback) {
    var n = parseInt(value, 10);
    return Number.isFinite(n) ? n : fallback;
  }

  function header(title, file, usage, paramLines) {
    var lines = [
      '#requires -Version 5.1',
      '<#',
      '  NEXUS 自动化工坊 · ' + title,
      '  生成时间: ' + new Date().toLocaleString('zh-CN'),
      '  文件: ' + file,
      '  用法:',
      '    powershell -ExecutionPolicy Bypass -File .\\' + file,
      '    ' + usage,
      '  安全: 默认只预览；确认后加 -Apply。脚本不删除原文件，除非你自己改。',
      '#>',
      '[CmdletBinding()]'
    ];
    if (paramLines && paramLines.length) {
      lines.push('param(');
      lines.push('  ' + paramLines.join(',\n  '));
      lines.push(')');
    }
    lines.push("$ErrorActionPreference = 'Stop'");
    lines.push('');
    return lines;
  }

  function buildScript(title, file, usage, paramLines, bodyLines) {
    return header(title, file, usage, paramLines).concat(bodyLines).join('\r\n');
  }

  var RECIPES = [
    {
      id: 'organize',
      name: '按扩展名整理文件',
      icon: '⌸',
      desc: '把目标目录顶层的文件按扩展名移动到子文件夹。默认只生成预览表；加 -Apply 才真正移动。',
      file: 'nexus-organize.ps1',
      fields: [
        { key: 'target', label: '目标目录', type: 'text', value: '$env:USERPROFILE\\Desktop', hint: '只处理这个目录的顶层文件' },
        { key: 'minAgeDays', label: '只处理 N 天前的文件', type: 'number', value: '0', min: '0', hint: '0 = 全部' }
      ],
      build: function (v) {
        var params = [
          '[string]$Target = ' + psDq(v.target),
          '[int]$MinAgeDays = ' + intVal(v.minAgeDays, 0),
          '[switch]$Apply'
        ];
        var body = [
          '$Target = (Resolve-Path -LiteralPath $Target).Path',
          '$stamp = Get-Date -Format "yyyyMMdd_HHmmss"',
          '$log = Join-Path $Target ("_NEXUS_整理日志_" + $stamp + ".csv")',
          '$files = Get-ChildItem -LiteralPath $Target -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -notlike "_NEXUS_*" }',
          'if ($MinAgeDays -gt 0) {',
          '  $cutoff = (Get-Date).AddDays(-$MinAgeDays)',
          '  $files = $files | Where-Object { $_.LastWriteTime -lt $cutoff }',
          '}',
          '$plan = foreach ($f in $files) {',
          '  $ext = if ([string]::IsNullOrWhiteSpace($f.Extension)) { "noext" } else { $f.Extension.TrimStart(".").ToLowerInvariant() }',
          '  [pscustomobject]@{',
          '    File = $f.FullName',
          '    Category = $ext',
          '    Destination = (Join-Path $Target $ext)',
          '    SizeKB = [math]::Round($f.Length / 1KB, 1)',
          '  }',
          '}',
          'if (-not $plan) { Write-Host "没有需要整理的文件。"; return }',
          '$plan | Export-Csv -LiteralPath $log -NoTypeInformation -Encoding UTF8',
          '$plan | Format-Table -AutoSize',
          'if (-not $Apply) {',
          '  Write-Host ""',
          '  Write-Host ("预览完成，共 {0} 个文件。日志: {1}" -f @($plan).Count, $log)',
          '  Write-Host "确认无误后，加 -Apply 再运行一次。"',
          '  return',
          '}',
          'function Get-FreePath([string]$Dir, [string]$Name) {',
          '  $base = [IO.Path]::GetFileNameWithoutExtension($Name)',
          '  $ext = [IO.Path]::GetExtension($Name)',
          '  $candidate = Join-Path $Dir $Name',
          '  $i = 1',
          '  while (Test-Path -LiteralPath $candidate) {',
          '    $candidate = Join-Path $Dir ("{0}_{1}{2}" -f $base, $i, $ext)',
          '    $i++',
          '  }',
          '  return $candidate',
          '}',
          'foreach ($item in $plan) {',
          '  if (-not (Test-Path -LiteralPath $item.Destination)) { New-Item -ItemType Directory -Path $item.Destination -Force | Out-Null }',
          '  $dest = Get-FreePath $item.Destination (Split-Path -Leaf $item.File)',
          '  Move-Item -LiteralPath $item.File -Destination $dest',
          '}',
          'Write-Host ("完成：移动 {0} 个文件。日志: {1}" -f @($plan).Count, $log)'
        ];
        return buildScript('按扩展名整理文件', 'nexus-organize.ps1', '先预览，确认后加 -Apply', params, body);
      }
    },
    {
      id: 'rename',
      name: '批量重命名',
      icon: '⇄',
      desc: '按前缀 + 序号重命名目标目录顶层文件；可选带日期。默认只预览，-Apply 才执行。',
      file: 'nexus-rename.ps1',
      fields: [
        { key: 'target', label: '目标目录', type: 'text', value: '$env:USERPROFILE\\Desktop' },
        { key: 'prefix', label: '文件名前缀', type: 'text', value: 'NEXUS' },
        { key: 'start', label: '起始序号', type: 'number', value: '1', min: '1' },
        { key: 'includeDate', label: '文件名带日期', type: 'checkbox', value: true }
      ],
      build: function (v) {
        var params = [
          '[string]$Target = ' + psDq(v.target),
          '[string]$Prefix = ' + psSq(v.prefix || 'NEXUS'),
          '[int]$Start = ' + intVal(v.start, 1),
          '[switch]$IncludeDate',
          '[switch]$Apply'
        ];
        var body = [
          '$Target = (Resolve-Path -LiteralPath $Target).Path',
          "$Prefix = ($Prefix -replace '[\\\\/:*?\"<>|]', '_')",
          '$stamp = Get-Date -Format "yyyyMMdd_HHmmss"',
          '$log = Join-Path $Target ("_NEXUS_重命名日志_" + $stamp + ".csv")',
          '$files = Get-ChildItem -LiteralPath $Target -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -notlike "_NEXUS_*" } | Sort-Object Name',
          '$i = $Start',
          '$datePart = if ($IncludeDate) { Get-Date -Format "yyyyMMdd" } else { "" }',
          '$plan = foreach ($f in $files) {',
          '  $newName = if ($datePart) { "{0}_{1}_{2:D3}{3}" -f $Prefix, $datePart, $i, $f.Extension } else { "{0}_{1:D3}{2}" -f $Prefix, $i, $f.Extension }',
          '  [pscustomobject]@{ File = $f.FullName; NewName = $newName }',
          '  $i++',
          '}',
          'if (-not $plan) { Write-Host "没有需要重命名的文件。"; return }',
          '$plan | Export-Csv -LiteralPath $log -NoTypeInformation -Encoding UTF8',
          '$plan | Format-Table -AutoSize',
          'if (-not $Apply) {',
          '  Write-Host ""',
          '  Write-Host ("预览完成，共 {0} 个文件。日志: {1}" -f @($plan).Count, $log)',
          '  Write-Host "确认无误后，加 -Apply 再运行一次。"',
          '  return',
          '}',
          'foreach ($item in $plan) {',
          '  $dest = Join-Path $Target $item.NewName',
          '  if (Test-Path -LiteralPath $dest) { Write-Warning ("跳过（目标已存在）: " + $dest); continue }',
          '  Rename-Item -LiteralPath $item.File -NewName $item.NewName',
          '}',
          'Write-Host ("完成：重命名 {0} 个文件。日志: {1}" -f @($plan).Count, $log)'
        ];
        return buildScript('批量重命名', 'nexus-rename.ps1', '先预览，确认后加 -Apply', params, body);
      }
    },
    {
      id: 'backup',
      name: '目录备份（只增不删）',
      icon: '⇉',
      desc: '用 robocopy 把源目录镜像到目标目录，只增加/更新，不删除目标里的额外文件。默认加 /L 只预览。',
      file: 'nexus-backup.ps1',
      fields: [
        { key: 'source', label: '源目录', type: 'text', value: '$env:USERPROFILE\\Documents' },
        { key: 'destination', label: '备份到', type: 'text', value: '$env:USERPROFILE\\NEXUS-Backup' }
      ],
      build: function (v) {
        var params = [
          '[string]$Source = ' + psDq(v.source),
          '[string]$Destination = ' + psDq(v.destination),
          '[switch]$Apply'
        ];
        var body = [
          '$Source = (Resolve-Path -LiteralPath $Source).Path',
          'if (-not (Test-Path -LiteralPath $Destination)) { New-Item -ItemType Directory -Path $Destination -Force | Out-Null }',
          '$Destination = (Resolve-Path -LiteralPath $Destination).Path',
          'if ($Destination.StartsWith($Source, [StringComparison]::OrdinalIgnoreCase)) { throw "目标目录不能位于源目录内部，否则 robocopy 会递归。" }',
          '$stamp = Get-Date -Format "yyyyMMdd_HHmmss"',
          '$log = Join-Path $Destination ("_NEXUS_备份日志_" + $stamp + ".log")',
          '$args = @($Source, $Destination, "/E", "/COPY:DAT", "/R:2", "/W:2", "/XJ", "/NP", "/TEE", "/LOG:$log")',
          'if (-not $Apply) { $args += "/L" }',
          'Write-Host ("robocopy " + ($args -join " "))',
          '& robocopy @args',
          '$code = $LASTEXITCODE',
          'if ($code -ge 8) { throw ("robocopy 失败，退出码 " + $code + "，日志: " + $log) }',
          'Write-Host ("完成，robocopy 退出码 " + $code + "。日志: " + $log)',
          'exit 0'
        ];
        return buildScript('目录备份（只增不删）', 'nexus-backup.ps1', '先预览，确认后加 -Apply', params, body);
      }
    },
    {
      id: 'health',
      name: '电脑体检报告',
      icon: '✚',
      desc: '收集系统、CPU、内存、磁盘、电池、启动项与网络摘要，生成 Markdown。默认只打印；-Apply 写文件。',
      file: 'nexus-health.ps1',
      fields: [
        { key: 'outDir', label: '报告输出目录', type: 'text', value: '$env:USERPROFILE\\Desktop' }
      ],
      build: function (v) {
        var params = [
          '[string]$OutDir = ' + psDq(v.outDir),
          '[switch]$Apply'
        ];
        var body = [
          '$stamp = Get-Date -Format "yyyyMMdd_HHmmss"',
          '$out = Join-Path $OutDir ("NEXUS-体检-" + $stamp + ".md")',
          '$os = Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue',
          '$cs = Get-CimInstance Win32_ComputerSystem -ErrorAction SilentlyContinue',
          '$cpu = Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue | Select-Object -First 1',
          '$battery = Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1',
          '$disks = Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3" -ErrorAction SilentlyContinue',
          '$startup = Get-CimInstance Win32_StartupCommand -ErrorAction SilentlyContinue',
          '$lines = New-Object System.Collections.Generic.List[string]',
          '$lines.Add("# NEXUS 电脑体检")',
          '$lines.Add("")',
          '$lines.Add("- 时间: " + (Get-Date).ToString("yyyy-MM-dd HH:mm:ss"))',
          '$lines.Add("- 计算机: " + $env:COMPUTERNAME + " / " + $env:USERNAME)',
          'if ($os) { $lines.Add("- 系统: " + $os.Caption + " Build " + $os.BuildNumber) }',
          'if ($cpu) { $lines.Add("- CPU: " + $cpu.Name + " / " + $cpu.NumberOfCores + "C" + $cpu.NumberOfLogicalProcessors + "T") }',
          'if ($cs) { $lines.Add("- 内存: " + [math]::Round($cs.TotalPhysicalMemory / 1GB, 2) + " GB") }',
          '$lines.Add("")',
          '$lines.Add("## 磁盘")',
          'foreach ($d in $disks) {',
          '  $free = [math]::Round($d.FreeSpace / 1GB, 2)',
          '  $total = [math]::Round($d.Size / 1GB, 2)',
          '  $lines.Add(("- {0} 可用 {1} GB / 总计 {2} GB" -f $d.DeviceID, $free, $total))',
          '}',
          'if ($battery) {',
          '  $lines.Add("")',
          '  $lines.Add("## 电池")',
          '  $lines.Add("- 电量: " + $battery.EstimatedChargeRemaining + "% / 状态: " + $battery.BatteryStatus)',
          '}',
          'if ($startup) {',
          '  $lines.Add("")',
          '  $lines.Add("## 启动项")',
          '  foreach ($s in $startup) { $lines.Add("- " + $s.Name + " | " + $s.Location) }',
          '}',
          '$lines.Add("")',
          '$lines.Add("## 网络")',
          'Get-NetIPConfiguration -ErrorAction SilentlyContinue | ForEach-Object {',
          '  $lines.Add("- " + $_.InterfaceAlias + " / " + ($_.IPv4Address.IPAddress -join ", ") + " / 网关 " + ($_.IPv4DefaultGateway.NextHop -join ", "))',
          '}',
          '$report = $lines -join "`r`n"',
          'if ($Apply) {',
          '  if (-not (Test-Path -LiteralPath $OutDir)) { New-Item -ItemType Directory -Path $OutDir -Force | Out-Null }',
          '  $report | Set-Content -LiteralPath $out -Encoding UTF8',
          '  Write-Host ("报告已写入: " + $out)',
          '} else {',
          '  $report',
          '  Write-Host ""',
          '  Write-Host "以上只是预览；加 -Apply 写入 Markdown 文件。"',
          '}'
        ];
        return buildScript('电脑体检报告', 'nexus-health.ps1', '先预览，确认后加 -Apply', params, body);
      }
    },
    {
      id: 'bigfiles',
      name: '大文件扫描',
      icon: '⌕',
      desc: '递归扫描目标目录，列出超过阈值的文件。只报告，不删除；-Apply 写 CSV。',
      file: 'nexus-bigfiles.ps1',
      fields: [
        { key: 'target', label: '扫描目录', type: 'text', value: '$env:USERPROFILE' },
        { key: 'minMB', label: '最小文件 MB', type: 'number', value: '100', min: '1' },
        { key: 'top', label: '最多显示', type: 'number', value: '30', min: '1' }
      ],
      build: function (v) {
        var params = [
          '[string]$Target = ' + psDq(v.target),
          '[int]$MinMB = ' + intVal(v.minMB, 100),
          '[int]$Top = ' + intVal(v.top, 30),
          '[switch]$Apply'
        ];
        var body = [
          '$Target = (Resolve-Path -LiteralPath $Target).Path',
          '$stamp = Get-Date -Format "yyyyMMdd_HHmmss"',
          '$log = Join-Path $Target ("_NEXUS_大文件_" + $stamp + ".csv")',
          '$minBytes = [int64]$MinMB * 1MB',
          'Write-Host ("扫描: " + $Target + "，阈值 " + $MinMB + " MB …")',
          '$files = Get-ChildItem -LiteralPath $Target -Recurse -File -ErrorAction SilentlyContinue |',
          '  Where-Object { $_.Length -ge $minBytes } |',
          '  Sort-Object Length -Descending |',
          '  Select-Object -First $Top FullName, @{n="MB";e={[math]::Round($_.Length / 1MB, 2)}}, LastWriteTime',
          'if (-not $files) { Write-Host "没有找到超过阈值的文件。"; return }',
          '$files | Format-Table -AutoSize',
          'if ($Apply) { $files | Export-Csv -LiteralPath $log -NoTypeInformation -Encoding UTF8; Write-Host ("CSV: " + $log) }',
          'else { Write-Host "以上只是预览；加 -Apply 写 CSV。" }'
        ];
        return buildScript('大文件扫描', 'nexus-bigfiles.ps1', '先预览，确认后加 -Apply', params, body);
      }
    },
    {
      id: 'duplicates',
      name: '重复文件扫描',
      icon: '⧉',
      desc: '先按大小分组，再算 SHA-256；只报告重复候选，不删除。大目录可能较慢。',
      file: 'nexus-duplicates.ps1',
      fields: [
        { key: 'target', label: '扫描目录', type: 'text', value: '$env:USERPROFILE' },
        { key: 'minMB', label: '忽略小于 MB', type: 'number', value: '10', min: '1' }
      ],
      build: function (v) {
        var params = [
          '[string]$Target = ' + psDq(v.target),
          '[int]$MinMB = ' + intVal(v.minMB, 10),
          '[switch]$Apply'
        ];
        var body = [
          '$Target = (Resolve-Path -LiteralPath $Target).Path',
          '$stamp = Get-Date -Format "yyyyMMdd_HHmmss"',
          '$log = Join-Path $Target ("_NEXUS_重复文件_" + $stamp + ".csv")',
          '$minBytes = [int64]$MinMB * 1MB',
          'Write-Host ("扫描: " + $Target + "，忽略小于 " + $MinMB + " MB 的文件 …")',
          '$groups = Get-ChildItem -LiteralPath $Target -Recurse -File -ErrorAction SilentlyContinue |',
          '  Where-Object { $_.Length -ge $minBytes } |',
          '  Group-Object Length | Where-Object { $_.Count -gt 1 }',
          '$rows = foreach ($g in $groups) {',
          '  foreach ($f in $g.Group) {',
          '    $hash = (Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash',
          '    [pscustomobject]@{ Hash = $hash; File = $f.FullName; MB = [math]::Round($f.Length / 1MB, 2) }',
          '  }',
          '}',
          '$dups = $rows | Group-Object Hash | Where-Object { $_.Count -gt 1 } | Sort-Object { $_.Group[0].MB } -Descending',
          'if (-not $dups) { Write-Host "没有找到重复文件。"; return }',
          'foreach ($d in $dups) {',
          '  Write-Host ("")',
          '  Write-Host ("哈希 " + $d.Name + " / " + $d.Count + " 份 / " + $d.Group[0].MB + " MB")',
          '  $d.Group | ForEach-Object { Write-Host ("  " + $_.File) }',
          '}',
          '$flat = $dups | ForEach-Object { $_.Group }',
          'if ($Apply) { $flat | Export-Csv -LiteralPath $log -NoTypeInformation -Encoding UTF8; Write-Host ("CSV: " + $log) }',
          'else { Write-Host "以上只是报告；加 -Apply 写 CSV。脚本不会删除任何文件。" }'
        ];
        return buildScript('重复文件扫描', 'nexus-duplicates.ps1', '只报告，不删除；-Apply 写 CSV', params, body);
      }
    },
    {
      id: 'startup',
      name: '启动项清单',
      icon: '▤',
      desc: '列出注册表与启动文件夹里的启动项。只读，不修改；-Apply 写 CSV。',
      file: 'nexus-startup.ps1',
      fields: [
        { key: 'outDir', label: '输出目录', type: 'text', value: '$env:USERPROFILE\\Desktop' }
      ],
      build: function (v) {
        var params = [
          '[string]$OutDir = ' + psDq(v.outDir),
          '[switch]$Apply'
        ];
        var body = [
          '$items = Get-CimInstance Win32_StartupCommand -ErrorAction SilentlyContinue |',
          '  Select-Object Name, Command, Location, User | Sort-Object Name',
          'if (-not $items) { Write-Host "没有读到启动项。"; return }',
          '$items | Format-Table -AutoSize',
          'if ($Apply) {',
          '  if (-not (Test-Path -LiteralPath $OutDir)) { New-Item -ItemType Directory -Path $OutDir -Force | Out-Null }',
          '  $log = Join-Path $OutDir ("NEXUS-启动项-" + (Get-Date -Format "yyyyMMdd_HHmmss") + ".csv")',
          '  $items | Export-Csv -LiteralPath $log -NoTypeInformation -Encoding UTF8',
          '  Write-Host ("CSV: " + $log)',
          '} else { Write-Host "以上只是预览；加 -Apply 写 CSV。" }'
        ];
        return buildScript('启动项清单', 'nexus-startup.ps1', '只读；-Apply 写 CSV', params, body);
      }
    },
    {
      id: 'network',
      name: '网络诊断',
      icon: '⌁',
      desc: '收集网卡、IP、DNS、路由和 443 连通性。只读；-Apply 写报告。',
      file: 'nexus-network.ps1',
      fields: [
        { key: 'outDir', label: '报告输出目录', type: 'text', value: '$env:USERPROFILE\\Desktop' }
      ],
      build: function (v) {
        var params = [
          '[string]$OutDir = ' + psDq(v.outDir),
          '[switch]$Apply'
        ];
        var body = [
          '$lines = New-Object System.Collections.Generic.List[string]',
          '$lines.Add("# NEXUS 网络诊断")',
          '$lines.Add("- 时间: " + (Get-Date).ToString("yyyy-MM-dd HH:mm:ss"))',
          '$lines.Add("")',
          '$lines.Add("## 网卡")',
          'Get-NetAdapter -ErrorAction SilentlyContinue | ForEach-Object { $lines.Add("- " + $_.Name + " / " + $_.Status + " / " + $_.LinkSpeed) }',
          '$lines.Add("")',
          '$lines.Add("## IP / 网关")',
          'Get-NetIPConfiguration -ErrorAction SilentlyContinue | ForEach-Object { $lines.Add("- " + $_.InterfaceAlias + " / " + ($_.IPv4Address.IPAddress -join ", ") + " / 网关 " + ($_.IPv4DefaultGateway.NextHop -join ", ")) }',
          '$lines.Add("")',
          '$lines.Add("## DNS")',
          'Get-DnsClientServerAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | ForEach-Object { $lines.Add("- " + $_.InterfaceAlias + ": " + ($_.ServerAddresses -join ", ")) }',
          '$lines.Add("")',
          '$lines.Add("## 连通性")',
          'foreach ($target in @("1.1.1.1", "8.8.8.8")) {',
          '  $ok = Test-NetConnection -ComputerName $target -Port 443 -InformationLevel Quiet -WarningAction SilentlyContinue',
          '  $lines.Add("- " + $target + ":443 = " + $ok)',
          '}',
          '$lines.Add("")',
          '$lines.Add("## 路由（前 20 行）")',
          '(route print) | Select-Object -First 20 | ForEach-Object { $lines.Add($_) }',
          '$report = $lines -join "`r`n"',
          'if ($Apply) {',
          '  if (-not (Test-Path -LiteralPath $OutDir)) { New-Item -ItemType Directory -Path $OutDir -Force | Out-Null }',
          '  $out = Join-Path $OutDir ("NEXUS-网络-" + (Get-Date -Format "yyyyMMdd_HHmmss") + ".md")',
          '  $report | Set-Content -LiteralPath $out -Encoding UTF8',
          '  Write-Host ("报告: " + $out)',
          '} else { $report; Write-Host ""; Write-Host "以上只是预览；加 -Apply 写 Markdown。" }'
        ];
        return buildScript('网络诊断', 'nexus-network.ps1', '只读；-Apply 写报告', params, body);
      }
    },
    {
      id: 'cleanup',
      name: '临时文件扫描',
      icon: '▢',
      desc: '统计常见临时目录的占用与文件数，只报告，不删除。适合先看清再决定。',
      file: 'nexus-cleanup-scan.ps1',
      fields: [
        { key: 'top', label: '列出前 N 个目录', type: 'number', value: '20', min: '1' }
      ],
      build: function (v) {
        var params = [
          '[int]$Top = ' + intVal(v.top, 20)
        ];
        var body = [
          '$paths = @($env:TEMP, (Join-Path $env:LOCALAPPDATA "Temp"), (Join-Path $env:WINDIR "Temp")) | Select-Object -Unique',
          '$rows = foreach ($p in $paths) {',
          '  if (-not (Test-Path -LiteralPath $p)) { continue }',
          '  $files = Get-ChildItem -LiteralPath $p -Recurse -File -ErrorAction SilentlyContinue',
          '  $sum = ($files | Measure-Object Length -Sum).Sum',
          '  [pscustomobject]@{ Path = $p; Files = @($files).Count; MB = [math]::Round(($sum / 1MB), 2) }',
          '}',
          '$rows | Sort-Object MB -Descending | Select-Object -First $Top | Format-Table -AutoSize',
          'Write-Host ""',
          'Write-Host "只做统计，不删除任何文件。清理请用系统「存储感知」或手动确认。"'
        ];
        return buildScript('临时文件扫描', 'nexus-cleanup-scan.ps1', '只读统计，不删除', params, body);
      }
    }
  ];

  function find(id) {
    for (var i = 0; i < RECIPES.length; i++) if (RECIPES[i].id === id) return RECIPES[i];
    return null;
  }

  function build(id, values) {
    var recipe = find(id);
    if (!recipe) return '';
    var v = values || {};
    recipe.fields.forEach(function (f) {
      if (v[f.key] === undefined) v[f.key] = f.value;
    });
    return recipe.build(v);
  }

  return { recipes: RECIPES, find: find, build: build, psDq: psDq, psSq: psSq };
});
