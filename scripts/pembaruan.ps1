param(
    [Parameter(Mandatory = $true)][string]$ProjectDir,
    [Parameter(Mandatory = $true)][int]$ServerPid,
    [Parameter(Mandatory = $true)][string]$ExePath,
    [Parameter(Mandatory = $true)][string]$StatusPath,
    [Parameter(Mandatory = $false)][string]$RestorePath = '',
    [switch]$Rollback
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
$script:Step = if ($Rollback) { 'Menyiapkan rollback' } elseif ($RestorePath) { 'Menyiapkan pemulihan' } else { 'Menyiapkan pembaruan' }
$script:Progress = 2
$script:PesanError = $null
$script:RollbackStatus = $null
$script:StartedAt = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
$script:FinishedAt = $null
$script:ServerStopped = $false
$script:Restarted = $false
$script:RollbackDone = $false
$script:DbBackup = $null
$script:CommitAwal = $null
$script:GitarDitarik = $false
$script:InstallerDimulai = $false
$script:Terpasang = Test-Path -LiteralPath (Join-Path $ProjectDir 'KOPINKA-Service.exe')
$script:Mode = if ($Rollback) { 'rollback' } elseif ($RestorePath) { 'restore' } elseif ($script:Terpasang) { 'update' } else { 'update-dev' }
$script:NamaLayanan = 'KOPINKA'
$script:FolderRollback = Join-Path $ProjectDir 'storage\rollback\snapshot'
$script:ManifestRollback = Join-Path $script:FolderRollback 'manifest.json'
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
        mode        = $script:Mode
        log         = @($script:Log)
        started_at  = $script:StartedAt
        finished_at = $script:FinishedAt
        error       = $script:PesanError
        rollback    = $script:RollbackStatus
    } | ConvertTo-Json -Depth 5 -Compress

    $tmp = "$StatusPath.$PID.tmp"
    $utf8 = New-Object System.Text.UTF8Encoding($false)
    $pathStatus = $StatusPath

    if (-not $pathStatus) {
        $pathStatus = Join-Path $ProjectDir 'storage\logs\pembaruan-status.json'
    }

    $folderStatus = Split-Path -Parent $pathStatus

    if ($folderStatus -and -not (Test-Path -LiteralPath $folderStatus)) {
        New-Item -ItemType Directory -Force -Path $folderStatus | Out-Null
    }

    # Server dapat membaca berkas status saat skrip menulis; ulangi bila penggantian
    # berkas gagal karena berkas sedang dibuka oleh proses lain.
    for ($coba = 0; $coba -lt 12; $coba++) {
        try {
            [System.IO.File]::WriteAllText($tmp, $data, $utf8)
            Move-Item -LiteralPath $tmp -Destination $pathStatus -Force
            return
        }
        catch {
            Start-Sleep -Milliseconds 100
        }
    }

    [System.IO.File]::WriteAllText($pathStatus, $data, $utf8)
    Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue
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

function Tunggu-Port([int]$port, [int]$detik = 60) {
    for ($i = 0; $i -lt $detik; $i++) {
        try {
            $client = New-Object System.Net.Sockets.TcpClient
            $client.Connect('127.0.0.1', $port)
            $client.Close()
            return $true
        }
        catch {
            Start-Sleep -Seconds 1
        }
    }

    return $false
}

function Pastikan-PostgreSQL {
    $layanan = Get-Service -Name 'KOPINKA-PostgreSQL' -ErrorAction SilentlyContinue
    $pgData = Join-Path $env:ProgramData 'KOPINKA\pgsql'
    $url = Baca-Env 'DATABASE_URL'

    if ($url -match '^postgres://[^:]+:[^@]+@[^:]+:(\d+)/') {
        $dbPort = [int]$Matches[1]
    }
    else {
        $dbPort = 5433
    }

    if (-not $layanan -and (Test-Path -LiteralPath (Join-Path $pgData 'PG_VERSION'))) {
        $pgCtl = Join-Path $ProjectDir 'pgsql\bin\pg_ctl.exe'
        if (-not (Test-Path -LiteralPath $pgCtl)) { $pgCtl = Cari-Tool 'pg_ctl' }

        if ($pgCtl) {
            Catat 'Mendaftarkan ulang layanan PostgreSQL...'
            $sebelum = $ErrorActionPreference
            $ErrorActionPreference = 'Continue'
            try {
                & $pgCtl 'register' '-N' 'KOPINKA-PostgreSQL' '-D' $pgData '-S' 'auto' '-U' 'NT AUTHORITY\NetworkService' 2>&1 |
                    ForEach-Object { Simpan-Baris ([string]$_) }
            }
            finally {
                $ErrorActionPreference = $sebelum
            }
        }
    }

    $layanan = Get-Service -Name 'KOPINKA-PostgreSQL' -ErrorAction SilentlyContinue

    if ($layanan -and $layanan.Status -ne 'Running') {
        try { Start-Service -Name 'KOPINKA-PostgreSQL' } catch { }
    }

    if (-not (Tunggu-Port $dbPort 60)) {
        throw 'Layanan PostgreSQL tidak dapat dijalankan kembali saat rollback.'
    }
}

