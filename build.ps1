<#
.SYNOPSIS
  Packages the slot machine for sharing (SharePoint, Teams, e-mail).

.DESCRIPTION
  Creates in the "dist" folder:
    - ABC_Safety_Slot_Machine.html  : one self-contained file (all CSS/JS inlined). Works offline.
    - ABC_Safety_Slot_Machine.zip   : the single file plus the modular source, for web hosting.

.PARAMETER Settings
  Optional path to a settings file created with "Export settings" in the app menu.
  Those ABC lists and jackpot combinations become the defaults for everyone who opens the shared file.

.EXAMPLE
  .\build.ps1
  .\build.ps1 -Settings .\abc-slot-settings-2026-12-17.json
#>
param(
  [string]$Settings
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$dist = Join-Path $root 'dist'
$name = 'ABC_Safety_Slot_Machine'
$utf8 = New-Object System.Text.UTF8Encoding($false)

function Read-Text([string]$relative) {
  return [System.IO.File]::ReadAllText((Join-Path $root $relative), $utf8)
}

New-Item -ItemType Directory -Force -Path $dist | Out-Null
$html = Read-Text 'index.html'

$html = [regex]::Replace($html, '<link rel="stylesheet" href="([^"]+)">', [System.Text.RegularExpressions.MatchEvaluator]{
  param($m)
  "<style>`n" + (Read-Text $m.Groups[1].Value) + "`n</style>"
})

$baked = ''
if ($Settings) {
  $settingsPath = Resolve-Path $Settings
  $json = [System.IO.File]::ReadAllText($settingsPath, $utf8)
  $null = $json | ConvertFrom-Json  # fail early on invalid JSON
  $baked = "<script>ABC.storage.useBakedSettings(" + $json.Replace('</', '<\/') + ");</script>"
  Write-Host "Baking settings from $settingsPath"
}

$html = [regex]::Replace($html, '<script src="([^"]+)"></script>', [System.Text.RegularExpressions.MatchEvaluator]{
  param($m)
  $src = $m.Groups[1].Value
  $tag = "<script>`n" + (Read-Text $src).Replace('</script', '<\/script') + "`n</script>"
  if ($src -eq 'js/storage.js' -and $baked) { $tag += "`n" + $baked }
  $tag
})

$single = Join-Path $dist "$name.html"
[System.IO.File]::WriteAllText($single, $html, $utf8)

$staging = Join-Path $dist 'package'
if (Test-Path $staging) { Remove-Item -Recurse -Force $staging }
New-Item -ItemType Directory -Force -Path (Join-Path $staging 'source') | Out-Null
Copy-Item $single $staging
Copy-Item (Join-Path $root 'README.md') $staging
Copy-Item (Join-Path $root 'index.html'), (Join-Path $root 'css'), (Join-Path $root 'js') (Join-Path $staging 'source') -Recurse

$zip = Join-Path $dist "$name.zip"
if (Test-Path $zip) { Remove-Item -Force $zip }
Compress-Archive -Path (Join-Path $staging '*') -DestinationPath $zip
Remove-Item -Recurse -Force $staging

Write-Host "Created:"
Write-Host "  $single ($([math]::Round((Get-Item $single).Length / 1KB)) KB)"
Write-Host "  $zip ($([math]::Round((Get-Item $zip).Length / 1KB)) KB)"
