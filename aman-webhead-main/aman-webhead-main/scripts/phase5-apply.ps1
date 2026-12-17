$ErrorActionPreference = "Stop"
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$backupRoot = Join-Path $projectRoot ".backup\phase5-metadata-files"
New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null

# App Router metadata files automatically add generated image/icon tags.
# Move them to a project-level backup so CMS-managed metadata from
# generateMetadata() can choose the icon and social-preview paths.
$files = @(
    "app\opengraph-image.tsx",
    "app\twitter-image.tsx",
    "app\icon.png",
    "app\apple-icon.png"
)

foreach ($relative in $files) {
    $source = Join-Path $projectRoot $relative
    $destination = Join-Path $backupRoot ([IO.Path]::GetFileName($relative))
    if (Test-Path -LiteralPath $source) {
        if (Test-Path -LiteralPath $destination) {
            throw "A backup already exists at $destination. Review it before applying Phase 5 again."
        }
        Move-Item -LiteralPath $source -Destination $destination
        Write-Host "Backed up $relative" -ForegroundColor DarkGray
    }
}

Write-Host "Phase 5 metadata routes are enabled. Original files are preserved in .backup\phase5-metadata-files." -ForegroundColor Green
