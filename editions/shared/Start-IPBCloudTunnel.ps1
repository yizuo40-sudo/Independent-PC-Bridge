param([Parameter(Mandatory=$true)][string]$InstallDirectory)
$ErrorActionPreference='Stop'
$InstallDirectory=[IO.Path]::GetFullPath($InstallDirectory)
$settings=Get-Content (Join-Path $env:LOCALAPPDATA 'IndependentPCBridge\Cloud\edition-settings.json') -Raw|ConvertFrom-Json
$grants=Get-Content (Join-Path $settings.dataDirectory 'enabled-tools.json') -Raw|ConvertFrom-Json;if(!$grants.enabledTools.Count){throw 'No tools are explicitly authorized. Run editions\cloud\Enable-IPBTools.ps1 first.'}
$tunnelExe=Join-Path $settings.runtimeDirectory 'TunnelClient\tunnel-client.exe'
if(!(Test-Path $tunnelExe)){throw 'The pinned OpenAI tunnel-client is missing. Rerun the Cloud installer.'}
$marker=Get-Content (Join-Path $InstallDirectory 'ipb-install.json') -Raw|ConvertFrom-Json;if($marker.edition -ne 'Cloud' -or [IO.Path]::GetFullPath($settings.programDirectory) -ne $InstallDirectory){throw 'Cloud installation marker and settings do not match.'}
$cloudState=Join-Path $settings.dataDirectory 'cloud-connection.json';$keyFile=Join-Path $settings.dataDirectory 'keys\runtime-api-key.txt'
if(Test-Path $cloudState){$c=Get-Content $cloudState -Raw|ConvertFrom-Json;$tunnelId=$c.tunnelId}else{$tunnelId=Read-Host 'Enter your dedicated OpenAI Secure MCP Tunnel ID (do not reuse the production tunnel)';if($tunnelId -notmatch '^tunnel_(?:[a-z0-9]{4}_)?[a-z0-9]{32}$'){throw 'Tunnel ID format is invalid.'};@{tunnelId=$tunnelId;clientVersion='0.0.16'}|ConvertTo-Json|Set-Content -LiteralPath $cloudState -Encoding utf8}
if(!(Test-Path $keyFile)){
 $keySecure=Read-Host 'Enter the dedicated Runtime API key; input is hidden and stored only in a user-restricted local file' -AsSecureString;$keyPtr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($keySecure)
 try{$apiKey=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($keyPtr);$keyDir=Split-Path $keyFile;New-Item -ItemType Directory -Path $keyDir -Force|Out-Null;[IO.File]::WriteAllText($keyFile,$apiKey,[Text.UTF8Encoding]::new($false));$acl=Get-Acl $keyFile;$acl.SetAccessRuleProtection($true,$false);$acl.Access|ForEach-Object {$null=$acl.RemoveAccessRule($_)};$identity=[Security.Principal.WindowsIdentity]::GetCurrent().Name;$rule=[Security.AccessControl.FileSystemAccessRule]::new($identity,'FullControl','Allow');$acl.SetAccessRule($rule);Set-Acl -LiteralPath $keyFile -AclObject $acl;$apiKey=$null}finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($keyPtr)}
}
$keyAcl=Get-Acl $keyFile;$allowedIdentity=[Security.Principal.WindowsIdentity]::GetCurrent().Name;$unexpectedAcl=@($keyAcl.Access|Where-Object {$_.IdentityReference.Value -notin @($allowedIdentity,'NT AUTHORITY\\SYSTEM','BUILTIN\\Administrators')});if(!$keyAcl.AreAccessRulesProtected -or $unexpectedAcl.Count -gt 0){throw 'Runtime key file permissions are broader than the current user/SYSTEM/Administrators; refusing to start.'}
$lockPath=Join-Path $settings.dataDirectory 'cloud-runtime.lock';$lock=$null
try{
 $env:IPB_EDITION_SETTINGS=(Join-Path $settings.dataDirectory 'edition-settings.json')
 $lock=[IO.File]::Open($lockPath,[IO.FileMode]::CreateNew,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None)
 $bootstrap=Join-Path $settings.coreDirectory 'CloudMcpBootstrap.mjs';$node=$settings.nodeExecutable
 $command='"'+$node+'" "'+$bootstrap+'"';$yamlCommand=ConvertTo-Json -InputObject $command -Compress
 $profile=@"
config_version: 1
control_plane:
  base_url: https://api.openai.com
  tunnel_id: $tunnelId
  api_key: file:$($keyFile -replace '\\','/')
health:
  listen_addr: 127.0.0.1:8789
admin_ui:
  open_browser: false
log:
  level: info
  format: json
mcp:
  commands:
    - channel: main
      command: $yamlCommand
"@
 $profilePath=Join-Path $settings.dataDirectory 'cloud-profile.yaml';[IO.File]::WriteAllText($profilePath,$profile,[Text.UTF8Encoding]::new($false))
 Write-Host 'Validating the dedicated Tunnel ID, Runtime Key reference, and local MCP command with official tunnel-client doctor.'
 & $tunnelExe doctor --config $profilePath --explain;if($LASTEXITCODE -ne 0){throw 'Tunnel Client doctor failed; connection will not start. Check the dedicated tunnel permissions and local key file.'}
 Write-Host 'Starting the pinned official outbound Secure MCP Tunnel client. Keep this window open; Ctrl+C stops this candidate connection.'
 Write-Host 'After the local tunnel reports healthy, configure/select this same tunnel in ChatGPT Settings > Connectors.'
 $attempt=0;while($true){& $tunnelExe run --config $profilePath;$exit=$LASTEXITCODE;if($exit -eq 0){break};$attempt++;if($attempt -ge 5){throw "Tunnel Client exited with code $exit five times; inspect its local logs and credentials, then retry."};$delay=[Math]::Pow(2,$attempt-1);Write-Warning "Tunnel Client exited with code $exit. Restarting the candidate connection in $delay second(s), attempt $attempt of 5.";Start-Sleep -Seconds $delay}
}finally{
 if($lock){$lock.Dispose();Remove-Item $lockPath -Force -ErrorAction SilentlyContinue}
 Remove-Item Env:IPB_EDITION_SETTINGS -ErrorAction SilentlyContinue
}
