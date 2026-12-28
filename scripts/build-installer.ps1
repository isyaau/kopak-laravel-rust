param(
    [string]$PostgresSource = '',
    [string]$Version = '',
    [switch]$SkipFrontend,
    [switch]$SkipPgsql,
    [switch]$Publish,
    [string]$ReleaseNotes = ''
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$Root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $Root

function Catat([string]$pesan) {
    Write-Host ("==> {0}" -f $pesan) -ForegroundColor Cyan
}

function Gagal([string]$pesan) {
    throw $pesan
}

if (-not $Version) {
    $cargo = Get-Content -LiteralPath (Join-Path $Root 'Cargo.toml') -Raw

    if ($cargo -match '(?m)^version\s*=\s*"([^"]+)"') {
        $Version = $Matches[1]
    }
    else {
        Gagal 'Versi tidak ditemukan pada Cargo.toml. Isi parameter -Version.'
    }
}

Catat ("Membangun installer KOPINKA versi {0}" -f $Version)

if (-not $SkipFrontend) {
    Catat 'Membangun aset frontend...'
    & cmd /c 'npm run build'

    if ($LASTEXITCODE -ne 0) { Gagal 'npm run build gagal.' }
}

if (-not (Test-Path -LiteralPath (Join-Path $Root 'public\build\manifest.json'))) {
    Gagal 'public\build\manifest.json tidak ditemukan. Jalankan npm run build terlebih dahulu.'
}

Catat 'Membangun aplikasi Rust (release)...'
& cargo build --release

if ($LASTEXITCODE -ne 0) { Gagal 'cargo build --release gagal.' }

$exe = Join-Path $Root 'target\release\koperasi-rust.exe'

if (-not (Test-Path -LiteralPath $exe)) { Gagal 'koperasi-rust.exe release tidak ditemukan.' }

$stage = Join-Path $Root 'installer\stage'
New-Item -ItemType Directory -Force -Path $stage | Out-Null

Catat 'Menyiapkan WinSW...'
$winsw = Join-Path $stage 'KOPINKA-Service.exe'

if (-not (Test-Path -LiteralPath $winsw)) {
    $url = 'https://github.com/winsw/winsw/releases/download/v2.15.0/WinSW.NET462.exe'
    Invoke-WebRequest -Uri $url -OutFile $winsw -UseBasicParsing -TimeoutSec 300
}

if ($SkipPgsql) {
    Catat 'Melewati penyalinan PostgreSQL (mode -SkipPgsql).'
}
else {
    if (-not $PostgresSource) {
        $induk = 'C:\Program Files\PostgreSQL'
        $kandidat = Get-ChildItem -LiteralPath $induk -Directory -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -match '^\d+$' -and (Test-Path -LiteralPath (Join-Path $_.FullName 'bin\initdb.exe')) } |
            Sort-Object { [int]$_.Name } -Descending |
            Select-Object -First 1

        if (-not $kandidat) {
            Gagal 'PostgreSQL tidak ditemukan. Pasang PostgreSQL atau isi parameter -PostgresSource.'
        }

        $PostgresSource = $kandidat.FullName
    }

    $PostgresSource = (Resolve-Path -LiteralPath $PostgresSource).Path
    Catat ("Menyalin PostgreSQL dari {0}..." -f $PostgresSource)

    $tujuan = Join-Path $stage 'pgsql'
    New-Item -ItemType Directory -Force -Path $tujuan | Out-Null

    foreach ($folder in @('bin', 'lib', 'share')) {
        $sumber = Join-Path $PostgresSource $folder
        $dest = Join-Path $tujuan $folder

        if (-not (Test-Path -LiteralPath $sumber)) { Gagal "Folder PostgreSQL tidak ditemukan: $sumber" }

        & robocopy $sumber $dest /MIR /NFL /NDL /NJH /NJS /NP /R:1 /W:1 | Out-Null

        if ($LASTEXITCODE -ge 8) { Gagal ("robocopy gagal untuk {0} (kode {1})." -f $sumber, $LASTEXITCODE) }
    }
}

Catat 'Menyiapkan runtime Visual C++...'
$runtime = Join-Path $stage 'runtime'
New-Item -ItemType Directory -Force -Path $runtime | Out-Null

$runtimeDlls = @(
    'vcruntime140.dll',
    'vcruntime140_1.dll',
    'msvcp140.dll',
    'msvcp140_1.dll',
    'msvcp140_2.dll',
    'msvcp140_atomic_wait.dll',
    'msvcp140_codecvt_ids.dll',
    'concrt140.dll'
)

