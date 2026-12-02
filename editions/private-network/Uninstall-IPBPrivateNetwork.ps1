$ErrorActionPreference='Stop'; $install=Read-Host 'Enter the IPB PrivateNetwork program folder'; $disable=Join-Path $PSScriptRoot 'Disable-IPBPrivateNetwork.ps1'; if(Test-Path (Join-Path $env:LOCALAPPDATA 'IndependentPCBridge\PrivateNetwork\edition-settings.json')){& $disable}; & (Join-Path $PSScriptRoot '..\shared\Uninstall-IPBEdition.ps1') -Edition 'PrivateNetwork' -InstallDirectory $install

