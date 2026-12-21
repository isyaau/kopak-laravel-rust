param(
    [Parameter(Mandatory = $true)][string]$ProjectDir,
    [Parameter(Mandatory = $true)][int]$ServerPid,
    [Parameter(Mandatory = $true)][string]$ExePath,
    [Parameter(Mandatory = $true)][string]$StatusPath,
    [Parameter(Mandatory = $false)][string]$RestorePath = ''
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
# Jangan pernah menunggu input kredensial Git; repositori publik tidak membutuhkannya.
$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = 'never'

try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
}
catch {
    # Windows lama tanpa TLS 1.2 tetap dicoba dengan pengaturan bawaan.
}

try {
    [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
    $OutputEncoding = New-Object System.Text.UTF8Encoding($false)
}
catch {
    # Tanpa konsol (dijalankan latar belakang) pengaturan encoding tidak diperlukan.
}

$script:Log = New-Object System.Collections.Generic.List[string]
$script:State = 'running'
$script:Step = 'Menyiapkan pembaruan'
$script:Progress = 2
$script:PesanError = $null
$script:StartedAt = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
$script:FinishedAt = $null
$script:ServerStopped = $false
$script:Restarted = $false
$script:Terpasang = Test-Path -LiteralPath (Join-Path $ProjectDir 'KOPINKA-Service.exe')
$script:NamaLayanan = 'KOPINKA'
$script:RepoApi = if ($env:KOPINKA_UPDATE_API) {
    $env:KOPINKA_UPDATE_API.TrimEnd('/')
}
else {
    'https://api.github.com/repos/isyaau/kopak-laravel-rust'
}

function Simpan-Status {
    $data = [ordered]@{
        state       = $script:State
        step        = $script:Step
        progress    = [int]$script:Progress
        log         = @($script:Log)
        started_at  = $script:StartedAt
        finished_at = $script:FinishedAt
        error       = $script:PesanError
    } | ConvertTo-Json -Depth 5 -Compress

    $tmp = "$StatusPath.tmp"
    $utf8 = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($tmp, $data, $utf8)
    Move-Item -LiteralPath $tmp -Destination $StatusPath -Force
}

function Simpan-Baris([string]$baris) {
    $bersih = ($baris -replace '\x1b\[[0-9;]*[A-Za-z]', '' -replace '[^\x20-\x7E]', '')
    $script:Log.Add($bersih.TrimEnd())

    while ($script:Log.Count -gt 120) {
        $script:Log.RemoveAt(0)
    }
}

function Catat([string]$pesan) {
    Simpan-Baris ("{0}  {1}" -f (Get-Date -Format 'HH:mm:ss'), $pesan)
    Simpan-Status
}

function Langkah([string]$nama, [int]$persen) {
    $script:Step = $nama
    $script:Progress = $persen
    Catat $nama
}

function Jalankan([string]$file, [string[]]$argumen) {
    Catat ("> {0} {1}" -f $file, ($argumen -join ' '))
    $sebelum = $ErrorActionPreference
    # Keluaran stderr dari perintah native bukan kegagalan selama exit code 0.
    $ErrorActionPreference = 'Continue'
    try {
        $output = & $file @argumen 2>&1 | ForEach-Object { [string]$_ }
    }
    finally {
        $ErrorActionPreference = $sebelum
    }
    foreach ($baris in $output) {
        Simpan-Baris $baris
    }
    $kode = $LASTEXITCODE
    Simpan-Status
    if ($kode -ne 0) {
        throw "Perintah gagal (kode $kode): $file $($argumen -join ' ')"
    }
}

function Baca-Env([string]$nama) {
    $berkas = Join-Path $ProjectDir '.env'

    if (-not (Test-Path -LiteralPath $berkas)) { return $null }

    foreach ($baris in Get-Content -LiteralPath $berkas) {
        if ($baris -match "^\s*$([regex]::Escape($nama))\s*=\s*(.*)$") {
            $nilai = $Matches[1].Trim()

            if ($nilai.Length -ge 2 -and (($nilai.StartsWith('"') -and $nilai.EndsWith('"')) -or ($nilai.StartsWith("'") -and $nilai.EndsWith("'")))) {
                $nilai = $nilai.Substring(1, $nilai.Length - 2)
            }

            return $nilai
        }
    }

    return $null
}

function Alamat-Aplikasi {
    $port = Baca-Env 'SERVER_PORT'

    if (-not $port -or $port -notmatch '^\d+$') { $port = '8000' }

    return "http://127.0.0.1:$port/login"
}

function Cari-Tool([string]$nama) {
    $berkas = "$nama.exe"
    $pgBin = Baca-Env 'PG_BIN'

    if (-not $pgBin) { $pgBin = $env:PG_BIN }
    if ($pgBin) {
        $kandidat = Join-Path $pgBin $berkas

        if (Test-Path -LiteralPath $kandidat) { return $kandidat }
    }

    $perintah = Get-Command $nama -ErrorAction SilentlyContinue

    if ($perintah) { return $perintah.Source }

    $induk = 'C:\Program Files\PostgreSQL'

    if (Test-Path -LiteralPath $induk) {
        $versi = Get-ChildItem -LiteralPath $induk -Directory |
            Where-Object { $_.Name -match '^\d+$' } |
            Sort-Object { [int]$_.Name } -Descending

        foreach ($item in $versi) {
            $kandidat = Join-Path $item.FullName "bin\$berkas"

            if (Test-Path -LiteralPath $kandidat) { return $kandidat }
        }
    }

    return $null
}

function Cadangkan-Database([string]$awalan) {
    $url = Baca-Env 'DATABASE_URL'

    if (-not $url) {
        throw 'DATABASE_URL tidak ditemukan pada .env sehingga database tidak dapat dicadangkan.'
    }

    $pgDump = Cari-Tool 'pg_dump'

    if (-not $pgDump) {
        throw 'pg_dump tidak ditemukan. Pasang PostgreSQL client atau atur PG_BIN.'
    }

    $folder = Join-Path $ProjectDir 'storage\backups'
    New-Item -ItemType Directory -Force -Path $folder | Out-Null

    $berkas = Join-Path $folder ("{0}-{1}.dump" -f $awalan, (Get-Date -Format 'yyyyMMdd-HHmmss'))
    Catat ("> pg_dump --format=custom --no-owner --exclude-table=sessions --file={0}" -f (Split-Path $berkas -Leaf))

    $sebelum = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'

    try {
        $output = & $pgDump $url '--format=custom' '--no-owner' '--exclude-table=sessions' "--file=$berkas" 2>&1 | ForEach-Object { [string]$_ }
    }
    finally {
        $ErrorActionPreference = $sebelum
    }

    foreach ($baris in $output) {
        Simpan-Baris $baris
    }

    $kode = $LASTEXITCODE
    Simpan-Status

    if ($kode -ne 0) {
        throw "pg_dump gagal dengan kode $kode."
    }

    if (-not (Test-Path -LiteralPath $berkas)) {
        throw 'Berkas cadangan database tidak terbentuk.'
    }

    Catat ("Cadangan database dibuat: {0}" -f (Split-Path $berkas -Leaf))

    return $berkas
}

function Pulihkan-Database([string]$berkas) {
    $url = Baca-Env 'DATABASE_URL'

    if (-not $url) {
        throw 'DATABASE_URL tidak ditemukan pada .env sehingga database tidak dapat dipulihkan.'
    }

    $pgRestore = Cari-Tool 'pg_restore'

    if (-not $pgRestore) {
        throw 'pg_restore tidak ditemukan. Pasang PostgreSQL client atau atur PG_BIN.'
    }

    Catat ("> pg_restore --clean --if-exists --no-owner {0}" -f (Split-Path $berkas -Leaf))

    $sebelum = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'

    try {
        $output = & $pgRestore "--dbname=$url" '--clean' '--if-exists' '--no-owner' $berkas 2>&1 | ForEach-Object { [string]$_ }
    }
    finally {
        $ErrorActionPreference = $sebelum
    }

    foreach ($baris in $output) {
        Simpan-Baris $baris
    }

    $kode = $LASTEXITCODE
    Simpan-Status

    if ($kode -ne 0) {
        throw "pg_restore gagal dengan kode $kode."
    }

    Catat 'Database berhasil dipulihkan dari berkas cadangan.'
}

function Token-GitHub {
    $token = $env:GITHUB_TOKEN

    if (-not $token) { $token = Baca-Env 'GITHUB_TOKEN' }
    if (-not $token) { $token = $env:KOPINKA_GITHUB_TOKEN }

    return $token
}

function Ambil-Rilis {
    $headers = @{
        'User-Agent' = 'koperasi-kopinka-updater'
        'Accept'     = 'application/vnd.github+json'
    }
    $token = Token-GitHub

    if ($token) {
        $headers['Authorization'] = 'Bearer ' + $token
    }

    Catat ("Memeriksa rilis terbaru di {0}..." -f $script:RepoApi)

    try {
        $rilis = Invoke-RestMethod -Uri ($script:RepoApi + '/releases/latest') -Headers $headers -UseBasicParsing -TimeoutSec 60
    }
    catch {
        if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 404) {
            throw 'Repositori belum memiliki rilis GitHub. Buat rilis yang menyertakan installer KOPINKA-Setup-*.exe.'
        }

        throw ("Tidak dapat memeriksa rilis terbaru: {0}" -f $_.Exception.Message)
    }

    if (-not $rilis.tag_name) {
        throw 'Data rilis terbaru dari GitHub tidak lengkap (tag_name kosong).'
    }

    return $rilis
}

