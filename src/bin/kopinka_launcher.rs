#![windows_subsystem = "windows"]

use std::env;
use std::fs;
use std::net::{SocketAddr, TcpStream};
use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::thread;
use std::time::{Duration, Instant};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

fn main() {
    let port = baca_port();
    let url = format!("http://127.0.0.1:{port}/");

    if !tunggu_server(port, Duration::from_secs(2)) {
        jalankan_tersembunyi("sc.exe", &["start", "KOPINKA"]);

        if !tunggu_server(port, Duration::from_secs(20)) {
            pesan_error(&format!(
                "Layanan KOPINKA belum merespons di {url}.\n\nPastikan layanan KOPINKA dan KOPINKA-PostgreSQL berjalan, lalu coba lagi."
            ));
            return;
        }
    }

    if let Some(browser) = cari_browser() {
        if Command::new(&browser)
            .arg(format!("--app={url}"))
            .arg("--window-size=1440,900")
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .is_ok()
        {
            return;
        }
    }

    if buka_browser_default(&url).is_err() {
        pesan_error(&format!("Tidak dapat membuka aplikasi KOPINKA di {url}."));
    }
}

fn baca_port() -> u16 {
    let mut kandidat: Vec<PathBuf> = Vec::new();

    if let Ok(exe) = env::current_exe() {
        if let Some(dir) = exe.parent() {
            kandidat.push(dir.join(".env"));
        }
    }

    if let Ok(cwd) = env::current_dir() {
        kandidat.push(cwd.join(".env"));
    }

    for path in kandidat {
        if let Ok(isi) = fs::read_to_string(path) {
            for baris in isi.lines() {
                let Some((kunci, nilai)) = baris.split_once('=') else {
                    continue;
                };

                if kunci.trim() == "SERVER_PORT" {
                    let nilai = nilai.trim().trim_matches('"').trim_matches('\'');
                    if let Ok(port) = nilai.parse::<u16>() {
                        if port > 0 {
                            return port;
                        }
                    }
                }
            }
        }
    }

    8000
}

fn tunggu_server(port: u16, batas: Duration) -> bool {
    let alamat = SocketAddr::from(([127, 0, 0, 1], port));
    let mulai = Instant::now();

    loop {
        if TcpStream::connect_timeout(&alamat, Duration::from_millis(500)).is_ok() {
            return true;
        }

        if mulai.elapsed() >= batas {
            return false;
        }

        thread::sleep(Duration::from_millis(250));
    }
}

fn cari_browser() -> Option<PathBuf> {
    let mut akar: Vec<PathBuf> = Vec::new();

    for nama in ["ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"] {
        if let Ok(nilai) = env::var(nama) {
            if !nilai.trim().is_empty() {
                akar.push(PathBuf::from(nilai));
            }
        }
    }

    let relatif = [
        r"Microsoft\Edge\Application\msedge.exe",
        r"Google\Chrome\Application\chrome.exe",
        r"BraveSoftware\Brave-Browser\Application\brave.exe",
    ];

    for folder in &akar {
        for item in relatif {
            let kandidat = folder.join(item);
            if kandidat.is_file() {
                return Some(kandidat);
            }
        }
    }

    None
}

fn buka_browser_default(url: &str) -> std::io::Result<()> {
    let mut cmd = Command::new("cmd.exe");
    cmd.args(["/C", "start", "", url])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());

    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);

    cmd.spawn().map(|_| ())
}

fn jalankan_tersembunyi(file: &str, args: &[&str]) {
    let mut cmd = Command::new(file);
    cmd.args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());

    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let _ = cmd.status();
}

#[cfg(windows)]
fn pesan_error(teks: &str) {
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;

    #[link(name = "user32")]
    unsafe extern "system" {
        fn MessageBoxW(hwnd: *mut core::ffi::c_void, text: *const u16, caption: *const u16, utype: u32) -> i32;
    }

    let text: Vec<u16> = OsStr::new(teks).encode_wide().chain(Some(0)).collect();
    let caption: Vec<u16> = OsStr::new("KOPINKA").encode_wide().chain(Some(0)).collect();

    unsafe {
        MessageBoxW(std::ptr::null_mut(), text.as_ptr(), caption.as_ptr(), 0x10);
    }
}

#[cfg(not(windows))]
fn pesan_error(teks: &str) {
    eprintln!("{teks}");
}
