param([Parameter(Mandatory=$true)][string]$InstallDirectory)
$ErrorActionPreference='Stop';$s=Get-Content (Join-Path $env:LOCALAPPDATA 'IndependentPCBridge\PrivateNetwork\edition-settings.json') -Raw|ConvertFrom-Json
if(!$s.tailscaleServeConfigured){Write-Host 'IPB has no recorded Tailscale Serve mapping.';exit 0}
$tailscale=Get-Command tailscale.exe -ErrorAction SilentlyContinue;if(!$tailscale -and (Test-Path 'C:\Program Files\Tailscale\tailscale.exe')){$tailscale=[pscustomobject]@{Source='C:\Program Files\Tailscale\tailscale.exe'}};if(!$tailscale){throw 'Cannot find Tailscale to inspect/remove the recorded IPB mapping.'}
$status=& $tailscale.Source serve status --json 2>$null;if($LASTEXITCODE -ne 0){throw 'Unable to verify the current Serve mapping; refusing to change it.'};if(($status|Out-String) -notmatch '127\.0\.0\.1:8788'){throw 'The current Serve mapping does not match IPB target 127.0.0.1:8788; refusing to remove it.'}
$answer=Read-Host 'Remove only the IPB HTTPS port 8443 Serve mapping? Type REMOVE IPB SERVE'
if($answer -ne 'REMOVE IPB SERVE'){throw 'Cancelled.'}
& $tailscale.Source serve --https=8443 off;if($LASTEXITCODE -ne 0){throw 'Tailscale Serve removal failed.'}
$s.tailscaleServeConfigured=$false;$json=$s|ConvertTo-Json -Depth 5;[IO.File]::WriteAllText((Join-Path $s.dataDirectory 'edition-settings.json'),$json,[Text.UTF8Encoding]::new($false));Write-Host 'IPB Serve mapping removed; Tailscale itself remains installed.'
