# Copies the timer page from ..\cube-timer into web\ for the desktop app, and bundles its
# Google Fonts locally so the app looks the same with no internet connection.
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$src = Join-Path $here '..'
$web = Join-Path $here 'web'
if (Test-Path $web) { Remove-Item -Recurse -Force $web }
New-Item -ItemType Directory -Force $web, (Join-Path $web 'fonts'), (Join-Path $here 'build') | Out-Null
foreach ($i in 'index.html', 'icons', 'vendor') { Copy-Item -Recurse -Force (Join-Path $src $i) $web }
Copy-Item -Force (Join-Path $src 'icons\icon-512.png') (Join-Path $here 'build\icon.png')

$html = [IO.File]::ReadAllText((Join-Path $web 'index.html'))
$m = [regex]::Match($html, '<link href="(https://fonts\.googleapis\.com/css2\?[^"]+)" rel="stylesheet">')
if ($m.Success) {
  $ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
  $cssUrl = [Net.WebUtility]::HtmlDecode($m.Groups[1].Value)
  $css = (Invoke-WebRequest -UseBasicParsing -Uri $cssUrl -UserAgent $ua).Content
  $n = 0
  $css = [regex]::Replace($css, 'url\((https://fonts\.gstatic\.com/[^)]+)\)', {
    param($x)
    $script:n++
    $name = 'f' + $script:n + '.woff2'
    Invoke-WebRequest -UseBasicParsing -Uri $x.Groups[1].Value -OutFile (Join-Path $web "fonts\$name")
    "url($name)"
  })
  [IO.File]::WriteAllText((Join-Path $web 'fonts\fonts.css'), $css, (New-Object Text.UTF8Encoding $false))
  $html = $html.Replace($m.Value, '<link href="fonts/fonts.css" rel="stylesheet">')
  $html = $html -replace '<link rel="preconnect" href="https://fonts\.(googleapis|gstatic)\.com"( crossorigin)?>\r?\n', ''
  [IO.File]::WriteAllText((Join-Path $web 'index.html'), $html, (New-Object Text.UTF8Encoding $false))
  Write-Output "fonts bundled: $n files"
}
Write-Output "web synced"