function Unduh-Installer($rilis) {
    $aset = @($rilis.assets) |
        Where-Object { $_.name -like 'KOPINKA-Setup-*.exe' } |
        Select-Object -First 1

    if (-not $aset) {
        throw ("Rilis {0} belum menyertakan installer KOPINKA-Setup-*.exe." -f $rilis.tag_name)
    }

    $folder = Join-Path $env:TEMP 'KOPINKA-Update'
    New-Item -ItemType Directory -Force -Path $folder | Out-Null
    $berkas = Join-Path $folder ([string]$aset.name)
    $ukuranMb = [math]::Round(([double]$aset.size) / 1MB, 1)

    Catat ("Mengunduh {0} ({1} MB)..." -f $aset.name, $ukuranMb)

    $token = Token-GitHub

    try {
        if ($token) {
            # Repositori privat: unduhan aset harus lewat API dengan token.
            Invoke-WebRequest -Uri $aset.url -UseBasicParsing -OutFile $berkas -TimeoutSec 1800 -Headers @{
                'User-Agent'    = 'koperasi-kopinka-updater'
                'Accept'        = 'application/octet-stream'
                'Authorization' = 'Bearer ' + $token
            }
        }
        else {
            Invoke-WebRequest -Uri $aset.browser_download_url -UseBasicParsing -OutFile $berkas -TimeoutSec 1800
        }
    }
    catch {
        throw ("Gagal mengunduh installer: {0}" -f $_.Exception.Message)
    }

    if (-not (Test-Path -LiteralPath $berkas)) {
        throw 'Berkas installer tidak terbentuk setelah diunduh.'
    }

    $ukuran = (Get-Item -LiteralPath $berkas).Length

    if ($ukuran -lt 1MB) {
        throw ("Berkas installer terlalu kecil ({0} byte); unduhan mungkin gagal." -f $ukuran)
    }

    if ($aset.size -and $ukuran -ne [int64]$aset.size) {
        throw ("Ukuran installer tidak sesuai data rilis ({0} vs {1} byte)." -f $ukuran, $aset.size)
    }

    Catat ("Installer siap: {0}" -f $berkas)

    return $berkas
}

