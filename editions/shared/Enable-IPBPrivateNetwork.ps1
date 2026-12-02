param([Parameter(Mandatory=$true)][string]$InstallDirectory)
$ErrorActionPreference='Stop';$s=Get-Content (Join-Path $env:LOCALAPPDATA 'IndependentPCBridge\PrivateNetwork\edition-settings.json') -Raw|ConvertFrom-Json
$tailscale=Get-Command tailscale.exe -ErrorAction SilentlyContinue;if(!$tailscale -and (Test-Path 'C:\Program Files\Tailscale\tailscale.exe')){$tailscale=[pscustomobject]@{Source='C:\Program Files\Tailscale\tailscale.exe'}};if(!$tailscale){throw 'Tailscale is not installed. Run Install-IPBPrivateNetwork.ps1 and complete official sign-in.'}
$tcp=[Net.Sockets.TcpClient]::new();try{$tcp.Connect('127.0.0.1',[int]$s.port)}catch{throw "IPB local MCP service is not listening on loopback port $($s.port). Start it before enabling Tailscale Serve."}finally{$tcp.Dispose()}
$state=& $tailscale.Source status --json 2>$null;if($LASTEXITCODE -ne 0){throw 'Tailscale is not connected. Complete sign-in in the official Tailscale UI, then retry.'};$status=$state|ConvertFrom-Json;if(!$status.Self -or !$status.Self.TailscaleIPs){throw 'This device is not connected to a tailnet.'}
$existing=& $tailscale.Source serve status --json 2>$null;if($LASTEXITCODE -eq 0 -and $existing){$cfg=$existing|ConvertFrom-Json;$text=$existing|Out-String;if($text -match '8443'){throw 'Port 8443 already appears in the existing Serve configuration. IPB refused to replace it.'}}
& $tailscale.Source serve --bg --https=8443 ("http://127.0.0.1:"+$s.port);if($LASTEXITCODE -ne 0){throw 'Tailscale Serve setup failed.'}
$s|Add-Member -NotePropertyName tailscaleServeConfigured -NotePropertyValue $true -Force;$s|Add-Member -NotePropertyName tailscaleServePort -NotePropertyValue 8443 -Force;$json=$s|ConvertTo-Json -Depth 5;[IO.File]::WriteAllText((Join-Path $s.dataDirectory 'edition-settings.json'),$json,[Text.UTF8Encoding]::new($false))
Write-Host "Private MCP endpoint: https://$($status.Self.DNSName.TrimEnd('.')):8443/mcp"
Write-Host 'Authorization: configure HTTP Bearer using the local IPB access token. Network access remains limited by Tailscale tailnet ACLs.'
Write-Host 'Disconnect/revoke: stop IPB and run Disable-IPBPrivateNetwork.ps1 before uninstall.'
