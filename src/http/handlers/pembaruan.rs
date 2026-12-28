use std::path::PathBuf;
use std::process::{Command, Stdio};

use laravel::auth::Authenticated;
use laravel::http::client;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::Value;

use crate::models::User;

const REPOSITORY: &str = env!("CARGO_PKG_REPOSITORY");
const API: &str = "https://api.github.com/repos/isyaau/kopak-laravel-rust";
const ADMIN_BAWAAN: &str = "admin@kopin.id";

fn api_github() -> String {
    std::env::var("KOPINKA_UPDATE_API")
        .ok()
        .map(|nilai| nilai.trim().trim_end_matches('/').to_string())
        .filter(|nilai| !nilai.is_empty())
        .unwrap_or_else(|| API.to_string())
}

#[derive(serde::Serialize)]
pub struct CommitInfo {
    pub sha: String,
    pub message: String,
    pub author: String,
    pub tanggal: String,
}

#[derive(serde::Serialize, serde::Deserialize, Clone)]
#[serde(default)]
pub struct UpdateStatus {
    pub state: String,
    pub step: String,
    pub progress: u8,
    pub mode: String,
    pub log: Vec<String>,
    pub started_at: Option<String>,
    pub finished_at: Option<String>,
    pub error: Option<String>,
    pub rollback: Option<String>,
}

impl Default for UpdateStatus {
    fn default() -> Self {
        Self {
            state: "idle".to_string(),
            step: "Belum ada pembaruan yang dijalankan".to_string(),
            progress: 0,
            mode: String::new(),
            log: Vec::new(),
            started_at: None,
            finished_at: None,
            error: None,
            rollback: None,
        }
    }
}

#[derive(serde::Serialize)]
pub struct UpdateInfo {
    pub versi_sekarang: String,
    pub versi_terbaru: Option<String>,
    pub ada_pembaruan: bool,
    pub sumber: String,
    pub nama_rilis: Option<String>,
    pub catatan_rilis: Option<String>,
    pub url_rilis: Option<String>,
    pub tanggal_rilis: Option<String>,
    pub repository: String,
    pub diperiksa_pada: String,
    pub error: Option<String>,
    pub installer_tersedia: Option<bool>,
    pub installer_nama: Option<String>,
    pub commits: Vec<CommitInfo>,
}

fn versi_parts(versi: &str) -> Vec<u64> {
    versi
        .trim()
        .trim_start_matches(['v', 'V'])
        .split('.')
        .map(|bagian| {
            bagian
                .chars()
                .take_while(|c| c.is_ascii_digit())
                .collect::<String>()
                .parse()
                .unwrap_or(0)
        })
        .collect()
}

fn lebih_baru(terbaru: &str, sekarang: &str) -> bool {
    let mut terbaru = versi_parts(terbaru);
    let mut sekarang = versi_parts(sekarang);
    terbaru.resize(3, 0);
    sekarang.resize(3, 0);

    terbaru > sekarang
}

async fn get_json(url: &str) -> Result<Option<Value>, String> {
    let request = client::get(url)
        .header("User-Agent", "koperasi-kopinka-updater")
        .accept_json()
        .timeout(6.seconds());

    let request = match std::env::var("GITHUB_TOKEN")
        .ok()
        .map(|token| token.trim().to_string())
        .filter(|token| !token.is_empty())
    {
        Some(token) => request.header("Authorization", format!("Bearer {token}")),
        None => request,
    };

    let response = request
        .await
        .map_err(|_| "Tidak dapat menghubungi GitHub. Periksa koneksi internet server.".to_string())?;

    if response.status() == 404 {
        return Ok(None);
    }

    if !response.successful() {
        let status = response.status();

        return Err(if status == 403 || status == 429 {
            "Batas permintaan GitHub tercapai. Coba lagi beberapa saat lagi.".to_string()
        } else {
            format!("GitHub merespons dengan status {}.", status.as_u16())
        });
    }

    response
        .json()
        .map(Some)
        .map_err(|_| "Format data pembaruan dari GitHub tidak dikenali.".to_string())
}

fn teks(value: &Value, key: &str) -> Option<String> {
    value
        .get(key)
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_string)
}

