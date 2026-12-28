# Instalasi KOPINKA

Folder ini berisi bahan pembuat paket instalasi **KOPINKA-Setup.exe** untuk Windows.

Paket instalasi sudah mencakup:

- aplikasi `koperasi-rust.exe` versi rilis
- aset frontend yang sudah dibangun
- PostgreSQL beserta `pg_dump` / `pg_restore`
- WinSW sebagai pembungkus Windows Service
- skrip penyiapan database, layanan, dan migrasi

## Membangun Installer

Prasyarat di komputer pengembang:

- Rust dan Cargo
- Node.js dan npm
- PostgreSQL terpasang (dipakai sebagai sumber berkas yang dibundel)
- Inno Setup 6 atau 7

Jalankan dari akar proyek:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\build-installer.ps1
```

Hasilnya:

```text
dist\KOPINKA-Setup-<versi>.exe
```

Opsi:

```powershell
# Lewati build frontend (aset public/build sudah ada)
powershell -File scripts\build-installer.ps1 -SkipFrontend

# Tentukan sendiri folder PostgreSQL yang dibundel
powershell -File scripts\build-installer.ps1 -PostgresSource "C:\Program Files\PostgreSQL\17"

# Hanya uji kompilasi installer tanpa menyalin ulang PostgreSQL
powershell -File scripts\build-installer.ps1 -SkipFrontend -SkipPgsql
```

## Cara Instalasi

1. Jalankan `KOPINKA-Setup-<versi>.exe`.
2. Setujui permintaan izin Administrator.
3. Ikuti wizard hingga selesai.

Installer akan otomatis:

- menyalin aplikasi ke `C:\Program Files\KOPINKA`
- menyiapkan data di `C:\ProgramData\KOPINKA`
- membuat database `pengadaan_atk`
- membuat password database acak
- membuat `APP_KEY`
- menjalankan migrasi dan data awal
- memasang dua Windows Service: `KOPINKA-PostgreSQL` dan `KOPINKA`
- membuat ikon **KOPINKA** di Desktop dan Start Menu

Akun awal:

```text
Email    : admin@kopin.id
Password : admin123
```

Segera ganti password setelah login pertama.

## Cara Menjalankan

Kedua layanan berjalan otomatis saat Windows menyala. Pengguna cukup:

- klik ikon **KOPINKA** di Desktop, atau
- buka `http://127.0.0.1:8000`

Ikon tersebut membuka browser ke aplikasi. Tidak perlu menjalankan perintah apa pun.

## Pembaruan

- **Pembaruan satu klik** tersedia di halaman *Pembaruan Aplikasi* untuk administrator: aplikasi mengunduh installer resmi dari GitHub Releases, mencadangkan database, menghentikan layanan, lalu memasangnya otomatis.
- Saat pembaruan/rollback/pemulihan berjalan, browser berpindah ke dialog progres khusus (`/pembaruan-proses.html`) yang tetap tampil meskipun layanan KOPINKA dihentikan sementara, dan otomatis tersambung kembali setelah aplikasi menyala.
- **Cadangan database** dan **pemulihan** tetap berfungsi pada versi terpasang.
- Database, `.env`, dan cadangan dipertahankan saat pembaruan maupun instalasi ulang.
- Jika pembaruan otomatis gagal, aplikasi mengembalikan versi sebelumnya secara otomatis (rollback) bila memungkinkan. Bila tidak, jalankan `KOPINKA-Setup-<versi>.exe` terbaru secara manual. Data tetap aman.

### Menyiapkan Rilis agar Bisa Diperbarui Satu Klik

1. Naikkan `version` pada `Cargo.toml`, misalnya `0.1.0` menjadi `0.1.1`.
2. Bangun dan unggah installer:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\build-installer.ps1 -Publish
   ```

   Perintah ini memerlukan GitHub CLI (`gh`) yang sudah login (`gh auth login`). Tanpa `-Publish`, installer hanya dibuat di `dist\`.

3. Pastikan rilis GitHub memuat aset bernama `KOPINKA-Setup-<versi>.exe`. Aplikasi hanya mendeteksi pembaruan bila nomor versi rilis lebih tinggi daripada versi terpasang.

Catatan penting:

- **Repositori privat** memerlukan `GITHUB_TOKEN` pada `.env` server agar pemeriksaan rilis dan unduhan installer berhasil. Token cukup diberi akses **Contents: Read** dan **Releases: Read**.
- **Repositori publik** tidak memerlukan token.
- Aplikasi terpasang menjalankan installer dalam mode senyap, sehingga layanan `KOPINKA` berhenti sebentar lalu menyala kembali.

## Menghapus Aplikasi

Gunakan **Hapus KOPINKA** di Start Menu atau *Apps & Features*. Saat penghapusan, pengguna ditanya apakah data database ikut dihapus.

Jika memilih **Tidak**, data di `C:\ProgramData\KOPINKA` dipertahankan, termasuk `.env` dan cadangan, sehingga dapat dipakai kembali saat instalasi berikutnya.

## Lokasi Penting

| Kebutuhan | Lokasi |
| --- | --- |
| Program | `C:\Program Files\KOPINKA` |
| Konfigurasi | `C:\Program Files\KOPINKA\.env` |
| Data PostgreSQL | `C:\ProgramData\KOPINKA\pgsql` |
| Log instalasi | `C:\ProgramData\KOPINKA\install.log` |
| Log aplikasi | `C:\Program Files\KOPINKA\storage\logs` |
| Cadangan database | `C:\Program Files\KOPINKA\storage\backups` |

## Jika Terjadi Masalah

Periksa layanan:

```powershell
Get-Service KOPINKA, KOPINKA-PostgreSQL
```

Mulai ulang:

```powershell
Restart-Service KOPINKA-PostgreSQL
Restart-Service KOPINKA
```

Lihat log instalasi:

```powershell
Get-Content C:\ProgramData\KOPINKA\install.log -Tail 100
```

Mengganti port aplikasi: ubah `SERVER_PORT` dan `APP_URL` pada `.env`, lalu jalankan ulang layanan `KOPINKA`.
