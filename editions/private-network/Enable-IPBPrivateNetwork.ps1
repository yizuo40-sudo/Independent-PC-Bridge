$ErrorActionPreference='Stop';$install=Read-Host 'Enter the IPB Private Network program folder';& (Join-Path $PSScriptRoot '..\shared\Enable-IPBPrivateNetwork.ps1') -InstallDirectory $install
