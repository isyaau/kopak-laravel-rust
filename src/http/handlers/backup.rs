use std::path::{Path, PathBuf};
use std::process::Command;

use laravel::auth::Authenticated;
use laravel::http::{Download, UploadedFile};
use laravel::inertia;
use laravel::prelude::*;

#[laravel::input]
#[validate(authenticated)]
pub struct UnggahCadangan {
    #[validate(required, extensions("dump"), min_kilobytes(1), max_kilobytes(524_288))]
    pub backup: UploadedFile,
}

use crate::http::handlers::pembaruan::{self, UpdateStatus};
use crate::models::User;

#[derive(serde::Serialize)]
pub struct BackupInfo {
    pub nama: String,
    pub ukuran: u64,
    pub ukuran_label: String,
    pub dibuat: String,
    pub keterangan: String,
}

pub(crate) fn direktori() -> PathBuf {
    std::env::current_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("storage")
        .join("backups")
}

fn path_backup(nama: &str) -> Option<PathBuf> {
    let aman = !nama.is_empty() && nama.ends_with(".dump") && !nama.contains(['/', '\\']) && !nama.contains("..");

    aman.then(|| direktori().join(nama))
}

fn keterangan(nama: &str) -> &'static str {
    if nama.starts_with("sebelum-update") {
        "Cadangan otomatis sebelum pembaruan"
    } else if nama.starts_with("sebelum-pulihkan") {
        "Cadangan pengaman sebelum pemulihan"
    } else if nama.starts_with("unggahan") {
        "Cadangan dari berkas yang diunggah"
    } else {
        "Cadangan manual"
    }
}

fn waktu_dari_nama(nama: &str) -> String {
    let bagian: Vec<&str> = nama.trim_end_matches(".dump").split('-').collect();

    if bagian.len() < 2 {
        return "-".to_string();
    }

    let tanggal = bagian[bagian.len() - 2];
    let jam = bagian[bagian.len() - 1];

    if tanggal.len() != 8 || jam.len() != 6 {
        return "-".to_string();
    }

    format!(
        "{}-{}-{} {}:{}:{}",
        &tanggal[0..4],
        &tanggal[4..6],
        &tanggal[6..8],
        &jam[0..2],
        &jam[2..4],
        &jam[4..6]
    )
}

fn ukuran_label(bytes: u64) -> String {
    const KB: f64 = 1024.0;
    const MB: f64 = KB * 1024.0;
    const GB: f64 = MB * 1024.0;

    let nilai = bytes as f64;

    if nilai >= GB {
        format!("{:.1} GB", nilai / GB)
    } else if nilai >= MB {
        format!("{:.1} MB", nilai / MB)
    } else if nilai >= KB {
        format!("{:.0} KB", nilai / KB)
    } else {
        format!("{bytes} B")
    }
}

pub(crate) fn daftar() -> Vec<BackupInfo> {
    let Ok(entries) = std::fs::read_dir(direktori()) else {
        return Vec::new();
    };

    let mut backups = entries
        .flatten()
        .filter_map(|entry| {
            let nama = entry.file_name().to_string_lossy().into_owned();

            if !nama.ends_with(".dump") {
                return None;
            }

            let ukuran = entry.metadata().ok()?.len();

            Some(BackupInfo {
                nama: nama.clone(),
                ukuran,
                ukuran_label: ukuran_label(ukuran),
                dibuat: waktu_dari_nama(&nama),
                keterangan: keterangan(&nama).to_string(),
            })
        })
        .collect::<Vec<_>>();

    backups.sort_by(|a, b| b.dibuat.cmp(&a.dibuat).then_with(|| b.nama.cmp(&a.nama)));
    backups
}

