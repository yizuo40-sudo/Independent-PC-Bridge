$ErrorActionPreference = 'Stop'

Get-Content -Raw 'packages/ipb-core/catalog/runtime-components.lock.json' | ConvertFrom-Json | Out-Null
Get-Content -Raw 'repo-release-plan.json' | ConvertFrom-Json | Out-Null
Get-Content -Raw 'packages/ipb-core/catalog/dependency-license-inventory.json' | ConvertFrom-Json | Out-Null
Get-Content -Raw 'packages/ipb-core/catalog/third-party/OpenAI-tunnel-client-v0.0.16-SPDX.json' | ConvertFrom-Json | Out-Null

$root = (Get-Location).Path
$manifest = 'evidence/file-manifest-sha256.csv'
$excluded = @('.git/', 'local-install-check/', 'release-candidates/', '.package-stage')
$files = Get-ChildItem -File -Recurse -Force | Where-Object {
  $relative = $_.FullName.Substring($root.Length + 1).Replace('\', '/')
  $relative -ne $manifest -and
    -not ($excluded | Where-Object { $relative.StartsWith($_, [StringComparison]::OrdinalIgnoreCase) }) -and
    $relative -notmatch '(^|/)node_modules/' -and
    $relative -notmatch '\.partial$' -and
    $relative -notmatch '\.log$'
}
$rows = foreach ($file in $files) {
  $relative = $file.FullName.Substring($root.Length + 1).Replace('\', '/')
  [pscustomobject]@{ path = $relative; bytes = $file.Length; sha256 = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant() }
}
$rows | Sort-Object path | Export-Csv -NoTypeInformation -Encoding utf8 $manifest

$common = @('LICENSE','NOTICE','.gitignore','README.md','README.en.md','CHANGELOG.md','CONTRIBUTING.md','SECURITY.md','RELEASE_NOTES_v0.1.0-beta.1.md','repo-release-plan.json','docs','evidence','packages/ipb-core','editions/shared','tests','build-final-release.ps1')
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$stageRoot = Join-Path $root ".package-stage-$stamp"
New-Item -ItemType Directory -Path $stageRoot | Out-Null

function Make-Package([string]$editionName, [string]$editionDir) {
  $stage = Join-Path $stageRoot $editionName
  New-Item -ItemType Directory -Path $stage | Out-Null
  foreach ($item in $common) {
    $source = Join-Path $root $item
    $target = Join-Path $stage $item
    if (Test-Path -LiteralPath $source) {
      $parent = Split-Path -Parent $target
      if (!(Test-Path -LiteralPath $parent)) { New-Item -ItemType Directory -Path $parent -Force | Out-Null }
      if ((Get-Item -LiteralPath $source).PSIsContainer) {
        Get-ChildItem -LiteralPath $source -Recurse -Force | Where-Object { $_.FullName -notmatch '(^|[\\/])node_modules([\\/]|$)' } | ForEach-Object {
          $rel = $_.FullName.Substring($root.Length + 1)
          $dst = Join-Path $stage $rel
          if ($_.PSIsContainer) { New-Item -ItemType Directory -Path $dst -Force | Out-Null }
          else { $dstParent = Split-Path -Parent $dst; if (!(Test-Path -LiteralPath $dstParent)) { New-Item -ItemType Directory -Path $dstParent -Force | Out-Null }; Copy-Item -LiteralPath $_.FullName -Destination $dst -Force }
        }
      } else { Copy-Item -LiteralPath $source -Destination $target -Force }
    }
  }
  $editionSource = Join-Path $root "editions/$editionDir"
  $editionTarget = Join-Path $stage 'editions'
  New-Item -ItemType Directory -Path $editionTarget -Force | Out-Null
  Copy-Item -LiteralPath $editionSource -Destination $editionTarget -Recurse -Force
  $zip = Join-Path $root "release-candidates/Independent-PC-Bridge-$editionName-Edition-v0.1.0-beta.1.zip"
  $temporaryZip = "$zip.new"
  [System.IO.Compression.ZipFile]::CreateFromDirectory($stage, $temporaryZip, [System.IO.Compression.CompressionLevel]::Optimal, $false)
  Move-Item -LiteralPath $temporaryZip -Destination $zip -Force
  return $zip
}

$cloud = Make-Package 'Cloud' 'cloud'
$private = Make-Package 'Private-Network' 'private-network'
$zipPaths = @($cloud, $private)
$sums = foreach ($zip in $zipPaths) { "$( (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant() )  $(Split-Path -Leaf $zip)" }
Set-Content -LiteralPath 'release-candidates/SHA256SUMS.txt' -Value $sums -Encoding ascii

$results = foreach ($zip in $zipPaths) {
  $archive = [System.IO.Compression.ZipFile]::OpenRead($zip)
  try {
    $names = @($archive.Entries | ForEach-Object FullName)
    $required = @('LICENSE','NOTICE','README.md','README.en.md','RELEASE_NOTES_v0.1.0-beta.1.md','packages/ipb-core/catalog/THIRD_PARTY_NOTICES.md','packages/ipb-core/catalog/runtime-components.lock.json','packages/ipb-core/catalog/71-tool-capability-matrix.csv','evidence/tool-implementation-audit.json','editions/shared/Install-IPBEdition.ps1')
    $missing = @($required | Where-Object { $_ -notin $names })
    foreach ($entry in $archive.Entries) { if ($entry.Length -gt 0) { $stream = $entry.Open(); try { if (!$stream.CanRead) { throw "Unreadable archive entry $($entry.FullName)" } } finally { $stream.Dispose() } } }
    $containsNodeModules = [bool](@($names | Where-Object { $_ -match '(^|/)node_modules/' }).Count)
    [pscustomobject]@{ file = (Split-Path -Leaf $zip); bytes = (Get-Item $zip).Length; sha256 = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant(); entries = $archive.Entries.Count; allEntriesReadable = $true; requiredFilesPresent = ($missing.Count -eq 0); missing = ($missing -join ','); containsNodeModules = $containsNodeModules }
  } finally { $archive.Dispose() }
}
$results | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath 'release-candidates/release-candidates.json' -Encoding utf8
$results | Format-Table -AutoSize
Write-Output "Staging directory: $stageRoot"
