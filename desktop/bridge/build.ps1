# Compiles GanBridge.cs into bin\gan-bridge.exe with the C# compiler that ships with Windows (.NET Framework 4.x).
# No SDK needed. The exe uses Windows' own Bluetooth LE (WinRT) APIs.
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$fw = [Runtime.InteropServices.RuntimeEnvironment]::GetRuntimeDirectory()
$csc = Join-Path $fw 'csc.exe'
$md = Join-Path $env:WINDIR 'System32\WinMetadata'
$refs = @(
  (Join-Path $md 'Windows.Devices.winmd'), (Join-Path $md 'Windows.Foundation.winmd'), (Join-Path $md 'Windows.Storage.winmd'),
  (Join-Path $fw 'System.Runtime.dll'), (Join-Path $fw 'System.Runtime.WindowsRuntime.dll'),
  (Join-Path $fw 'System.Runtime.InteropServices.WindowsRuntime.dll'), (Join-Path $fw 'System.Threading.Tasks.dll')
) | Where-Object { Test-Path $_ }
$out = Join-Path $here '..\bin'
New-Item -ItemType Directory -Force $out | Out-Null
$args = @('/nologo', '/target:exe', '/platform:anycpu', '/optimize+', "/out:$(Join-Path $out 'gan-bridge.exe')") + ($refs | ForEach-Object { "/reference:$_" }) + @((Join-Path $here 'GanBridge.cs'))
& $csc @args
if ($LASTEXITCODE -ne 0) { throw "csc failed ($LASTEXITCODE)" }
Write-Output "built $(Join-Path $out 'gan-bridge.exe')"
