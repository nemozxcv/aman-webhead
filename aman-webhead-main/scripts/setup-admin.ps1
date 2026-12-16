$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot

Write-Host "AmanWebHead Admin Setup" -ForegroundColor Cyan
Write-Host "This creates or updates .env.local without removing other environment settings.`n"

$username = Read-Host "Admin username (press Enter for aman)"
if ([string]::IsNullOrWhiteSpace($username)) { $username = "aman" }
if ($username -notmatch '^[A-Za-z0-9_.-]{1,60}$') {
    throw "Username may contain only letters, numbers, dots, underscores and hyphens."
}

$securePassword = Read-Host "Choose an admin password (minimum 12 characters)" -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
    $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
}

if ($password.Length -lt 12) {
    throw "Password must contain at least 12 characters. Run the setup script again."
}

$randomBytes = New-Object byte[] 48
$random = [Security.Cryptography.RandomNumberGenerator]::Create()
try {
    $random.GetBytes($randomBytes)
}
finally {
    $random.Dispose()
}
$sessionSecret = [BitConverter]::ToString($randomBytes).Replace("-", "").ToLower()

$envPath = Join-Path $projectRoot ".env.local"
$lines = @()
if (Test-Path $envPath) {
    $lines = @(Get-Content -LiteralPath $envPath | Where-Object {
        $_ -notmatch '^\s*ADMIN_USERNAME\s*=' -and
        $_ -notmatch '^\s*ADMIN_PASSWORD\s*=' -and
        $_ -notmatch '^\s*ADMIN_PASSWORD_BASE64\s*=' -and
        $_ -notmatch '^\s*ADMIN_SESSION_SECRET\s*='
    })
}

$lines += "ADMIN_USERNAME=$username"
$passwordBase64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($password))
$lines += "ADMIN_PASSWORD_BASE64=$passwordBase64"
$lines += "ADMIN_SESSION_SECRET=$sessionSecret"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($envPath, (($lines -join [Environment]::NewLine) + [Environment]::NewLine), $utf8NoBom)

$password = $null
$securePassword.Dispose()
Write-Host "`nAdmin credentials saved to .env.local." -ForegroundColor Green
Write-Host "The password is not printed. Keep .env.local private; it is ignored by Git."
Write-Host "Restart Next.js with: npm run dev"
Write-Host "Then open /admin on the local URL printed by Next.js."
