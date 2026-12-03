$ErrorActionPreference = 'Stop'
$publishDir = Join-Path $PSScriptRoot 'publish'
$project = Join-Path $PSScriptRoot 'MAISON.Admin/MAISON.Admin.csproj'
$archive = Join-Path $PSScriptRoot 'MAISON_Admin_Windows.zip'
dotnet publish $project -c Release -r win-x64 --self-contained true -o $publishDir
if ($LASTEXITCODE -ne 0) { throw 'A WPF fordítás nem sikerült.' }
Copy-Item (Join-Path $PSScriptRoot 'OLVASS_EL.md') (Join-Path $publishDir 'OLVASS_EL.md') -Force
Compress-Archive -Path (Join-Path $publishDir '*') -DestinationPath $archive -Force
Write-Host "Kész: $archive"
