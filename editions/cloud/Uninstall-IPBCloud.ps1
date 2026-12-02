$ErrorActionPreference='Stop'; $install=Read-Host 'Enter the IPB Cloud program folder'; & (Join-Path $PSScriptRoot '..\shared\Uninstall-IPBEdition.ps1') -Edition 'Cloud' -InstallDirectory $install