fn tanggal_saja(value: &Value, key: &str) -> Option<String> {
    teks(value, key).map(|value| value.chars().take(10).collect())
}

fn parse_commits(value: &Value) -> Vec<CommitInfo> {
    value
        .as_array()
        .map(|items| {
            items
                .iter()
                .take(5)
                .map(|item| {
                    let commit = &item["commit"];
                    let pesan = commit["message"]
                        .as_str()
                        .unwrap_or_default()
                        .lines()
                        .next()
                        .unwrap_or_default()
                        .to_string();

                    CommitInfo {
                        sha: item["sha"].as_str().unwrap_or_default().chars().take(7).collect(),
                        message: pesan,
                        author: commit["author"]["name"].as_str().unwrap_or("Tanpa nama").to_string(),
                        tanggal: tanggal_saja(commit, "author.date").unwrap_or_default(),
                    }
                })
                .collect()
        })
        .unwrap_or_default()
}

async fn periksa_pembaruan() -> UpdateInfo {
    let versi_sekarang = env!("CARGO_PKG_VERSION").to_string();
    let mut versi_terbaru = None;
    let mut nama_rilis = None;
    let mut catatan_rilis = None;
    let mut url_rilis = None;
    let mut tanggal_rilis = None;
    let mut sumber = "Tidak tersedia".to_string();
    let mut error = None;
    let mut installer_tersedia = None;
    let mut installer_nama = None;

    let api = api_github();

    match get_json(&format!("{api}/releases/latest")).await {
        Ok(Some(release)) => {
            versi_terbaru = teks(&release, "tag_name");
            nama_rilis = teks(&release, "name");
            catatan_rilis = teks(&release, "body");
            url_rilis = teks(&release, "html_url");
            tanggal_rilis = tanggal_saja(&release, "published_at");
            sumber = "Rilis GitHub".to_string();
            installer_nama = release.get("assets").and_then(Value::as_array).and_then(|assets| {
                assets
                    .iter()
                    .filter_map(|asset| teks(asset, "name"))
                    .find(|nama| nama.starts_with("KOPINKA-Setup-") && nama.ends_with(".exe"))
            });
            installer_tersedia = Some(installer_nama.is_some());
        }
        Ok(None) => match get_json(&format!("{api}/tags")).await {
            Ok(Some(tags)) => {
                versi_terbaru = tags
                    .as_array()
                    .and_then(|items| items.first())
                    .and_then(|tag| teks(tag, "name"));

                if versi_terbaru.is_some() {
                    sumber = "Tag Git".to_string();
                }
            }
            Ok(None) => {}
            Err(pesan) => error = Some(pesan),
        },
        Err(pesan) => error = Some(pesan),
    }

    let commits = match get_json(&format!("{api}/commits?per_page=5")).await {
        Ok(Some(value)) => parse_commits(&value),
        _ => Vec::new(),
    };

    let ada_pembaruan = versi_terbaru
        .as_deref()
        .is_some_and(|terbaru| lebih_baru(terbaru, &versi_sekarang));

    UpdateInfo {
        versi_sekarang,
        versi_terbaru,
        ada_pembaruan,
        sumber,
        nama_rilis,
        catatan_rilis,
        url_rilis,
        tanggal_rilis,
        repository: REPOSITORY.to_string(),
        diperiksa_pada: laravel::now().format("%Y-%m-%d %H:%M"),
        error,
        installer_tersedia,
        installer_nama,
        commits,
    }
}

pub(crate) fn boleh_update(user: &User) -> bool {
    let admin = std::env::var("UPDATE_ADMIN_EMAIL").unwrap_or_else(|_| ADMIN_BAWAAN.to_string());

    user.email.eq_ignore_ascii_case(admin.trim())
}

fn status_path() -> PathBuf {
    std::env::current_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("storage")
        .join("logs")
        .join("pembaruan-status.json")
}

pub(crate) fn baca_status() -> UpdateStatus {
    std::fs::read_to_string(status_path())
        .ok()
        .and_then(|isi| serde_json::from_str(isi.trim_start_matches('\u{feff}')).ok())
        .unwrap_or_default()
}

