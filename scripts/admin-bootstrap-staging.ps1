$ErrorActionPreference = 'Stop'
$workspace = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $workspace
$Host.UI.RawUI.WindowTitle = 'Naleta — premier administrateur du staging'

function Read-PlainSecret([string] $Prompt) {
    $secure = Read-Host $Prompt -AsSecureString
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
    finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
        $secure.Dispose()
    }
}

try {
    if (-not (Test-Path -LiteralPath '.env.staging.local')) {
        throw 'Configuration staging absente. Restaurez le fichier .env.staging.local.'
    }
    Write-Host 'Créer le premier administrateur' -ForegroundColor Cyan
    Write-Host 'Cible : Neon / naleta_staging'
    Write-Host 'Le mot de passe reste masqué et ne sera pas enregistré dans un fichier.'
    Write-Host ''
    do {
        $email = (Read-Host 'Adresse email').Trim().ToLowerInvariant()
        if ($email -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$') {
            Write-Host 'Adresse invalide. Saisissez une adresse email complète.' -ForegroundColor Yellow
        }
    } until ($email -match '^[^\s@]+@[^\s@]+\.[^\s@]+$')
    do {
        $password = Read-PlainSecret 'Mot de passe temporaire (14 à 128 caractères)'
        $confirmation = Read-PlainSecret 'Confirmer le mot de passe'
        $valid = $password.Length -ge 14 -and $password.Length -le 128 -and $password -ceq $confirmation
        if (-not $valid) {
            Write-Host 'Mots de passe différents ou trop courts. Recommencez la saisie.' -ForegroundColor Yellow
        }
        $confirmation = $null
    } until ($valid)
    $env:BOOTSTRAP_ADMIN_EMAIL = $email
    $env:BOOTSTRAP_ADMIN_PASSWORD = $password
    $password = $null
    & node --env-file=.env.staging.local node_modules/tsx/dist/cli.mjs scripts/admin-bootstrap.ts --staging
    if ($LASTEXITCODE -ne 0) { throw 'Création interrompue. Vérifiez la connexion Neon et réessayez.' }
    Write-Host ''
    Write-Host 'Bootstrap terminé. Ouvrez https://naleta-staging.vercel.app/connexion' -ForegroundColor Green
    Write-Host 'Remplacez le mot de passe temporaire à la première connexion.'
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
} finally {
    Remove-Item Env:BOOTSTRAP_ADMIN_EMAIL -ErrorAction SilentlyContinue
    Remove-Item Env:BOOTSTRAP_ADMIN_PASSWORD -ErrorAction SilentlyContinue
    $email = $null
    $password = $null
    $confirmation = $null
    Write-Host ''
    [void](Read-Host 'Appuyer sur Entrée pour fermer')
}
