$ErrorActionPreference='Stop'; $install=Read-Host 'Enter the IPB Cloud program folder'; & (Join-Path $PSScriptRoot '..\shared\Start-IPBCloudTunnel.ps1') -InstallDirectory $install

