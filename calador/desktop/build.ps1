param([string]$SdkPath, [string]$OutputRoot)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
if (-not $OutputRoot) { $OutputRoot = Join-Path $root 'build' }
if (-not $SdkPath) {
    $SdkPath = Join-Path $env:LOCALAPPDATA 'CaladorBuild\WebView2-1.0.4370.26'
    if (-not (Test-Path -LiteralPath (Join-Path $SdkPath 'lib\net462\Microsoft.Web.WebView2.Core.dll'))) {
        [IO.Directory]::CreateDirectory($SdkPath) | Out-Null
        $pkg = Join-Path $SdkPath 'sdk.zip'
        Invoke-WebRequest -Uri 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4370.26/microsoft.web.webview2.1.0.4370.26.nupkg' -OutFile $pkg
        Expand-Archive -LiteralPath $pkg -DestinationPath $SdkPath -Force
    }
}
$target = Join-Path $OutputRoot 'Calador-Windows-x64'
$web = Join-Path $target 'web'
[IO.Directory]::CreateDirectory($web) | Out-Null
$managed = Join-Path $SdkPath 'lib\net462'
$core = Join-Path $managed 'Microsoft.Web.WebView2.Core.dll'
$forms = Join-Path $managed 'Microsoft.Web.WebView2.WinForms.dll'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $compiler /nologo /target:winexe /platform:x64 /optimize+ /utf8output "/win32icon:$PSScriptRoot\Calador.ico" "/out:$target\Calador.exe" "/reference:$core" "/reference:$forms" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "$PSScriptRoot\Calador.cs"
if ($LASTEXITCODE -ne 0) { throw 'Windows 빌드 실패' }
foreach ($file in @($core,$forms,(Join-Path $SdkPath 'runtimes\win-x64\native\WebView2Loader.dll'))) {
    Copy-Item -LiteralPath $file -Destination $target -Force
}
Copy-Item -LiteralPath (Join-Path $SdkPath 'LICENSE.txt') -Destination (Join-Path $target 'WebView2-LICENSE.txt') -Force
Copy-Item -LiteralPath (Join-Path $SdkPath 'NOTICE.txt') -Destination (Join-Path $target 'WebView2-NOTICE.txt') -Force
foreach ($item in @('index.html','crest.png','game')) {
    Copy-Item -LiteralPath (Join-Path $root $item) -Destination $web -Recurse -Force
}
$downloads = Join-Path $root 'downloads'
[IO.Directory]::CreateDirectory($downloads) | Out-Null
$archive = Join-Path $downloads 'Calador-0.3.0-Windows-x64.zip'
Compress-Archive -LiteralPath $target -DestinationPath $archive -Force
Get-FileHash -LiteralPath $archive -Algorithm SHA256 | Select-Object Hash,Path
