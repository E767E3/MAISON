$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$publishDir = Join-Path $projectRoot 'desktop/publish'
$archive = Join-Path $projectRoot 'downloads/MAISON_Admin_Windows.zip'
# .NET 10 SDK szükséges a fejlesztő gépén; a kész csomag saját futtatókörnyezetet tartalmaz.
dotnet publish (Join-Path $projectRoot 'desktop/MAISON.Admin/MAISON.Admin.csproj') -c Release -r win-x64 --self-contained true -o $publishDir
if ($LASTEXITCODE -ne 0) { throw 'A WPF fordítás nem sikerült.' }
Copy-Item (Join-Path $projectRoot 'desktop/OLVASS_EL.txt') (Join-Path $publishDir 'OLVASS_EL.txt') -Force
New-Item -ItemType Directory -Force (Split-Path $archive) | Out-Null
Compress-Archive -Path (Join-Path $publishDir '*') -DestinationPath $archive -Force
Write-Host "Kész: $archive"
