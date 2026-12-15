param(
    [Parameter(Mandatory = $true)][string]$ProjectDir,
    [Parameter(Mandatory = $true)][int]$ServerPid,
    [Parameter(Mandatory = $true)][string]$ExePath,
    [Parameter(Mandatory = $true)][string]$StatusPath
)

$ErrorActionPreference = 'Stop'

$script:Log = New-Object System.Collections.Generic.List[string]
$script:State = 'running'
$script:Step = 'Menyiapkan pembaruan'
$script:Progress = 2
$script:PesanError = $null
$script:StartedAt = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
$script:FinishedAt = $null
$script:ServerStopped = $false
$script:Restarted = $false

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

function Catat([string]$pesan) {
    $script:Log.Add(("{0}  {1}" -f (Get-Date -Format 'HH:mm:ss'), $pesan))
    Simpan-Status
}

function Langkah([string]$nama, [int]$persen) {
    $script:Step = $nama
    $script:Progress = $persen
    Catat $nama
}

function Jalankan([string]$file, [string[]]$argumen) {
    Catat ("> {0} {1}" -f $file, ($argumen -join ' '))
    $output = & $file @argumen 2>&1
    foreach ($baris in $output) {
        $script:Log.Add([string]$baris)
    }
    if ($LASTEXITCODE -ne 0) {
        Simpan-Status
        throw "Perintah gagal (kode $LASTEXITCODE): $file $($argumen -join ' ')"
    }
    Simpan-Status
}

function Mulai-Server {
    if ($script:Restarted) { return }

    Catat 'Menjalankan kembali server aplikasi...'
    Start-Process -FilePath $ExePath -ArgumentList 'serve' -WorkingDirectory $ProjectDir -WindowStyle Hidden
    $script:Restarted = $true
    Start-Sleep -Seconds 3
}

Set-Location -LiteralPath $ProjectDir
Simpan-Status

try {
    Langkah 'Menarik kode terbaru dari GitHub' 10
    Jalankan 'git' @('pull', '--ff-only')

    Langkah 'Memasang dependensi frontend' 30
    if (Test-Path -LiteralPath (Join-Path $ProjectDir 'package-lock.json')) {
        Jalankan 'cmd' @('/c', 'npm ci')
    }
    else {
        Jalankan 'cmd' @('/c', 'npm install')
    }

    Langkah 'Membangun aset frontend' 50
    Jalankan 'cmd' @('/c', 'npm run build')

    Langkah 'Menghentikan server sementara' 60
    $script:ServerStopped = $true
    Stop-Process -Id $ServerPid -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2

    Langkah 'Membangun aplikasi Rust' 72
    $profil = if ($ExePath -match '\\release\\') { @('build', '--release') } else { @('build') }
    Jalankan 'cargo' $profil

    Langkah 'Menjalankan migrasi database' 86
    try {
        Jalankan $ExePath @('migrate', '-n')
    }
    catch {
        Catat ("Peringatan migrasi: {0}" -f $_.Exception.Message)
    }

    Langkah 'Menjalankan kembali server' 94
    Mulai-Server

    $script:State = 'success'
    $script:Step = 'Pembaruan selesai'
    $script:Progress = 100
    $script:FinishedAt = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
    Catat 'Pembaruan berhasil. Aplikasi sudah menggunakan versi terbaru.'
}
catch {
    $script:State = 'failed'
    $script:Step = 'Pembaruan gagal'
    $script:PesanError = $_.Exception.Message
    $script:FinishedAt = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
    Catat ("Gagal: {0}" -f $_.Exception.Message)

    if ($script:ServerStopped) {
        try { Mulai-Server }
        catch { Catat ("Server tidak dapat dijalankan ulang: {0}" -f $_.Exception.Message) }
    }
}
finally {
    Simpan-Status
}
