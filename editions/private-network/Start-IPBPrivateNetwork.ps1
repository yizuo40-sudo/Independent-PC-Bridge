$ErrorActionPreference='Stop'; $install=Read-Host 'Enter the IPB PrivateNetwork program folder'; & (Join-Path $PSScriptRoot '..\shared\Start-IPBEdition.ps1') -Edition 'PrivateNetwork' -InstallDirectory $install