pub(crate) fn tulis_status(status: &UpdateStatus) -> std::io::Result<()> {
    let path = status_path();

    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)?;
    }

    let isi = serde_json::to_string_pretty(status).unwrap_or_default();
    std::fs::write(path, isi)
}

fn buka_log(root: &std::path::Path) -> std::io::Result<std::fs::File> {
    let dir = root.join("storage").join("logs");
    std::fs::create_dir_all(&dir)?;
    std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(dir.join("pembaruan-spawn.log"))
}

fn perintah_skrip(
    root: &std::path::Path,
    skrip: &std::path::Path,
    exe: &std::path::Path,
    restore: Option<&std::path::Path>,
    rollback: bool,
) -> Command {
    let mut command = Command::new("powershell");

    command
        .arg("-NoProfile")
        .arg("-ExecutionPolicy")
        .arg("Bypass")
        .arg("-File")
        .arg(skrip)
        .arg("-ProjectDir")
        .arg(root)
        .arg("-ServerPid")
        .arg(std::process::id().to_string())
        .arg("-ExePath")
        .arg(exe)
        .arg("-StatusPath")
        .arg(status_path())
        .current_dir(root)
        .stdin(Stdio::null());

    if let Some(berkas) = restore {
        command.arg("-RestorePath").arg(berkas);
    }

    if rollback {
        command.arg("-Rollback");
    }

    command
}

fn jalankan_lewat_wmi(
    root: &std::path::Path,
    skrip: &std::path::Path,
    exe: &std::path::Path,
    restore: Option<&std::path::Path>,
    rollback: bool,
) -> std::io::Result<bool> {
    // WMI membuat proses di luar job proses server, sehingga pembaruan tetap hidup
    // ketika server dihentikan sementara untuk dibangun ulang.
    let helper = r#"
$ErrorActionPreference = 'Stop'
$tambahan = ''
if ($env:KOPINKA_RESTORE) { $tambahan += ' -RestorePath "' + $env:KOPINKA_RESTORE + '"' }
if ($env:KOPINKA_ROLLBACK -eq '1') { $tambahan += ' -Rollback' }
$cmd = 'powershell -NoProfile -ExecutionPolicy Bypass -File "' + $env:KOPINKA_SKRIP + '" -ProjectDir "' + $env:KOPINKA_ROOT + '" -ServerPid ' + $env:KOPINKA_PID + ' -ExePath "' + $env:KOPINKA_EXE + '" -StatusPath "' + $env:KOPINKA_STATUS + '"' + $tambahan
$hasil = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $cmd; CurrentDirectory = $env:KOPINKA_ROOT }
if ($hasil.ReturnValue -ne 0) { exit 1 }
"#;

    let log = buka_log(root)?;
    let mut command = Command::new("powershell");

    command
        .args(["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", helper])
        .env("KOPINKA_SKRIP", skrip)
        .env("KOPINKA_ROOT", root)
        .env("KOPINKA_PID", std::process::id().to_string())
        .env("KOPINKA_EXE", exe)
        .env("KOPINKA_STATUS", status_path())
        .env(
            "KOPINKA_RESTORE",
            restore
                .map(|path| path.to_string_lossy().into_owned())
                .unwrap_or_default(),
        )
        .env("KOPINKA_ROLLBACK", if rollback { "1" } else { "" })
        .current_dir(root)
        .stdin(Stdio::null())
        .stdout(Stdio::from(log.try_clone()?))
        .stderr(Stdio::from(log));

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;

        command.creation_flags(0x0800_0000);
    }

    Ok(command.status()?.success())
}

fn skrip_update(root: &std::path::Path) -> std::io::Result<PathBuf> {
    let sumber = root.join("scripts").join("pembaruan.ps1");

    // Installer mengganti scripts\pembaruan.ps1 saat berjalan. PowerShell membaca
    // berkas skrip secara bertahap, jadi salinan sementara mencegah skrip rusak.
    if !root.join("KOPINKA-Service.exe").exists() {
        return Ok(sumber);
    }

    let folder = std::env::temp_dir().join("KOPINKA-Update");

    std::fs::create_dir_all(&folder)?;

    let tujuan = folder.join("pembaruan.ps1");

    std::fs::copy(&sumber, &tujuan)?;

    Ok(tujuan)
}

