use laravel::http::client;
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use serde_json::Value;

const REPOSITORY: &str = env!("CARGO_PKG_REPOSITORY");
const API: &str = "https://api.github.com/repos/isyaau/kopak-laravel-rust";

#[derive(serde::Serialize)]
pub struct CommitInfo {
    pub sha: String,
    pub message: String,
    pub author: String,
    pub tanggal: String,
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

pub async fn index() -> Page {
    inertia::render(
        "Pembaruan/Index",
        props! {
            info => periksa_pembaruan().await,
        },
    )
}