fn cari_tool(nama: &str) -> Option<PathBuf> {
    let berkas = format!("{nama}.exe");

    if let Ok(dir) = std::env::var("PG_BIN") {
        let kandidat = Path::new(dir.trim()).join(&berkas);

        if kandidat.is_file() {
            return Some(kandidat);
        }
    }

    if let Some(path) = std::env::var_os("PATH") {
        for dir in std::env::split_paths(&path) {
            let kandidat = dir.join(&berkas);

            if kandidat.is_file() {
                return Some(kandidat);
            }
        }
    }

    let induk = Path::new(r"C:\Program Files\PostgreSQL");
    let mut versi = std::fs::read_dir(induk)
        .ok()?
        .flatten()
        .filter(|entry| entry.path().is_dir())
        .filter_map(|entry| {
            let nomor = entry.file_name().to_string_lossy().parse::<u32>().ok()?;
            Some((nomor, entry.path()))
        })
        .collect::<Vec<_>>();

    versi.sort_by_key(|(nomor, _)| std::cmp::Reverse(*nomor));

    versi
        .into_iter()
        .map(|(_, dir)| dir.join("bin").join(&berkas))
        .find(|kandidat| kandidat.is_file())
}

fn database_url() -> Result<String, String> {
    std::env::var("DATABASE_URL")
        .ok()
        .map(|url| url.trim().to_string())
        .filter(|url| !url.is_empty())
        .ok_or_else(|| "DATABASE_URL belum diatur pada server.".to_string())
}

fn buat(awalan: &str, waktu: &str) -> Result<String, String> {
    let url = database_url()?;
    let pg_dump = cari_tool("pg_dump")
        .ok_or_else(|| "pg_dump tidak ditemukan. Pasang PostgreSQL client atau atur PG_BIN.".to_string())?;

    let dir = direktori();
    std::fs::create_dir_all(&dir).map_err(|error| format!("Folder cadangan tidak dapat dibuat: {error}"))?;

    let nama = format!("{awalan}-{waktu}.dump");
    let path = dir.join(&nama);

    let output = Command::new(pg_dump)
        .arg(&url)
        .arg("--format=custom")
        .arg("--no-owner")
        .arg("--exclude-table=sessions")
        .arg(format!("--file={}", path.display()))
        .output()
        .map_err(|error| format!("pg_dump tidak dapat dijalankan: {error}"))?;

    if !output.status.success() {
        let pesan = String::from_utf8_lossy(&output.stderr);
        let pesan = pesan.lines().next().unwrap_or("tanpa keterangan").trim();

        return Err(format!("pg_dump gagal: {pesan}"));
    }

    if !path.is_file() {
        return Err("Berkas cadangan tidak terbentuk.".to_string());
    }

    Ok(nama)
}

pub async fn store(Authenticated(user): Authenticated<User>) -> laravel::Result<Redirect> {
    if !pembaruan::boleh_update(&user) {
        laravel::abort!(403);
    }

    let waktu = laravel::now().format("%Y%m%d-%H%M%S").to_string();
    let hasil = tokio::task::spawn_blocking(move || buat("manual", &waktu))
        .await
        .map_err(|error| format!("Proses cadangan terhenti: {error}"))
        .and_then(|hasil| hasil);

    match hasil {
        Ok(nama) => inertia::flash("toast", format!("Cadangan database {nama} berhasil dibuat."))?,
        Err(pesan) => inertia::flash("toast_error", format!("Cadangan gagal dibuat: {pesan}"))?,
    }

    Ok(Redirect::to("/pembaruan"))
}

pub async fn download(
    Params(nama): Params<String>,
    Authenticated(user): Authenticated<User>,
) -> laravel::Result<Download> {
    if !pembaruan::boleh_update(&user) {
        laravel::abort!(403);
    }

    let path = path_backup(&nama).or_abort(404)?;
    let bytes = tokio::fs::read(path)
        .await
        .context("Berkas cadangan tidak dapat dibaca")?;

    Ok(Download::new(nama, bytes))
}

async fn berkas_cadangan_valid(path: &Path) -> bool {
    use tokio::io::AsyncReadExt;

    let Ok(mut berkas) = tokio::fs::File::open(path).await else {
        return false;
    };
    let mut magic = [0u8; 5];

    berkas.read_exact(&mut magic).await.is_ok() && &magic == b"PGDMP"
}