function Hentikan-Layanan-Tertunda([string]$nama, [int]$detik = 45) {
    $layanan = Get-Service -Name $nama -ErrorAction SilentlyContinue

    if (-not $layanan) { return }

    if ($layanan.Status -ne 'Stopped') {
        Catat ("Menghentikan layanan {0}..." -f $nama)

        try { Stop-Service -Name $nama -Force -ErrorAction SilentlyContinue } catch { }

        for ($i = 0; $i -lt $detik; $i++) {
            $layanan = Get-Service -Name $nama -ErrorAction SilentlyContinue

            if (-not $layanan -or $layanan.Status -eq 'Stopped') { break }
            Start-Sleep -Seconds 1
        }
    }
}

function Hentikan-Aplikasi-Terpasang {
    # Urutan penting: KOPINKA bergantung pada KOPINKA-PostgreSQL.
    Hentikan-Layanan-Tertunda 'KOPINKA' 45
    Hentikan-Layanan-Tertunda 'KOPINKA-PostgreSQL' 45

    $prefix = (Resolve-Path -LiteralPath $ProjectDir).Path.TrimEnd('\') + '\'
    $namaProses = @('postgres.exe', 'pg_ctl.exe', 'koperasi-rust.exe', 'KOPINKA-Service.exe', 'kopinka-launcher.exe')

    for ($i = 0; $i -lt 20; $i++) {
        $sisa = @(Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {
            $_.ExecutablePath -and $_.ExecutablePath.StartsWith($prefix, [System.StringComparison]::OrdinalIgnoreCase) -and
            ($namaProses -contains $_.Name)
        })

        if ($sisa.Count -eq 0) { break }

        foreach ($proses in $sisa) {
            Stop-Process -Id $proses.ProcessId -Force -ErrorAction SilentlyContinue
        }

        Start-Sleep -Seconds 1
    }
}

function Cadangkan-Aplikasi([string]$dbBackup) {
    $folderSementara = $script:FolderRollback + '.tmp'

    if (Test-Path -LiteralPath $folderSementara) {
        Remove-Item -LiteralPath $folderSementara -Recurse -Force -ErrorAction SilentlyContinue
    }

    $folderApp = Join-Path $folderSementara 'app'
    New-Item -ItemType Directory -Force -Path $folderApp | Out-Null

    $itemRoot = @(
        'koperasi-rust.exe',
        'kopinka-launcher.exe',
        'KOPINKA-Service.exe',
        'KOPINKA-Service.xml',
        '.env',
        'public',
        'resources',
        'scripts',
        'installer'
    )

    foreach ($nama in $itemRoot) {
        $sumber = Join-Path $ProjectDir $nama

        if (Test-Path -LiteralPath $sumber) {
            Copy-Item -LiteralPath $sumber -Destination (Join-Path $folderApp $nama) -Recurse -Force
        }
    }

    Get-ChildItem -LiteralPath $ProjectDir -Filter '*.dll' -File -ErrorAction SilentlyContinue |
        ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $folderApp -Force }

    $versi = ''
    try {
        $outputVersi = & $ExePath '--version' 2>$null | Select-Object -First 1
        if ($outputVersi) { $versi = ([string]$outputVersi).Trim() }
    }
    catch {
        # Versi hanya pelengkap informasi rollback.
    }

    $manifest = [ordered]@{
        created_at = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
        version    = $versi
        db_backup  = if ($dbBackup) { Split-Path -Leaf $dbBackup } else { $null }
    } | ConvertTo-Json -Depth 3

    [System.IO.File]::WriteAllText(
        (Join-Path $folderSementara 'manifest.json'),
        $manifest,
        (New-Object System.Text.UTF8Encoding($false))
    )

    if (Test-Path -LiteralPath $script:FolderRollback) {
        Remove-Item -LiteralPath $script:FolderRollback -Recurse -Force -ErrorAction SilentlyContinue
    }

    Move-Item -LiteralPath $folderSementara -Destination $script:FolderRollback -Force
    Catat 'Salinan aplikasi versi saat ini disimpan untuk rollback.'
}

