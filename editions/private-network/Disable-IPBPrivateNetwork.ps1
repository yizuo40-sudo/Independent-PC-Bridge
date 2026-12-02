$ErrorActionPreference='Stop';$install=Read-Host 'Enter the IPB Private Network program folder';& (Join-Path $PSScriptRoot '..\shared\Disable-IPBPrivateNetwork.ps1') -InstallDirectory $install
