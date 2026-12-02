param([Parameter(Mandatory=$true)][ValidateSet('Cloud','PrivateNetwork')][string]$Edition,[Parameter(Mandatory=$true)][string]$InstallDirectory)
$ErrorActionPreference='Stop';$settingsPath=Join-Path $env:LOCALAPPDATA ("IndependentPCBridge\"+$Edition+'\edition-settings.json');$settings=Get-Content $settingsPath -Raw|ConvertFrom-Json
$InstallDirectory=[IO.Path]::GetFullPath($InstallDirectory);if([IO.Path]::GetFullPath($settings.programDirectory) -ne $InstallDirectory){throw 'Program directory does not match this edition user data.'}
$policy=Get-Content (Join-Path $settings.coreDirectory 'edition-runtime-policy.json') -Raw|ConvertFrom-Json;$matrix=Import-Csv (Join-Path $settings.catalogDirectory '71-tool-capability-matrix.csv')
$available=@($policy.userEnableableTools);if(!$available.Count){throw 'No tools have passed the candidate smoke-test allowlist.'}
Write-Host 'Only these read-only tools passed the current isolated MCP smoke suite. All other 59 tools remain blocked.'
for($i=0;$i -lt $available.Count;$i++){$row=$matrix|Where-Object name -eq $available[$i];Write-Host ("{0}. {1} — {2}" -f ($i+1),$available[$i],$row.function)}
$oldPath=Join-Path $settings.dataDirectory 'enabled-tools.json';$old=@();if(Test-Path $oldPath){try{$old=@((Get-Content $oldPath -Raw|ConvertFrom-Json).enabledTools)}catch{throw 'Current tool grant file is invalid; refusing to overwrite.'}}
Write-Host ("Currently enabled: {0}" -f $(if($old.Count){$old -join ', '}else{'none'}))
$answer=Read-Host 'Enter comma-separated tool numbers to allow, or 0 for none';$selected=@()
if($answer.Trim() -and $answer.Trim() -ne '0'){foreach($part in $answer.Split(',')){$n=0;if(![int]::TryParse($part.Trim(),[ref]$n) -or $n -lt 1 -or $n -gt $available.Count){throw 'Selection contains an invalid tool number.'};$selected+=$available[$n-1]}}
$selected=@($selected|Select-Object -Unique);$temp=$oldPath+'.new';$json=@{enabledTools=$selected;updatedAtUtc=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json -Depth 3;[IO.File]::WriteAllText($temp,$json,[Text.UTF8Encoding]::new($false));Move-Item -LiteralPath $temp -Destination $oldPath -Force
Write-Host ("Saved {0} explicit local tool grant(s). Restart IPB for the new list to take effect." -f $selected.Count)