fn jalankan_skrip_mode(restore: Option<&std::path::Path>, rollback: bool) -> std::io::Result<()> {
    let root = std::env::current_dir()?;
    let skrip = skrip_update(&root)?;
    let exe = std::env::current_exe()?;

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;

        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        const CREATE_BREAKAWAY_FROM_JOB: u32 = 0x0100_0000;

        // Pada instalasi layanan, WinSW dapat menghentikan seluruh pohon proses saat
        // layanan dimatikan. Skrip pemulihan harus berjalan di luar pohon itu.
        let terpasang = root.join("KOPINKA-Service.exe").exists();

        if !terpasang {
            let log = buka_log(&root)?;
            let mut langsung = perintah_skrip(&root, &skrip, &exe, restore, rollback);

            langsung.stdout(Stdio::from(log.try_clone()?)).stderr(Stdio::from(log));
            langsung.creation_flags(CREATE_NO_WINDOW | CREATE_BREAKAWAY_FROM_JOB);

            if langsung.spawn().is_ok() {
                return Ok(());
            }
        }

        if jalankan_lewat_wmi(&root, &skrip, &exe, restore, rollback).unwrap_or(false) {
            return Ok(());
        }

        let log = buka_log(&root)?;
        let mut cadangan = perintah_skrip(&root, &skrip, &exe, restore, rollback);

        cadangan.stdout(Stdio::from(log.try_clone()?)).stderr(Stdio::from(log));
        cadangan.creation_flags(CREATE_NO_WINDOW);
        cadangan.spawn()?;
    }

    #[cfg(not(windows))]
    {
        let log = buka_log(&root)?;
        let mut command = perintah_skrip(&root, &skrip, &exe, restore, rollback);

        command.stdout(Stdio::from(log.try_clone()?)).stderr(Stdio::from(log));
        command.spawn()?;
    }

    Ok(())
}

pub(crate) fn jalankan_skrip_update(restore: Option<&std::path::Path>) -> std::io::Result<()> {
    jalankan_skrip_mode(restore, false)
}

pub(crate) fn jalankan_skrip_rollback() -> std::io::Result<()> {
    jalankan_skrip_mode(None, true)
}

fn snapshot_rollback() -> PathBuf {
    std::env::current_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("storage")
        .join("rollback")
        .join("snapshot")
}

pub(crate) fn ada_snapshot_rollback() -> bool {
    let folder = snapshot_rollback();

    folder.join("manifest.json").is_file() && folder.join("app").is_dir()
}

pub(crate) fn proses_masih_segar() -> bool {
    std::fs::metadata(status_path())
        .and_then(|metadata| metadata.modified())
        .map(|modified| {
            modified
                .elapsed()
                .map(|elapsed| elapsed.as_secs() < 1800)
                .unwrap_or(false)
        })
        .unwrap_or(false)
}

fn mode_terpasang() -> bool {
    std::env::var("KOPINKA_INSTALLED")
        .map(|nilai| nilai.trim() == "1")
        .unwrap_or(false)
}

fn status_terkini() -> UpdateStatus {
    let status = baca_status();

    if status.state == "running" && !proses_masih_segar() {
        return UpdateStatus {
            state: "failed".to_string(),
            step: "Pembaruan terhenti".to_string(),
            error: Some("Proses pembaruan sebelumnya tidak selesai. Silakan jalankan pembaruan ulang.".to_string()),
            finished_at: Some(laravel::now().format("%Y-%m-%d %H:%M:%S")),
            ..status
        };
    }

    status
}

pub async fn index(Authenticated(user): Authenticated<User>) -> Page {
    inertia::render(
        "Pembaruan/Index",
        props! {
            info => periksa_pembaruan().await,
            status => status_terkini(),
            bisa_update => boleh_update(&user),
            terpasang => mode_terpasang(),
            bisa_rollback => mode_terpasang() && ada_snapshot_rollback(),
            backups => crate::http::handlers::backup::daftar(),
        },
    )
}