fn mulai_pemulihan(nama: &str, path: &Path) -> laravel::Result<Redirect> {
    if pembaruan::baca_status().state == "running" && pembaruan::proses_masih_segar() {
        inertia::flash(
            "toast_error",
            "Pembaruan atau pemulihan sedang berjalan. Tunggu hingga selesai.",
        )?;

        return Ok(Redirect::to("/pembaruan"));
    }

    let awal = UpdateStatus {
        state: "running".to_string(),
        step: "Menyiapkan pemulihan database".to_string(),
        progress: 2,
        mode: "restore".to_string(),
        log: vec![format!("Pemulihan database dari {nama} dimulai oleh administrator.")],
        started_at: Some(laravel::now().format("%Y-%m-%d %H:%M:%S")),
        finished_at: None,
        error: None,
        rollback: None,
    };

    if let Err(pesan) = pembaruan::tulis_status(&awal).and_then(|_| pembaruan::jalankan_skrip_update(Some(path))) {
        let gagal = UpdateStatus {
            state: "failed".to_string(),
            step: "Pemulihan gagal dimulai".to_string(),
            progress: 0,
            mode: "restore".to_string(),
            log: vec![format!("Tidak dapat menjalankan pemulihan database: {pesan}")],
            started_at: awal.started_at.clone(),
            finished_at: Some(laravel::now().format("%Y-%m-%d %H:%M:%S")),
            error: Some(pesan.to_string()),
            rollback: None,
        };
        let _ = pembaruan::tulis_status(&gagal);

        inertia::flash("toast_error", format!("Pemulihan tidak dapat dimulai: {pesan}"))?;

        return Ok(Redirect::to("/pembaruan"));
    }

    inertia::flash(
        "toast",
        "Pemulihan database dimulai. Server akan restart otomatis; halaman ini akan memantau prosesnya.",
    )?;

    Ok(Redirect::to("/pembaruan"))
}

pub async fn restore(
    Params(nama): Params<String>,
    Authenticated(user): Authenticated<User>,
) -> laravel::Result<Redirect> {
    if !pembaruan::boleh_update(&user) {
        laravel::abort!(403);
    }

    let path = path_backup(&nama).or_abort(404)?;

    if !path.is_file() {
        laravel::abort!(404);
    }

    mulai_pemulihan(&nama, &path)
}

pub async fn upload(
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<UnggahCadangan>,
) -> laravel::Result<Redirect> {
    if !pembaruan::boleh_update(&user) {
        laravel::abort!(403);
    }

    if pembaruan::baca_status().state == "running" && pembaruan::proses_masih_segar() {
        inertia::flash(
            "toast_error",
            "Pembaruan atau pemulihan sedang berjalan. Tunggu hingga selesai.",
        )?;

        return Ok(Redirect::to("/pembaruan"));
    }

    if !berkas_cadangan_valid(form.backup.path()).await {
        inertia::flash(
            "toast_error",
            "Berkas bukan cadangan database KOPINKA yang valid. Gunakan berkas .dump hasil unduhan dari halaman ini.",
        )?;

        return Ok(Redirect::to("/pembaruan"));
    }

    let dir = direktori();

    if let Err(error) = std::fs::create_dir_all(&dir) {
        inertia::flash("toast_error", format!("Folder cadangan tidak dapat dibuat: {error}"))?;

        return Ok(Redirect::to("/pembaruan"));
    }

    let waktu = laravel::now().format("%Y%m%d-%H%M%S").to_string();
    let mut nama = format!("unggahan-{waktu}.dump");
    let mut urutan = 1;

    while dir.join(&nama).exists() {
        urutan += 1;
        nama = format!("unggahan-{urutan}-{waktu}.dump");
    }

    let path = dir.join(&nama);

    if let Err(error) = tokio::fs::copy(form.backup.path(), &path).await {
        inertia::flash("toast_error", format!("Berkas cadangan tidak dapat disimpan: {error}"))?;

        return Ok(Redirect::to("/pembaruan"));
    }

    mulai_pemulihan(&nama, &path)
}

pub async fn destroy(
    Params(nama): Params<String>,
    Authenticated(user): Authenticated<User>,
) -> laravel::Result<Redirect> {
    if !pembaruan::boleh_update(&user) {
        laravel::abort!(403);
    }

    let path = path_backup(&nama).or_abort(404)?;

    match std::fs::remove_file(path) {
        Ok(()) => inertia::flash("toast", format!("Cadangan {nama} dihapus."))?,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => laravel::abort!(404),
        Err(error) => inertia::flash("toast_error", format!("Cadangan gagal dihapus: {error}"))?,
    }

    Ok(Redirect::to("/pembaruan"))
}
