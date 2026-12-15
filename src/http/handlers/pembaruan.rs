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
    pub log: Vec<String>,
    pub started_at: Option<String>,
    pub finished_at: Option<String>,
    pub error: Option<String>,
}

impl Default for UpdateStatus {
    fn default() -> Self {
        Self {
            state: "idle".to_string(),
            step: "Belum ada pembaruan yang dijalankan".to_string(),
            progress: 0,
            log: Vec::new(),
            started_at: None,
            finished_at: None,
            error: None,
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

    match get_json(&format!("{API}/releases/latest")).await {
        Ok(Some(release)) => {
            versi_terbaru = teks(&release, "tag_name");
            nama_rilis = teks(&release, "name");
            catatan_rilis = teks(&release, "body");
            url_rilis = teks(&release, "html_url");
            tanggal_rilis = tanggal_saja(&release, "published_at");
            sumber = "Rilis GitHub".to_string();
        }
        Ok(None) => match get_json(&format!("{API}/tags")).await {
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

    let commits = match get_json(&format!("{API}/commits?per_page=5")).await {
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
        commits,
    }
}

fn boleh_update(user: &User) -> bool {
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

fn baca_status() -> UpdateStatus {
    std::fs::read_to_string(status_path())
        .ok()
        .and_then(|isi| serde_json::from_str(isi.trim_start_matches('\u{feff}')).ok())
        .unwrap_or_default()
}

fn tulis_status(status: &UpdateStatus) -> std::io::Result<()> {
    let path = status_path();

    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)?;
    }

    let isi = serde_json::to_string_pretty(status).unwrap_or_default();
    std::fs::write(path, isi)
}

fn jalankan_skrip_update() -> std::io::Result<()> {
    let root = std::env::current_dir()?;
    let skrip = root.join("scripts").join("pembaruan.ps1");
    let exe = std::env::current_exe()?;
    let log_path = root.join("storage").join("logs").join("pembaruan-spawn.log");

    if let Some(parent) = log_path.parent() {
        std::fs::create_dir_all(parent)?;
    }

    let log = std::fs::OpenOptions::new().create(true).append(true).open(log_path)?;

    let mut command = Command::new("powershell");
    command
        .arg("-NoProfile")
        .arg("-ExecutionPolicy")
        .arg("Bypass")
        .arg("-File")
        .arg(&skrip)
        .arg("-ProjectDir")
        .arg(&root)
        .arg("-ServerPid")
        .arg(std::process::id().to_string())
        .arg("-ExePath")
        .arg(&exe)
        .arg("-StatusPath")
        .arg(status_path())
        .current_dir(&root)
        .stdin(Stdio::null())
        .stdout(Stdio::from(log.try_clone()?))
        .stderr(Stdio::from(log));

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;

        // CREATE_NO_WINDOW | DETACHED_PROCESS: skrip tetap hidup saat server dihentikan.
        command.creation_flags(0x0800_0000 | 0x0000_0008);
    }

    command.spawn()?;

    Ok(())
}

fn proses_masih_segar() -> bool {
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

pub async fn index(Authenticated(user): Authenticated<User>) -> Page {
    inertia::render(
        "Pembaruan/Index",
        props! {
            info => periksa_pembaruan().await,
            status => baca_status(),
            bisa_update => boleh_update(&user),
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
        log: vec!["Pembaruan dimulai oleh administrator.".to_string()],
        started_at: Some(laravel::now().format("%Y-%m-%d %H:%M:%S")),
        finished_at: None,
        error: None,
    };

    if let Err(pesan) = tulis_status(&awal).and_then(|_| jalankan_skrip_update()) {
        let gagal = UpdateStatus {
            state: "failed".to_string(),
            step: "Pembaruan gagal dimulai".to_string(),
            progress: 0,
            log: vec![format!("Tidak dapat menjalankan skrip pembaruan: {pesan}")],
            started_at: awal.started_at.clone(),
            finished_at: Some(laravel::now().format("%Y-%m-%d %H:%M:%S")),
            error: Some(pesan.to_string()),
        };
        let _ = tulis_status(&gagal);

        inertia::flash("toast_error", format!("Pembaruan tidak dapat dimulai: {pesan}"))?;

        return Ok(redirect!(index));
    }

    inertia::flash(
        "toast",
        "Pembaruan dimulai. Server akan restart otomatis; halaman ini akan memantau prosesnya.",
    )?;

    Ok(redirect!(index))
}

pub async fn status() -> Json<UpdateStatus> {
    Json(baca_status())
}
