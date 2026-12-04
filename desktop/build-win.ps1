param([string]$Archive = '', [string]$OutputDirectory = '')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$version = '45.6.1'
$sha256 = 'e7677a96d51a3c6f4eb6b3d9fc68600f50720e31b9d9ce2f5afab1bbe091348d'
if (!$OutputDirectory) { $OutputDirectory = Join-Path $root 'build/TwoRealms-win-x64' }
if (!$Archive) {
  $Archive = Join-Path ([System.IO.Path]::GetTempPath()) "two-realms-electron-v$version-x64.zip"
  if (!(Test-Path -LiteralPath $Archive)) {
    $uri = "https://github.com/electron/electron/releases/download/v$version/electron-v$version-win32-x64.zip"
    Invoke-WebRequest -UseBasicParsing -Uri $uri -OutFile $Archive
  }
}
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $Archive).Hash -ne $sha256) { throw 'Electron archive checksum mismatch.' }
if (Test-Path -LiteralPath $OutputDirectory) { throw 'Choose an unused -OutputDirectory for the new build.' }
[System.IO.Directory]::CreateDirectory($OutputDirectory) | Out-Null
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::ExtractToDirectory($Archive, $OutputDirectory)
$appPath = Join-Path $OutputDirectory 'resources/app'
[System.IO.Directory]::CreateDirectory($appPath) | Out-Null
foreach ($item in @('index.html','knight-viewer.html','style.css','src','package.json')) {
  Copy-Item -LiteralPath (Join-Path $root $item) -Destination $appPath -Recurse
}
[System.IO.Directory]::CreateDirectory((Join-Path $appPath 'desktop')) | Out-Null
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'main.cjs') -Destination (Join-Path $appPath 'desktop')
Rename-Item -LiteralPath (Join-Path $OutputDirectory 'electron.exe') -NewName 'TwoRealms.exe'
Get-Item -LiteralPath (Join-Path $OutputDirectory 'TwoRealms.exe') | Select-Object -ExpandProperty FullName
