param(
  [Parameter(Mandatory)][ValidateSet('Backup','Restore')][string]$Mode,
  [Parameter(Mandatory)][string]$EnvFile,
  [Parameter(Mandatory)][ValidatePattern('^naleta-story-[a-z0-9-]+$')][string]$Project,
  [Parameter(Mandatory)][string]$Directory
)
$ErrorActionPreference = 'Stop'
$workspacePath = Split-Path -Parent $PSScriptRoot
$configPath = (Resolve-Path -LiteralPath $EnvFile).Path
$settings = @{}
Get-Content -LiteralPath $configPath | ForEach-Object {
  if ($_ -match '^([A-Z_]+)=(.*)$') { $settings[$Matches[1]] = $Matches[2].Trim('"').Trim("'") }
}
$databaseName = $settings['POSTGRES_DB']; $databaseUser = $settings['POSTGRES_USER']
if ($databaseName -notmatch '^[a-zA-Z0-9_]+$' -or $databaseUser -notmatch '^[a-zA-Z0-9_]+$') { throw 'Nom de base ou utilisateur invalide.' }
if ($settings['COMPOSE_PROJECT_NAME'] -ne $Project) { throw 'Le projet doit correspondre au fichier environnement.' }
$backupPath = [IO.Path]::GetFullPath($Directory)
function Invoke-Compose {
  & docker compose --env-file $configPath -f "$workspacePath/compose.prod.yaml" -p $Project @args
  if ($LASTEXITCODE -ne 0) { throw 'Commande Compose échouée.' }
}
function Invoke-Docker {
  & docker @args
  if ($LASTEXITCODE -ne 0) { throw 'Commande Docker échouée.' }
}
if ($Mode -eq 'Backup') {
  if (Test-Path -LiteralPath $backupPath) { throw 'Choisissez un nouveau dossier de sauvegarde.' }
  New-Item -ItemType Directory -Path $backupPath | Out-Null
  $appWasRunning = [bool](Invoke-Compose ps --status running -q app)
  try {
    # Maintenance : aucun upload ni écriture applicative pendant les deux copies.
    if ($appWasRunning) { Invoke-Compose stop app }
    $containerId = (Invoke-Compose ps -q db).Trim()
    if (!$containerId) { throw 'Base indisponible.' }
    $dumpPath = '/tmp/naleta-' + [guid]::NewGuid().ToString('N') + '.dump'
    try {
      Invoke-Compose exec -T db pg_dump -U $databaseUser -d $databaseName -Fc -f $dumpPath
      Invoke-Docker cp "${containerId}:$dumpPath" "$backupPath/database.dump"
    } finally { Invoke-Compose exec -T db rm -f $dumpPath }
    $imageId = (Invoke-Compose images -q app | Select-Object -First 1).Trim()
    if (!$imageId) { throw 'Image applicative absente.' }
    Invoke-Docker run --rm --network none --user 0 --mount "type=volume,src=${Project}_media_data,dst=/media,readonly" --mount "type=bind,src=$backupPath,dst=/backup" --entrypoint sh $imageId -c 'tar -czf /backup/media.tgz -C /media .'
    $manifest = @{ project=$Project; database=$databaseName; createdAt=[DateTime]::UtcNow.ToString('o'); databaseSha256=(Get-FileHash -LiteralPath "$backupPath/database.dump" -Algorithm SHA256).Hash; mediaSha256=(Get-FileHash -LiteralPath "$backupPath/media.tgz" -Algorithm SHA256).Hash }
    $manifest | ConvertTo-Json | Set-Content -LiteralPath "$backupPath/manifest.json" -Encoding utf8
  } finally { if ($appWasRunning) { Invoke-Compose start app } }
} else {
  # Restauration uniquement dans une cible isolée. Aucun --clean ni effacement de volume.
  if ($Project -notmatch '^naleta-story-restore-' -or $databaseName -notmatch '^naleta_test_restore_') { throw 'Restauration réservée à un projet et une base de test restore.' }
  $manifest = Get-Content -Raw -LiteralPath "$backupPath/manifest.json" | ConvertFrom-Json
  if ((Get-FileHash -LiteralPath "$backupPath/database.dump" -Algorithm SHA256).Hash -ne $manifest.databaseSha256 -or (Get-FileHash -LiteralPath "$backupPath/media.tgz" -Algorithm SHA256).Hash -ne $manifest.mediaSha256) { throw 'Sauvegarde incomplète ou altérée.' }
  if (Invoke-Compose ps --status running -q app) { throw "Arrêtez l’application cible avant restauration." }
  $imageId = (Invoke-Compose images -q app | Select-Object -First 1)
  if (!$imageId) { throw "Construisez ou créez l’application cible avant restauration." }
  # Refuser un volume déjà occupé avant toute restauration SQL. L’extraction revérifie la cible.
  Invoke-Docker run --rm --network none --user 0 --mount "type=volume,src=${Project}_media_data,dst=/media,readonly" --entrypoint sh $imageId -c 'entries=$(ls -A /media) || exit 1; if [ -n "$entries" ]; then echo "Le volume média cible doit être vide." >&2; exit 1; fi'
  Invoke-Compose up -d db
  $containerId = (Invoke-Compose ps -q db).Trim()
  $ready = $false
  for ($attempt=0; $attempt -lt 30; $attempt++) {
    & docker exec $containerId pg_isready -U $databaseUser -d $databaseName *> $null
    if ($LASTEXITCODE -eq 0) { $ready=$true; break }; Start-Sleep -Seconds 1
  }
  if (!$ready) { throw 'PostgreSQL ne répond pas.' }
  $tables = Invoke-Compose exec -T db psql -U $databaseUser -d $databaseName -Atc "SELECT count(*) FROM pg_tables WHERE schemaname='public'"
  if ([int]$tables -ne 0) { throw 'La base cible doit être vide. Aucun remplacement automatique.' }
  $dumpPath = '/tmp/naleta-restore-' + [guid]::NewGuid().ToString('N') + '.dump'
  try {
    Invoke-Docker cp "$backupPath/database.dump" "${containerId}:$dumpPath"
    Invoke-Compose exec -T db pg_restore -U $databaseUser -d $databaseName --no-owner --no-acl --single-transaction --exit-on-error $dumpPath
  } finally { Invoke-Compose exec -T db rm -f $dumpPath }
  Invoke-Docker run --rm --network none --user 0 --mount "type=volume,src=${Project}_media_data,dst=/media" --mount "type=bind,src=$backupPath,dst=/backup,readonly" --entrypoint sh $imageId -c 'entries=$(ls -A /media) || exit 1; test -z "$entries" && tar -xzf /backup/media.tgz -C /media && chown -R 1001:1001 /media'
  Write-Output "Base et médias restaurés. Démarrez l’application et vérifiez les contenus."
}
