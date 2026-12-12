$ErrorActionPreference='Stop'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $compiler /nologo /codepage:65001 /target:winexe /platform:anycpu /win32icon:assets\classic.ico /resource:dist\index.html,tidebell.html /out:dist\Tidebell.exe /reference:System.Windows.Forms.dll tools\Launcher.cs
if ($LASTEXITCODE -ne 0) {throw 'Build failed'}
$path=(Resolve-Path -LiteralPath 'dist\Tidebell.exe').Path
$check=Start-Process -FilePath $path -WindowStyle Hidden -ArgumentList '--verify','dist\index.html' -PassThru -Wait
if ($check.ExitCode -ne 0) {throw 'Embedded HTML mismatch'}
Write-Output 'Embedded offline game matches dist\index.html'
