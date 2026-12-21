param(
    [Parameter(Mandatory = $true)][string]$AppDir,
    [Parameter(Mandatory = $true)][string]$DataDir
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$AppDir = (Resolve-Path -LiteralPath $AppDir).Path
$DataDir = [System.IO.Path]::GetFullPath($DataDir)

$PgBin = Join-Path $AppDir 'pgsql\bin'
$PgData = Join-Path $DataDir 'pgsql'
$Storage = Join-Path $AppDir 'storage'
$EnvFile = Join-Path $AppDir '.env'
$Exe = Join-Path $AppDir 'koperasi-rust.exe'
$LogFile = Join-Path $DataDir 'install.log'
$AppServiceExe = Join-Path $AppDir 'KOPINKA-Service.exe'
$AppServiceName = 'KOPINKA'
$PgServiceName = 'KOPINKA-PostgreSQL'

New-Item -ItemType Directory -Force -Path $DataDir | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $DataDir 'logs') | Out-Null
New-Item -ItemType Directory -Force -Path $Storage | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $Storage 'logs') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $Storage 'backups') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $Storage 'app\private') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $Storage 'framework\sessions') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $Storage 'framework\cache') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $Storage 'framework\views') | Out-Null

Set-Content -Path $LogFile -Value ("Instalasi KOPINKA - " + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')) -Encoding UTF8

function Catat([string]$pesan) {
    Add-Content -LiteralPath $LogFile -Value ("[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $pesan) -Encoding UTF8
}

$script:GagalTercatat = $false

function Gagal([string]$pesan) {
    $script:GagalTercatat = $true
    Catat ("GAGAL: " + $pesan)
    throw $pesan
}

trap {
    if (-not $script:GagalTercatat) {
        Catat ("GAGAL: " + $_.Exception.Message)
    }

    exit 1
}

function Jalankan([string]$file, [string[]]$argumen) {
    Catat ("> {0} {1}" -f $file, ($argumen -join ' '))
    $sebelum = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'

    try {
        $output = & $file @argumen 2>&1 | ForEach-Object { [string]$_ }
    }
    finally {
        $ErrorActionPreference = $sebelum
    }

    foreach ($baris in $output) {
        if ($baris) { Catat $baris }
    }

    if ($LASTEXITCODE -ne 0) {
        Gagal ("Perintah gagal (kode {0}): {1}" -f $LASTEXITCODE, $file)
    }
}

function Port-Kosong([int]$port) {
    try {
        $listener = New-Object System.Net.Sockets.TcpListener -ArgumentList @([System.Net.IPAddress]::Loopback, $port)
        $listener.Start()
        $listener.Stop()

        return $true
    }
    catch {
        return $false
    }
}

function Tunggu-Port([int]$port, [int]$detik = 60) {
    for ($i = 0; $i -lt $detik; $i++) {
        if (-not (Port-Kosong $port)) { return $true }
        Start-Sleep -Seconds 1
    }

    return $false
}

function Tunggu-Aplikasi([int]$detik = 90) {
    for ($i = 0; $i -lt $detik; $i++) {
        try {
            $res = Invoke-WebRequest -Uri 'http://127.0.0.1:8000/up' -UseBasicParsing -TimeoutSec 2

            if ($res.StatusCode -eq 200) { return $true }
        }
        catch {
            # Layanan masih mulai; coba lagi.
        }

        Start-Sleep -Seconds 1
    }

    return $false
}

function Baca-Env([string]$kunci) {
    if (-not (Test-Path -LiteralPath $EnvFile)) { return $null }

    $baris = Get-Content -LiteralPath $EnvFile | Where-Object { $_ -match "^\s*$([regex]::Escape($kunci))\s*=" } | Select-Object -First 1

    if (-not $baris) { return $null }

    $nilai = (($baris -split '=', 2)[1]).Trim()

    if ($nilai.Length -ge 2 -and (($nilai.StartsWith('"') -and $nilai.EndsWith('"')) -or ($nilai.StartsWith("'") -and $nilai.EndsWith("'")))) {
        $nilai = $nilai.Substring(1, $nilai.Length - 2)
    }

    return $nilai
}

function Hentikan-Layanan([string]$nama) {
    $layanan = Get-Service -Name $nama -ErrorAction SilentlyContinue

    if (-not $layanan) { return }

    Catat ("Menghentikan layanan {0}..." -f $nama)

    try {
        Stop-Service -Name $nama -Force -ErrorAction Stop
    }
    catch {
        Catat ("Peringatan menghentikan {0}: {1}" -f $nama, $_.Exception.Message)
    }

    for ($i = 0; $i -lt 30; $i++) {
        $layanan = Get-Service -Name $nama -ErrorAction SilentlyContinue

        if (-not $layanan -or $layanan.Status -eq 'Stopped') { break }
        Start-Sleep -Seconds 1
    }
}

function Hapus-Layanan([string]$nama) {
    $layanan = Get-Service -Name $nama -ErrorAction SilentlyContinue

    if (-not $layanan) { return }

    Hentikan-Layanan $nama
    Catat ("Menghapus layanan lama {0}..." -f $nama)
    & sc.exe delete $nama 2>&1 | ForEach-Object { if ($_) { Catat ([string]$_) } }
    Start-Sleep -Seconds 2
}

function Beri-Izin([string]$path) {
    if (-not (Test-Path -LiteralPath $path)) { return }

    # SYSTEM dan NetworkService (akun layanan PostgreSQL) memerlukan akses penuh.
    & icacls.exe $path /grant '*S-1-5-18:(OI)(CI)F' '*S-1-5-20:(OI)(CI)F' /T /C /Q | Out-Null
}

if (-not (Test-Path -LiteralPath $Exe)) { Gagal "koperasi-rust.exe tidak ditemukan di $AppDir." }
if (-not (Test-Path -LiteralPath (Join-Path $PgBin 'initdb.exe'))) { Gagal "PostgreSQL tidak ditemukan di $PgBin." }
if (-not (Test-Path -LiteralPath $AppServiceExe)) { Gagal 'WinSW service wrapper tidak ditemukan.' }

$pgCtl = Join-Path $PgBin 'pg_ctl.exe'
$psql = Join-Path $PgBin 'psql.exe'
$createdb = Join-Path $PgBin 'createdb.exe'

Catat 'Menghentikan layanan KOPINKA yang sudah ada (bila ada).'
Hapus-Layanan $AppServiceName
Hapus-Layanan $PgServiceName

$dbPassword = $null
$dbPort = $null
$envLama = Baca-Env 'DATABASE_URL'

if ($envLama -match '^postgres://postgres:([^@]+)@[^:]+:(\d+)/([^/?]+)') {
    $dbPassword = [System.Uri]::UnescapeDataString($Matches[1])
    $dbPort = [int]$Matches[2]
    Catat ("Menggunakan konfigurasi database yang sudah ada pada port {0}." -f $dbPort)
}

if (-not $dbPassword) {
    $alfabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
    $dbPassword = -join (1..32 | ForEach-Object { $alfabet[(Get-Random -Maximum $alfabet.Length)] })
}

if (-not $dbPort) {
    $dbPort = 5433

    while ($dbPort -le 5443 -and -not (Port-Kosong $dbPort)) {
        $dbPort++
    }

    if ($dbPort -gt 5443) { Gagal 'Tidak ada port database yang tersedia antara 5433 dan 5443.' }
}

$fresh = -not (Test-Path -LiteralPath (Join-Path $PgData 'PG_VERSION'))

if ($fresh) {
    Catat ("Menyiapkan database PostgreSQL baru pada port {0}..." -f $dbPort)
    New-Item -ItemType Directory -Force -Path $PgData | Out-Null
    $pwFile = Join-Path $DataDir 'pg-password.tmp'

    try {
        [System.IO.File]::WriteAllText($pwFile, $dbPassword, [System.Text.Encoding]::ASCII)
        Jalankan (Join-Path $PgBin 'initdb.exe') @(
            '-D', $PgData,
            '-U', 'postgres',
            ('--pwfile=' + $pwFile),
            '--auth-host=scram-sha-256',
            '--encoding=UTF8'
        )
    }
    finally {
        Remove-Item -LiteralPath $pwFile -Force -ErrorAction SilentlyContinue
    }

    Add-Content -LiteralPath (Join-Path $PgData 'postgresql.conf') -Encoding ASCII -Value @(
        '',
        '# Konfigurasi KOPINKA',
        ('port = {0}' -f $dbPort),
        "listen_addresses = '127.0.0.1'"
    )
}
else {
    Catat 'Data PostgreSQL sudah ada; data lama dipertahankan.'
}

Beri-Izin $DataDir
Beri-Izin $Storage

Catat 'Mendaftarkan layanan PostgreSQL...'
Jalankan $pgCtl @(
    'register',
    '-N', $PgServiceName,
    '-D', $PgData,
    '-S', 'auto',
    '-U', 'NT AUTHORITY\NetworkService'
)

Catat 'Menjalankan layanan PostgreSQL...'
Start-Service -Name $PgServiceName

if (-not (Tunggu-Port $dbPort 90)) {
    Gagal ("Layanan PostgreSQL tidak siap pada port {0}. Lihat log di {1}." -f $dbPort, (Join-Path $DataDir 'logs'))
}

try {
    $env:PGPASSWORD = $dbPassword
    $env:PGCONNECT_TIMEOUT = '15'
    $cekBasis = & $psql '-w' '-h' '127.0.0.1' '-p' "$dbPort" '-U' 'postgres' '-d' 'postgres' '-tAc' "SELECT 1 FROM pg_database WHERE datname='pengadaan_atk'"

    if (($cekBasis | Out-String).Trim() -ne '1') {
        Jalankan $createdb @('-w', '-h', '127.0.0.1', '-p', "$dbPort", '-U', 'postgres', 'pengadaan_atk')
    }

    if ((-not (Test-Path -LiteralPath $EnvFile)) -and (Test-Path -LiteralPath (Join-Path $DataDir '.env'))) {
        Catat 'Memulihkan konfigurasi .env dari instalasi sebelumnya...'
        Copy-Item -LiteralPath (Join-Path $DataDir '.env') -Destination $EnvFile -Force
    }

    if (-not (Test-Path -LiteralPath $EnvFile)) {
        Catat 'Membuat file konfigurasi .env...'
        $template = Get-Content -LiteralPath (Join-Path $AppDir 'installer\env.template') -Raw
        $isi = $template.
            Replace('__DB_PASSWORD__', $dbPassword).
            Replace('__DB_PORT__', "$dbPort").
            Replace('__PG_BIN__', $PgBin.Replace('\', '/'))
        [System.IO.File]::WriteAllText($EnvFile, $isi, (New-Object System.Text.UTF8Encoding($false)))
    }
    else {
        Catat 'File .env sudah ada; konfigurasi lama dipertahankan.'
    }

    $cadanganLama = Join-Path $DataDir 'backups'

    if (Test-Path -LiteralPath $cadanganLama) {
        Catat 'Memulihkan cadangan database dari instalasi sebelumnya...'
        Copy-Item -Path (Join-Path $cadanganLama '*') -Destination (Join-Path $Storage 'backups') -Force -ErrorAction SilentlyContinue
    }

    Push-Location -LiteralPath $AppDir

    try {
        $isiEnv = Get-Content -LiteralPath $EnvFile -Raw
        $tambahan = @()

        if ($isiEnv -notmatch '(?m)^KOPINKA_INSTALLED=') {
            $tambahan += 'KOPINKA_INSTALLED=1'
        }

        if ($isiEnv -notmatch '(?m)^PG_BIN=') {
            $tambahan += ('PG_BIN="' + $PgBin.Replace('\', '/') + '"')
        }

        if ($tambahan.Count -gt 0) {
            [System.IO.File]::AppendAllText($EnvFile, ("`r`n" + ($tambahan -join "`r`n") + "`r`n"), (New-Object System.Text.UTF8Encoding($false)))
            $isiEnv = Get-Content -LiteralPath $EnvFile -Raw
        }

        if ($isiEnv -notmatch '(?m)^APP_KEY=base64:') {
            Catat 'Membuat APP_KEY...'
            Jalankan $Exe @('key:generate')
        }

        Catat 'Menjalankan migrasi database...'
        Jalankan $Exe @('migrate', '--force', '-n')

        if ($fresh) {
            Catat 'Mengisi data awal dan akun administrator...'
            Jalankan $Exe @('db:seed', '--force', '-n')
        }
    }
    finally {
        Pop-Location
    }
}
finally {
    Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:\PGCONNECT_TIMEOUT -ErrorAction SilentlyContinue
}

$appXml = Get-Content -LiteralPath (Join-Path $AppDir 'installer\KOPINKA-Service.xml.template') -Raw
[System.IO.File]::WriteAllText((Join-Path $AppDir 'KOPINKA-Service.xml'), $appXml, (New-Object System.Text.UTF8Encoding($false)))

Catat 'Memasang layanan aplikasi...'
Jalankan $AppServiceExe @('install')
Start-Sleep -Seconds 1

Catat 'Menjalankan layanan aplikasi...'
Start-Service -Name $AppServiceName

if (-not (Tunggu-Aplikasi 120)) {
    Gagal ('Aplikasi tidak merespons di http://127.0.0.1:8000. Lihat log: ' + (Join-Path $Storage 'logs'))
}

Set-Content -LiteralPath (Join-Path $DataDir 'installed.txt') -Encoding UTF8 -Value @(
    ('Terpasang: ' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')),
    ('Aplikasi: ' + $AppDir),
    ('Database: ' + $PgData),
    ('Port database: ' + $dbPort),
    'Akun awal: admin@kopin.id / admin123 (segera ganti password)'
)

Catat 'Instalasi selesai.'