function Kembalikan-Versi {
    if (-not (Test-Path -LiteralPath $script:ManifestRollback)) {
        throw 'Salinan versi sebelumnya tidak ditemukan. Rollback tidak dapat dilakukan.'
    }

    $manifest = Get-Content -LiteralPath $script:ManifestRollback -Raw | ConvertFrom-Json
    $folderApp = Join-Path $script:FolderRollback 'app'

    if (-not (Test-Path -LiteralPath $folderApp)) {
        throw 'Berkas salinan versi sebelumnya tidak lengkap. Rollback tidak dapat dilakukan.'
    }

    Langkah 'Menghentikan layanan aplikasi untuk rollback' 25

    $layananApp = Get-Service -Name $script:NamaLayanan -ErrorAction SilentlyContinue

    if ($layananApp) {
        try { Stop-Service -Name $script:NamaLayanan -Force -ErrorAction SilentlyContinue } catch { }

        for ($i = 0; $i -lt 25; $i++) {
            $layananApp = Get-Service -Name $script:NamaLayanan -ErrorAction SilentlyContinue
            if (-not $layananApp -or $layananApp.Status -eq 'Stopped') { break }
            Start-Sleep -Seconds 1
        }
    }

    Stop-Process -Id $ServerPid -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1

    Langkah 'Menyiapkan layanan PostgreSQL' 38
    Pastikan-PostgreSQL

    if ($manifest.db_backup) {
        $berkasDb = Join-Path $ProjectDir ('storage\backups\' + [string]$manifest.db_backup)

        if (Test-Path -LiteralPath $berkasDb) {
            Langkah 'Memulihkan database sebelum pembaruan' 50
            Pulihkan-Database $berkasDb
        }
        else {
            Catat ("Peringatan: cadangan database rollback tidak ditemukan ({0}). Data saat ini dipertahankan." -f $manifest.db_backup)
        }
    }

    Langkah 'Mengembalikan berkas aplikasi versi sebelumnya' 68

    foreach ($item in Get-ChildItem -LiteralPath $folderApp -Force) {
        $tujuan = Join-Path $ProjectDir $item.Name

        if ($item.PSIsContainer) {
            if (Test-Path -LiteralPath $tujuan) {
                Remove-Item -LiteralPath $tujuan -Recurse -Force -ErrorAction SilentlyContinue
            }
        }

        Copy-Item -LiteralPath $item.FullName -Destination $tujuan -Recurse -Force
    }

    $xmlLayanan = Join-Path $ProjectDir 'KOPINKA-Service.xml'
    $templateXml = Join-Path $ProjectDir 'installer\KOPINKA-Service.xml.template'

    if ((-not (Test-Path -LiteralPath $xmlLayanan)) -and (Test-Path -LiteralPath $templateXml)) {
        Copy-Item -LiteralPath $templateXml -Destination $xmlLayanan -Force
    }

    Langkah 'Menjalankan kembali layanan aplikasi' 82

    $layananApp = Get-Service -Name $script:NamaLayanan -ErrorAction SilentlyContinue
    $serviceExe = Join-Path $ProjectDir 'KOPINKA-Service.exe'

    if (-not $layananApp -and (Test-Path -LiteralPath $serviceExe)) {
        $sebelum = $ErrorActionPreference
        $ErrorActionPreference = 'Continue'
        try {
            & $serviceExe 'install' 2>&1 | ForEach-Object { Simpan-Baris ([string]$_) }
        }
        finally {
            $ErrorActionPreference = $sebelum
        }
        Start-Sleep -Seconds 2
    }

    $layananApp = Get-Service -Name $script:NamaLayanan -ErrorAction SilentlyContinue

    if ($layananApp) {
        Start-Service -Name $script:NamaLayanan
    }
    elseif ($script:Terpasang) {
        throw 'Layanan KOPINKA tidak dapat dipasang kembali saat rollback.'
    }
    else {
        Start-Process -FilePath $ExePath -ArgumentList 'serve' -WorkingDirectory $ProjectDir -WindowStyle Hidden
    }

    $script:Restarted = $true
    $script:ServerStopped = $false

    if (-not (Tunggu-Server 84 98)) {
        throw 'Aplikasi tidak merespons setelah berkas versi sebelumnya dikembalikan.'
    }

    Langkah 'Rollback selesai' 100
}

function Kembalikan-Dev {
    if (-not $script:CommitAwal) {
        throw 'Commit awal tidak diketahui. Rollback kode pengembangan tidak dapat dilakukan.'
    }

    Langkah 'Menghentikan server untuk rollback' 20
    Hentikan-Server

    Langkah 'Menyiapkan layanan PostgreSQL' 30
    Pastikan-PostgreSQL

    if ($script:DbBackup -and (Test-Path -LiteralPath $script:DbBackup)) {
        Langkah 'Memulihkan database sebelum pembaruan' 40
        Pulihkan-Database $script:DbBackup
    }

    Langkah ('Mengembalikan kode ke commit {0}' -f $script:CommitAwal.Substring(0, [Math]::Min(7, $script:CommitAwal.Length))) 52
    Jalankan 'git' @('reset', '--hard', $script:CommitAwal)

    Langkah 'Memasang dependensi frontend' 62
    Jalankan 'cmd' @('/c', 'npm install --no-audit --no-fund')

    Langkah 'Membangun ulang aset frontend' 74
    Jalankan 'cmd' @('/c', 'npm run build')

    Langkah 'Membangun ulang aplikasi Rust' 86
    $profil = if ($ExePath -match '\\release\\') { @('build', '--release') } else { @('build') }
    Jalankan 'cargo' $profil

    Langkah 'Menjalankan kembali server' 95
    Mulai-Server

    if (-not (Tunggu-Server 95 99)) {
        throw 'Server tidak merespons setelah kode versi sebelumnya dikembalikan.'
    }

    Langkah 'Rollback selesai' 100
}

function Unduh-Berkas([string]$url, [string]$berkas, [hashtable]$headers, [string]$namaTampilan, [int]$progresAwal = 24, [int]$progresAkhir = 48) {
    $request = [System.Net.HttpWebRequest]::Create($url)
    $request.UserAgent = 'koperasi-kopinka-updater'
    $request.Timeout = 60000
    $request.ReadWriteTimeout = 600000
    $request.AllowAutoRedirect = $true

    if ($headers) {
        foreach ($kunci in $headers.Keys) {
            $request.Headers[$kunci] = [string]$headers[$kunci]
        }
    }

    $response = $null
    $inputStream = $null
    $outputStream = $null

    try {
        $response = $request.GetResponse()
        $total = [int64]$response.ContentLength
        $inputStream = $response.GetResponseStream()
        $outputStream = [System.IO.File]::Create($berkas)
        $buffer = New-Object byte[] (1024 * 1024)
        $terbaca = [int64]0
        $terakhir = [DateTime]::MinValue

        while (($jumlah = $inputStream.Read($buffer, 0, $buffer.Length)) -gt 0) {
            $outputStream.Write($buffer, 0, $jumlah)
            $terbaca += $jumlah

            if (((Get-Date) - $terakhir).TotalMilliseconds -ge 500) {
                $script:Progress = if ($total -gt 0) {
                    [int]($progresAwal + (($terbaca / [double]$total) * ($progresAkhir - $progresAwal)))
                }
                else {
                    [int](($progresAwal + $progresAkhir) / 2)
                }

                $mbTerbaca = [math]::Round($terbaca / 1MB, 1)

                if ($total -gt 0) {
                    $mbTotal = [math]::Round($total / 1MB, 1)
                    $persen = [math]::Round(($terbaca / [double]$total) * 100)
                    $script:Step = ('Mengunduh {0} ({1}/{2} MB - {3}%)' -f $namaTampilan, $mbTerbaca, $mbTotal, $persen)
                }
                else {
                    $script:Step = ('Mengunduh {0} ({1} MB)' -f $namaTampilan, $mbTerbaca)
                }

                Simpan-Status
                $terakhir = Get-Date
            }
        }
    }
    finally {
        if ($outputStream) { $outputStream.Dispose() }
        if ($inputStream) { $inputStream.Dispose() }
        if ($response) { $response.Dispose() }
    }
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
            Unduh-Berkas -url ([string]$aset.url) -berkas $berkas -headers @{
                'Accept'        = 'application/octet-stream'
                'Authorization' = 'Bearer ' + $token
            } -namaTampilan ([string]$aset.name) -progresAwal 34 -progresAkhir 58
        }
        else {
            Unduh-Berkas -url ([string]$aset.browser_download_url) -berkas $berkas -headers @{} -namaTampilan ([string]$aset.name) -progresAwal 34 -progresAkhir 58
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

    $proses = Start-Process -FilePath $berkas -PassThru -ArgumentList @(
        '/VERYSILENT',
        '/SUPPRESSMSGBOXES',
        '/NORESTART',
        '/FORCECLOSEAPPLICATIONS',
        ('/LOG=' + $log)
    )
    $mulai = Get-Date

    while (-not $proses.HasExited) {
        Start-Sleep -Milliseconds 750
        $detik = [int]((Get-Date) - $mulai).TotalSeconds
        $script:Progress = [Math]::Min(80, 62 + [int]($detik / 4))
        $script:Step = ('Memasang pembaruan (installer berjalan, {0} detik)' -f $detik)
        Simpan-Status
    }

    $proses.WaitForExit()
    $kode = $proses.ExitCode
    $script:Progress = 82
    $script:Step = 'Installer selesai dijalankan'
    Simpan-Status
    Catat ("Installer selesai dengan kode {0}. Log: {1}" -f $kode, $log)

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
    $script:ServerStopped = $false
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

function Tunggu-Server([int]$progresAwal = 0, [int]$progresAkhir = 0) {
    $maksimal = 90

    for ($i = 0; $i -lt $maksimal; $i++) {
        Start-Sleep -Seconds 2

        if ($progresAwal -gt 0 -and $progresAkhir -gt $progresAwal) {
            $script:Progress = [Math]::Min(
                $progresAkhir,
                $progresAwal + [int](($i / [double]$maksimal) * ($progresAkhir - $progresAwal))
            )
            Simpan-Status
        }

        try {
            $response = Invoke-WebRequest -Uri (Alamat-Aplikasi) -UseBasicParsing -TimeoutSec 3

            if ($response.StatusCode -eq 200) {
                if ($progresAwal -gt 0 -and $progresAkhir -gt $progresAwal) {
                    $script:Progress = $progresAkhir
                    Simpan-Status
                }

                return $true
            }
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

    if ($Rollback) {
        Langkah 'Memeriksa salinan versi sebelumnya' 5

        if (-not (Test-Path -LiteralPath $script:ManifestRollback)) {
            throw 'Salinan versi sebelumnya tidak ditemukan. Rollback tidak dapat dilakukan.'
        }

        $script:RollbackStatus = 'Rollback sedang berjalan...'
        Catat 'Rollback manual dimulai oleh administrator.'
        Kembalikan-Versi

        $script:RollbackStatus = 'Rollback berhasil. Aplikasi kembali ke versi sebelumnya.'
        $script:State = 'success'
        $script:Step = 'Rollback selesai - aplikasi kembali ke versi sebelumnya'
        $script:Progress = 100
        $script:FinishedAt = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
        Catat 'Rollback berhasil. Aplikasi kembali berjalan dengan versi sebelumnya.'
    }
    elseif ($RestorePath) {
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
        $script:DbBackup = Cadangkan-Database 'sebelum-update'

        Langkah 'Menyimpan salinan aplikasi untuk rollback' 12
        Cadangkan-Aplikasi $script:DbBackup

        Langkah 'Memeriksa rilis terbaru' 22
        $rilis = Ambil-Rilis

        Langkah ('Mengunduh installer {0}' -f $rilis.tag_name) 34
        $berkasInstaller = Unduh-Installer $rilis

        Langkah 'Menghentikan aplikasi sebelum pemasangan' 60
        $script:InstallerDimulai = $true
        Hentikan-Aplikasi-Terpasang

        Langkah 'Memasang pembaruan' 62
        Pasang-Installer $berkasInstaller

        Langkah 'Menunggu layanan KOPINKA menyala kembali' 84

        if (-not (Tunggu-Server 84 98)) {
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
        $script:DbBackup = Cadangkan-Database 'sebelum-update'

        try {
            $commit = & git rev-parse HEAD 2>$null | Select-Object -First 1
            if ($commit) { $script:CommitAwal = ([string]$commit).Trim() }
        }
        catch {
            # Rollback kode pengembangan dilewati bila commit awal tidak dapat dibaca.
        }

        Langkah 'Menarik kode terbaru dari GitHub' 14
        Jalankan 'git' @('pull', '--ff-only')
        $script:GitarDitarik = $true

        Langkah 'Memasang dependensi frontend' 30
        Jalankan 'cmd' @('/c', 'npm install --no-audit --no-fund')

        Langkah 'Membangun aset frontend' 50
        Jalankan 'cmd' @('/c', 'npm run build')

        if ($dikelolaNodemon) {
            Langkah 'Meminta nodemon membangun ulang server' 65
            $berkasPantau = Join-Path $ProjectDir 'Cargo.toml'
            (Get-Item -LiteralPath $berkasPantau).LastWriteTime = Get-Date
            Catat 'Perubahan terdeteksi oleh nodemon. Menunggu server siap...'

            if (-not (Tunggu-Server 65 85)) {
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

            if (-not (Tunggu-Server 94 99)) {
                throw 'Server tidak merespons setelah pembaruan selesai dibangun.'
            }
        }

        $script:State = 'success'
        $script:Step = 'Pembaruan selesai'
        $script:Progress = 100
        $script:FinishedAt = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
        Catat 'Pembaruan berhasil. Aplikasi sudah menggunakan versi terbaru.'
    }
}
catch {
    $galat = $_.Exception.Message
    $script:PesanError = $galat
    Catat ("Gagal: {0}" -f $galat)

    $rollbackDicoba = $false
    $rollbackBerhasil = $false

    if (-not $RestorePath -and -not $Rollback) {
        if ($script:Mode -eq 'update' -and $script:InstallerDimulai -and (Test-Path -LiteralPath $script:ManifestRollback)) {
            $rollbackDicoba = $true
            $script:State = 'running'
            $script:RollbackStatus = 'Rollback otomatis sedang berjalan...'
            $script:Restarted = $false
            Catat 'Mencoba mengembalikan aplikasi ke versi sebelumnya...'

            try {
                Kembalikan-Versi
                $rollbackBerhasil = $true
                $script:RollbackStatus = 'Rollback otomatis berhasil. Aplikasi kembali ke versi sebelumnya.'
                Catat 'Rollback otomatis berhasil. Aplikasi kembali ke versi sebelumnya.'
            }
            catch {
                $script:RollbackStatus = ('Rollback otomatis gagal: {0}' -f $_.Exception.Message)
                $script:Restarted = $false
                Catat ("Rollback otomatis gagal: {0}" -f $_.Exception.Message)
            }
        }
        elseif ($script:Mode -eq 'update-dev' -and $script:GitarDitarik -and $script:CommitAwal) {
            $rollbackDicoba = $true
            $script:State = 'running'
            $script:RollbackStatus = 'Rollback otomatis sedang berjalan...'
            $script:Restarted = $false
            Catat 'Mencoba mengembalikan kode dan database ke kondisi sebelum pembaruan...'

            try {
                Kembalikan-Dev
                $rollbackBerhasil = $true
                $script:RollbackStatus = 'Rollback otomatis berhasil. Kode dan database dikembalikan ke versi sebelumnya.'
                Catat 'Rollback otomatis berhasil. Kode dan database dikembalikan.'
            }
            catch {
                $script:RollbackStatus = ('Rollback otomatis gagal: {0}' -f $_.Exception.Message)
                $script:Restarted = $false
                Catat ("Rollback otomatis gagal: {0}" -f $_.Exception.Message)
            }
        }
    }

    if ($rollbackDicoba -and $rollbackBerhasil) {
        $script:Step = if ($script:Mode -eq 'update-dev') {
            'Pembaruan gagal - kode dan database dikembalikan ke versi sebelumnya'
        }
        else {
            'Pembaruan gagal - aplikasi dikembalikan ke versi sebelumnya'
        }
    }
    elseif ($rollbackDicoba) {
        $script:Step = 'Pembaruan gagal - rollback tidak berhasil'
    }
    elseif ($RestorePath) {
        $script:Step = 'Pemulihan gagal'
        $script:RollbackStatus = $null
    }
    elseif ($Rollback) {
        $script:Step = 'Rollback gagal'
        $script:RollbackStatus = ('Rollback gagal: {0}' -f $galat)
    }
    else {
        $script:Step = 'Pembaruan gagal'
        $script:RollbackStatus = $null
    }

    $script:State = 'failed'
    $script:FinishedAt = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')

    if (-not $rollbackBerhasil) {
        if ($script:Terpasang -and -not $RestorePath) {
            # Installer mungkin berhenti di tengah jalan dan mematikan layanan.
            Pastikan-Layanan
        }
        elseif ($script:ServerStopped) {
            try { $script:Restarted = $false; Mulai-Server }
            catch { Catat ("Server tidak dapat dijalankan ulang: {0}" -f $_.Exception.Message) }
        }
    }
}
finally {
    Simpan-Status
}