function Pasang-Installer([string]$berkas) {
    $folder = Split-Path -Parent $berkas
    $log = Join-Path $folder ("installer-{0}.log" -f (Get-Date -Format 'yyyyMMdd-HHmmss'))

    Catat 'Menjalankan installer KOPINKA...'

    $proses = Start-Process -FilePath $berkas -Wait -PassThru -ArgumentList @(
        '/VERYSILENT',
        '/SUPPRESSMSGBOXES',
        '/NORESTART',
        '/FORCECLOSEAPPLICATIONS',
        ('/LOG=' + $log)
    )

    Catat ("Installer selesai dengan kode {0}. Log: {1}" -f $proses.ExitCode, $log)

    if ($proses.ExitCode -ne 0) {
        throw ("Installer gagal dengan kode {0}. Lihat log: {1}" -f $proses.ExitCode, $log)
    }
}

function Pastikan-Layanan {
    foreach ($nama in @('KOPINKA-PostgreSQL', $script:NamaLayanan)) {
        $layanan = Get-Service -Name $nama -ErrorAction SilentlyContinue

        if (-not $layanan -or $layanan.Status -eq 'Running') { continue }

        try {
            Start-Service -Name $nama
            Catat ("Layanan {0} dijalankan kembali." -f $nama)
        }
        catch {
            Catat ("Layanan {0} belum dapat dijalankan: {1}" -f $nama, $_.Exception.Message)
        }
    }
}