foreach ($dll in $runtimeDlls) {
    $sumber = Join-Path $env:WINDIR "System32\$dll"

    if (-not (Test-Path -LiteralPath $sumber)) { continue }

    Copy-Item -LiteralPath $sumber -Destination (Join-Path $runtime $dll) -Force

    $pgBin = Join-Path $stage 'pgsql\bin'

    if (Test-Path -LiteralPath $pgBin) {
        Copy-Item -LiteralPath $sumber -Destination (Join-Path $pgBin $dll) -Force
    }
}

$iscc = Get-Command iscc -ErrorAction SilentlyContinue

if ($iscc) {
    $iscc = $iscc.Source
}
else {
    $kandidat = @(
        'C:\Program Files (x86)\Inno Setup 7\ISCC.exe',
        'C:\Program Files\Inno Setup 7\ISCC.exe',
        'C:\Program Files (x86)\Inno Setup 6\ISCC.exe',
        'C:\Program Files\Inno Setup 6\ISCC.exe',
        (Join-Path $env:LOCALAPPDATA 'Programs\Inno Setup 6\ISCC.exe'),
        (Join-Path $env:LOCALAPPDATA 'Programs\Inno Setup 7\ISCC.exe'),
        (Join-Path $env:LOCALAPPDATA 'Programs\Antigravity IDE\resources\app\node_modules\innosetup\bin\ISCC.exe')
    ) | Where-Object { Test-Path -LiteralPath $_ }

    $iscc = $kandidat | Select-Object -First 1
}

if (-not $iscc) {
    Gagal 'ISCC.exe (Inno Setup) tidak ditemukan. Pasang Inno Setup 6/7 atau jalankan lewat npm package innosetup.'
}

Catat ("Mengompilasi installer dengan {0}..." -f $iscc)
& $iscc "/DAppVersion=$Version" (Join-Path $Root 'installer\KOPINKA.iss')

if ($LASTEXITCODE -ne 0) { Gagal 'Kompilasi installer gagal.' }

$hasil = Join-Path $Root ("dist\KOPINKA-Setup-{0}.exe" -f $Version)

if (-not (Test-Path -LiteralPath $hasil)) { Gagal 'Berkas installer tidak terbentuk.' }

$ukuran = [math]::Round((Get-Item -LiteralPath $hasil).Length / 1MB, 1)
Catat ("Selesai: {0} ({1} MB)" -f $hasil, $ukuran)

if (-not $Publish) {
    Catat 'Installer belum diunggah. Jalankan ulang dengan -Publish untuk membuat rilis GitHub.'
    return
}

$gh = Get-Command gh -ErrorAction SilentlyContinue

if (-not $gh) {
    Gagal 'GitHub CLI (gh) tidak ditemukan. Pasang gh lalu jalankan "gh auth login", atau unggah installer secara manual ke GitHub Releases.'
}

$tag = "v$Version"
$judul = "KOPINKA $Version"

if (-not $ReleaseNotes) {
    $ReleaseNotes = "Pembaruan KOPINKA versi $Version."
}

Catat ("Membuat rilis {0} di GitHub..." -f $tag)
$ErrorActionPreference = 'Continue'
& gh release view $tag *> $null
$rilisSudahAda = ($LASTEXITCODE -eq 0)
$ErrorActionPreference = 'Stop'

if ($rilisSudahAda) {
    Catat ("Rilis {0} sudah ada; mengganti aset installer dan catatan rilis..." -f $tag)
    & gh release upload $tag $hasil --clobber

    if ($LASTEXITCODE -ne 0) { Gagal 'Gagal mengunggah installer ke rilis GitHub.' }

    & gh release edit $tag --title $judul --notes $ReleaseNotes

    if ($LASTEXITCODE -ne 0) { Gagal 'Gagal memperbarui catatan rilis GitHub.' }

    Catat ("Peringatan: versi {0} sudah pernah dirilis. Aplikasi terpasang hanya mendeteksi pembaruan bila nomor versi dinaikkan pada Cargo.toml." -f $Version)
}
else {
    & gh release create $tag $hasil --title $judul --notes $ReleaseNotes

    if ($LASTEXITCODE -ne 0) { Gagal 'Gagal membuat rilis GitHub.' }
}

Catat ("Rilis {0} siap: {1}" -f $tag, ($hasil))
