param(
    [Parameter(Mandatory = $true)][string]$AppDir,
    [Parameter(Mandatory = $true)][string]$DataDir,
    [switch]$KeepData
)

$ErrorActionPreference = 'Stop'

$AppDir = (Resolve-Path -LiteralPath $AppDir -ErrorAction SilentlyContinue).Path

if (-not $AppDir) { $AppDir = $DataDir }

$DataDir = [System.IO.Path]::GetFullPath($DataDir)
$LogFile = Join-Path $DataDir 'uninstall.log'
$PgBin = Join-Path $AppDir 'pgsql\bin'

New-Item -ItemType Directory -Force -Path $DataDir | Out-Null
Add-Content -LiteralPath $LogFile -Value ("Penghapusan KOPINKA - " + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')) -Encoding UTF8

function Catat([string]$pesan) {
    Add-Content -LiteralPath $LogFile -Value ("[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $pesan) -Encoding UTF8
}

function Hentikan-Layanan([string]$nama) {
    $layanan = Get-Service -Name $nama -ErrorAction SilentlyContinue

    if (-not $layanan) { return }

    Catat ("Menghentikan layanan {0}..." -f $nama)

    try {
        Stop-Service -Name $nama -Force -ErrorAction Stop
    }
    catch {
        Catat ("Peringatan: {0}" -f $_.Exception.Message)
    }

    for ($i = 0; $i -lt 30; $i++) {
        $layanan = Get-Service -Name $nama -ErrorAction SilentlyContinue

        if (-not $layanan -or $layanan.Status -eq 'Stopped') { break }
        Start-Sleep -Seconds 1
    }
}

function Hapus-Layanan([string]$nama) {
    if (-not (Get-Service -Name $nama -ErrorAction SilentlyContinue)) { return }

    Hentikan-Layanan $nama
    Catat ("Menghapus layanan {0}..." -f $nama)
    & sc.exe delete $nama 2>&1 | ForEach-Object { if ($_) { Catat ([string]$_) } }
    Start-Sleep -Seconds 2
}

Hapus-Layanan 'KOPINKA'

$pgCtl = Join-Path $PgBin 'pg_ctl.exe'

if (Test-Path -LiteralPath $pgCtl) {
    Hentikan-Layanan 'KOPINKA-PostgreSQL'
    Catat 'Membatalkan pendaftaran layanan PostgreSQL...'

    try {
        & $pgCtl unregister -N 'KOPINKA-PostgreSQL' 2>&1 | ForEach-Object { if ($_) { Catat ([string]$_) } }
    }
    catch {
        Catat ("Peringatan: {0}" -f $_.Exception.Message)
    }
}

Hapus-Layanan 'KOPINKA-PostgreSQL'

$serviceXml = Join-Path $AppDir 'KOPINKA-Service.xml'
Remove-Item -LiteralPath $serviceXml -Force -ErrorAction SilentlyContinue

if ($KeepData) {
    Catat 'Data pengguna dipertahankan.'

    $envFile = Join-Path $AppDir '.env'

    if (Test-Path -LiteralPath $envFile) {
        Copy-Item -LiteralPath $envFile -Destination (Join-Path $DataDir '.env') -Force
    }

    $cadangan = Join-Path $AppDir 'storage\backups'

    if (Test-Path -LiteralPath $cadangan) {
        New-Item -ItemType Directory -Force -Path (Join-Path $DataDir 'backups') | Out-Null
        Copy-Item -Path (Join-Path $cadangan '*') -Destination (Join-Path $DataDir 'backups') -Force -ErrorAction SilentlyContinue
    }
}
else {
    Remove-Item -LiteralPath (Join-Path $AppDir '.env') -Force -ErrorAction SilentlyContinue
    Catat ("Menghapus data di {0}..." -f $DataDir)

    if (Test-Path -LiteralPath (Join-Path $DataDir 'pgsql')) {
        & icacls.exe (Join-Path $DataDir 'pgsql') /reset /T /C /Q | Out-Null
    }

    Remove-Item -LiteralPath $DataDir -Recurse -Force -ErrorAction SilentlyContinue
}

Catat 'Penghapusan selesai.'