pub async fn jalankan(Authenticated(user): Authenticated<User>) -> laravel::Result<Redirect> {
    if !boleh_update(&user) {
        laravel::abort!(403);
    }

    if baca_status().state == "running" && proses_masih_segar() {
        inertia::flash("toast_error", "Pembaruan sedang berjalan. Tunggu hingga selesai.")?;

        return Ok(redirect!(index));
    }

    let awal = UpdateStatus {
        state: "running".to_string(),
        step: "Menyiapkan pembaruan".to_string(),
        progress: 2,
        mode: if mode_terpasang() { "update" } else { "update-dev" }.to_string(),
        log: vec!["Pembaruan dimulai oleh administrator.".to_string()],
        started_at: Some(laravel::now().format("%Y-%m-%d %H:%M:%S")),
        finished_at: None,
        error: None,
        rollback: None,
    };

    if let Err(pesan) = tulis_status(&awal).and_then(|_| jalankan_skrip_update(None)) {
        let gagal = UpdateStatus {
            state: "failed".to_string(),
            step: "Pembaruan gagal dimulai".to_string(),
            progress: 0,
            mode: awal.mode.clone(),
            log: vec![format!("Tidak dapat menjalankan skrip pembaruan: {pesan}")],
            started_at: awal.started_at.clone(),
            finished_at: Some(laravel::now().format("%Y-%m-%d %H:%M:%S")),
            error: Some(pesan.to_string()),
            rollback: None,
        };
        let _ = tulis_status(&gagal);

        inertia::flash("toast_error", format!("Pembaruan tidak dapat dimulai: {pesan}"))?;

        return Ok(redirect!(index));
    }

    inertia::flash(
        "toast",
        if mode_terpasang() {
            "Pembaruan dimulai. Installer akan diunduh lalu dipasang otomatis; layanan KOPINKA akan berhenti sebentar dan menyala kembali."
        } else {
            "Pembaruan dimulai. Server akan restart otomatis; halaman ini akan memantau prosesnya."
        },
    )?;

    Ok(redirect!(index))
}

pub async fn rollback(Authenticated(user): Authenticated<User>) -> laravel::Result<Redirect> {
    if !boleh_update(&user) {
        laravel::abort!(403);
    }

    if !mode_terpasang() || !ada_snapshot_rollback() {
        inertia::flash(
            "toast_error",
            "Salinan versi sebelumnya tidak tersedia. Rollback tidak dapat dijalankan.",
        )?;

        return Ok(redirect!(index));
    }

    if baca_status().state == "running" && proses_masih_segar() {
        inertia::flash(
            "toast_error",
            "Pembaruan sedang berjalan. Tunggu hingga selesai sebelum melakukan rollback.",
        )?;

        return Ok(redirect!(index));
    }

    let awal = UpdateStatus {
        state: "running".to_string(),
        step: "Menyiapkan rollback".to_string(),
        progress: 2,
        mode: "rollback".to_string(),
        log: vec!["Rollback ke versi sebelumnya dimulai oleh administrator.".to_string()],
        started_at: Some(laravel::now().format("%Y-%m-%d %H:%M:%S")),
        finished_at: None,
        error: None,
        rollback: Some("Rollback sedang berjalan...".to_string()),
    };

    if let Err(pesan) = tulis_status(&awal).and_then(|_| jalankan_skrip_rollback()) {
        let gagal = UpdateStatus {
            state: "failed".to_string(),
            step: "Rollback gagal dimulai".to_string(),
            progress: 0,
            mode: "rollback".to_string(),
            log: vec![format!("Tidak dapat menjalankan skrip rollback: {pesan}")],
            started_at: awal.started_at.clone(),
            finished_at: Some(laravel::now().format("%Y-%m-%d %H:%M:%S")),
            error: Some(pesan.to_string()),
            rollback: Some("Rollback gagal dimulai.".to_string()),
        };
        let _ = tulis_status(&gagal);

        inertia::flash("toast_error", format!("Rollback tidak dapat dimulai: {pesan}"))?;

        return Ok(redirect!(index));
    }

    inertia::flash(
        "toast",
        "Rollback dimulai. Aplikasi akan dikembalikan ke versi sebelumnya; server berhenti sebentar lalu menyala kembali.",
    )?;

    Ok(redirect!(index))
}

pub async fn status() -> Json<UpdateStatus> {
    Json(status_terkini())
}