function Hentikan-Server {
    $script:ServerStopped = $true

    if ($script:Terpasang) {
        Catat ("Menghentikan layanan {0}..." -f $script:NamaLayanan)
        Stop-Service -Name $script:NamaLayanan -Force -ErrorAction SilentlyContinue

        for ($i = 0; $i -lt 30; $i++) {
            $layanan = Get-Service -Name $script:NamaLayanan -ErrorAction SilentlyContinue

            if (-not $layanan -or $layanan.Status -eq 'Stopped') { break }
            Start-Sleep -Seconds 1
        }

        return
    }

    Stop-Process -Id $ServerPid -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
}

function Mulai-Server {
    if ($script:Restarted) { return }

    Catat 'Menjalankan kembali server aplikasi...'

    if ($script:Terpasang) {
        Start-Service -Name $script:NamaLayanan
    }
    else {
        Start-Process -FilePath $ExePath -ArgumentList 'serve' -WorkingDirectory $ProjectDir -WindowStyle Hidden
    }

    $script:Restarted = $true
    Start-Sleep -Seconds 3
}

function Dikelola-Nodemon {
    $current = $ServerPid

    for ($i = 0; $i -lt 8; $i++) {
        $proc = Get-CimInstance Win32_Process -Filter "ProcessId=$current" -ErrorAction SilentlyContinue

        if (-not $proc) { return $false }
        if ($proc.CommandLine -match 'nodemon') { return $true }
        if (-not $proc.ParentProcessId -or $proc.ParentProcessId -eq 0) { return $false }

        $current = [int]$proc.ParentProcessId
    }

    return $false
}

function Tunggu-Server {
    for ($i = 0; $i -lt 90; $i++) {
        Start-Sleep -Seconds 2

        try {
            $response = Invoke-WebRequest -Uri (Alamat-Aplikasi) -UseBasicParsing -TimeoutSec 3

            if ($response.StatusCode -eq 200) { return $true }
        }
        catch {
            # Server masih dibangun ulang; coba lagi.
        }
    }

    return $false
}

try {
    Set-Location -LiteralPath $ProjectDir
    Simpan-Status

    $dikelolaNodemon = Dikelola-Nodemon

    if ($dikelolaNodemon) {
        Catat 'Server sedang dikelola nodemon (mode pengembangan).'
    }

    if ($RestorePath) {
        if (-not (Test-Path -LiteralPath $RestorePath)) {
            throw "Berkas cadangan tidak ditemukan: $RestorePath"
        }

        Langkah 'Mencadangkan database saat ini' 8
        Cadangkan-Database 'sebelum-pulihkan' | Out-Null

        Langkah 'Menghentikan server sementara' 25
        Hentikan-Server

        Langkah 'Memulihkan database dari cadangan' 55
        Pulihkan-Database $RestorePath

        Langkah 'Menjalankan kembali server' 90
        Mulai-Server

        $script:State = 'success'
        $script:Step = 'Pemulihan database selesai'
        $script:Progress = 100
        $script:FinishedAt = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
        Catat 'Pemulihan database berhasil. Aplikasi kembali berjalan dengan data dari cadangan.'
    }
    elseif ($script:Terpasang) {
        Langkah 'Mencadangkan database' 6
        Cadangkan-Database 'sebelum-update' | Out-Null

        Langkah 'Memeriksa rilis terbaru' 18
        $rilis = Ambil-Rilis

        Langkah ('Mengunduh installer {0}' -f $rilis.tag_name) 32
        $berkasInstaller = Unduh-Installer $rilis

        Langkah 'Memasang pembaruan' 58
        Pasang-Installer $berkasInstaller

        Langkah 'Menunggu layanan KOPINKA menyala kembali' 85

        if (-not (Tunggu-Server)) {
            throw 'Layanan KOPINKA tidak merespons setelah pembaruan dipasang. Periksa log instalasi di C:\ProgramData\KOPINKA\install.log.'
        }

        Remove-Item -LiteralPath $berkasInstaller -Force -ErrorAction SilentlyContinue

        $script:State = 'success'
        $script:Step = 'Pembaruan selesai'
        $script:Progress = 100
        $script:FinishedAt = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
        Catat ("Pembaruan ke {0} berhasil dipasang. Aplikasi sudah memakai versi terbaru." -f $rilis.tag_name)
    }
    else {
        Langkah 'Mencadangkan database' 6
        Cadangkan-Database 'sebelum-update' | Out-Null

        Langkah 'Menarik kode terbaru dari GitHub' 14
        Jalankan 'git' @('pull', '--ff-only')

        Langkah 'Memasang dependensi frontend' 30
        Jalankan 'cmd' @('/c', 'npm install --no-audit --no-fund')

        Langkah 'Membangun aset frontend' 50
        Jalankan 'cmd' @('/c', 'npm run build')

        if ($dikelolaNodemon) {
            Langkah 'Meminta nodemon membangun ulang server' 65
            $berkasPantau = Join-Path $ProjectDir 'Cargo.toml'
            (Get-Item -LiteralPath $berkasPantau).LastWriteTime = Get-Date
            Catat 'Perubahan terdeteksi oleh nodemon. Menunggu server siap...'

            if (-not (Tunggu-Server)) {
                throw 'Server tidak kembali setelah dibangun ulang oleh nodemon.'
            }

            Langkah 'Menjalankan migrasi database' 88
            try {
                Jalankan $ExePath @('migrate', '--force', '-n')
            }
            catch {
                Catat ("Peringatan migrasi: {0}" -f $_.Exception.Message)
            }
        }
        else {
            Langkah 'Menghentikan server sementara' 60
            Hentikan-Server

            Langkah 'Membangun aplikasi Rust' 72
            $profil = if ($ExePath -match '\\release\\') { @('build', '--release') } else { @('build') }
            Jalankan 'cargo' $profil

            Langkah 'Menjalankan migrasi database' 86
            try {
                Jalankan $ExePath @('migrate', '--force', '-n')
            }
            catch {
                Catat ("Peringatan migrasi: {0}" -f $_.Exception.Message)
            }

            Langkah 'Menjalankan kembali server' 94
            Mulai-Server
        }

        $script:State = 'success'
        $script:Step = 'Pembaruan selesai'
        $script:Progress = 100
        $script:FinishedAt = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
        Catat 'Pembaruan berhasil. Aplikasi sudah menggunakan versi terbaru.'
    }
}
catch {
    $script:State = 'failed'
    $script:Step = if ($RestorePath) { 'Pemulihan gagal' } else { 'Pembaruan gagal' }
    $script:PesanError = $_.Exception.Message
    $script:FinishedAt = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
    Catat ("Gagal: {0}" -f $_.Exception.Message)

    if ($script:ServerStopped) {
        try { Mulai-Server }
        catch { Catat ("Server tidak dapat dijalankan ulang: {0}" -f $_.Exception.Message) }
    }
    elseif ($script:Terpasang -and -not $RestorePath) {
        # Installer mungkin berhenti di tengah jalan dan mematikan layanan.
        Pastikan-Layanan
    }
}
finally {
    Simpan-Status
}
