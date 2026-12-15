# Aplikasi Pengadaan ATK

Aplikasi pengadaan alat tulis kantor menggunakan Laravel for Rust dan Inertia.js + React + TypeScript + Tailwind.

## Database

Koneksi ke PostgreSQL 19 di port 5433:
```
DATABASE_URL=postgres://postgres:kopinkamadiun@127.0.0.1:5433/pengadaan_atk
```

Tabel-tabel:

Batch 1:
- `atk` - Data Alat Tulis Kantor
- `suppliers` - Data supplier
- `penerima` - Data penerima/penanggung jawab
- `pengadaans` - Data pengadaan
- `items_pengadaan` - Detail item pengadaan
- `penerimaans` - Data penerimaan
- `details_penerimaan` - Detail penerimaan

Batch 2 (Sistem Pengadaan):
- `divisi` - Data divisi
- `kategori` - Kategori barang
- `supplier_pengadaan` - Supplier pengadaan
- `syarat_po` - Syarat PO
- `barang_vendor` - Barang vendor
- `barang_pengadaan` - Barang pengadaan
- `spk` - Surat Perintah Kerja
- `barang_permintaan` - Permintaan barang
- `detail_barang_permintaan` - Detail permintaan
- `mutasi_barang` - Mutasi stok barang
- `pembelian` - Pembelian / PO
- `detail_pembelian` - Detail pembelian
- `pengiriman_barang` - Pengiriman barang
- `detail_pengiriman` - Detail pengiriman
- `retur_barang` - Retur barang
- `detail_retur` - Detail retur
- `settings` - Pengaturan aplikasi
- `user_pengadaan` - Pengguna sistem pengadaan

## Menjalankan Aplikasi

### 1. Jalankan Migration (kalau belum)

```bash
cargo run -- migrate
```

### 2. Isi Data Awal

```bash
cargo run -- db:seed pengadaan_atk
cargo run -- db:seed sistem_pengadaan
```

Seeder bersifat idempotent (tidak menggandakan data jika sudah ada).

### 3. Jalankan Aplikasi

```bash
cargo run
```

Aplikasi berjalan di `http://127.0.0.1:8000`

### 4. Build Frontend (kalau ada perubahan)

```bash
cmd /c "npm run build"
```

## Halaman

Batch 1:
- `/` - Dashboard
- `/atk` - Daftar ATK
- `/suppliers` - Daftar Supplier
- `/penerima` - Daftar Penerima
- `/pengadaan` - Daftar Pengadaan

Batch 2:
- `/divisi` - Divisi
- `/kategori` - Kategori
- `/supplier` - Supplier Pengadaan
- `/barang-vendor` - Barang Vendor
- `/spk` - Surat Perintah Kerja
- `/permintaan` - Permintaan Barang
- `/pembelian` - Pembelian / PO
- `/pengiriman` - Pengiriman Barang
- `/retur` - Retur Barang
- `/user` - User Pengadaan

## Tampilan (UI)

- Layout aplikasi bergaya admin dashboard (referensi DashboardPack Zenith): **sidebar collapsible** putih/gelap, topbar lengket dengan breadcrumb, pencarian, unit switcher, notifikasi, dan profil; versi mobile memakai sheet.
- **Mode terang/gelap** dengan tombol di topbar dan menu profil. Preferensi disimpan di `localStorage`, diterapkan sebelum render lewat skrip di `resources/views/app.html` (tanpa kedip), dan mengikuti preferensi sistem saat belum dipilih.
- Palet dasar **merah, abu-abu, putih, dan hitam** melalui token CSS (`--primary` merah, permukaan abu-abu, teks putih/hitam) yang otomatis menyesuaikan antara mode terang dan gelap.
- **Command palette** (`Ctrl+K`) untuk navigasi cepat dan aksi (buat permintaan/pembelian/SPK).
- Komponen bergaya **shadcn/ui**: Card, Badge, Button, Input, Select, Table, Dialog, Sheet, DropdownMenu, Tooltip.
- Form item **Permintaan, Pembelian, Pengiriman, dan Retur** memakai tabel ringkas dengan pencarian barang (combobox dengan filter ketik kode/nama), tombol tambah baris, dan aksi hapus berbasis ikon.
- Semua form **tambah/edit** tampil dalam **modal profesional**: header judul, area isi yang bisa digulir, dan footer aksi di kanan bawah (Batal + Simpan/Update). Modal edit memakai label **Update**. Modal tidak menutup lewat `ESC` atau klik latar; hanya lewat tombol Batal, ikon X, atau Simpan/Update.
- Modal transaksi yang berisi tabel item (Permintaan, Pembelian, Pengiriman, Retur, Pengadaan) memakai lebar hampir penuh layar agar kolom tabel lega.
- Animasi halus pada perpindahan halaman, dialog, hover baris tabel, dan card; menghormati `prefers-reduced-motion`.
- Aksi hapus memakai **dialog konfirmasi** (bukan `window.confirm`) dengan tombol batal dan hapus.
- Semua tabel daftar memakai aksi baris berbasis ikon (lihat/edit/hapus) dan pagination profesional: info rentang data, pilihan baris per halaman (10/20/50/100), serta navigasi halaman pertama/sebelumnya/berikutnya/terakhir.
- Dashboard dengan **KPI card**, grafik **Recharts**, dan tabel transaksi **TanStack Table**.
- Notifikasi **Sonner** (toast) di pojok layar.
- Ikon dari **Lucide React** dan styling **Tailwind CSS**.

## Fitur

- CRUD lengkap untuk semua entitas batch 1 dan batch 2
- Permintaan, Pembelian, Pengiriman, dan Retur dengan dynamic items
- Relasi antar tabel (divisi, kategori, supplier, barang)
- Pagination dengan limit data per halaman yang bisa diubah
- Validasi input
- Data seeder contoh

## Struktur Kode

```
src/
  models/
    pengadaan_atk.rs       # Model ATK, Supplier, Penerima, Pengadaan, dll
    sistem_pengadaan.rs    # Model batch 2
  http/handlers/
    atk.rs                 # Handler CRUD ATK
    suppliers.rs           # Handler CRUD Supplier
    penerima.rs            # Handler CRUD Penerima
    pengadaan.rs           # Handler CRUD Pengadaan
    divisi.rs              # Handler CRUD Divisi
    kategori.rs            # Handler CRUD Kategori
    supplier_pengadaan.rs  # Handler CRUD Supplier Pengadaan
    barang_vendor.rs       # Handler CRUD Barang Vendor
    spk.rs                 # Handler CRUD SPK
    permintaan.rs          # Handler CRUD Permintaan + items
    pembelian.rs           # Handler CRUD Pembelian + items
    pengiriman_retur.rs    # Handler CRUD Pengiriman & Retur
    user_pengadaan.rs      # Handler CRUD User Pengadaan
  routes/web.rs            # Definisi route
resources/js/pages/
  Atk/                     # Halaman ATK (Index, Form, Show)
  Suppliers/               # Halaman Supplier
  Penerima/                # Halaman Penerima
  Pengadaan/               # Halaman Pengadaan
  Divisi/                  # Halaman Divisi
  Kategori/                # Halaman Kategori
  Supplier/                # Halaman Supplier Pengadaan
  BarangVendor/            # Halaman Barang Vendor
  Spk/                     # Halaman SPK
  Permintaan/              # Halaman Permintaan
  Pembelian/               # Halaman Pembelian
  Pengiriman/              # Halaman Pengiriman
  Retur/                   # Halaman Retur
  User/                    # Halaman User Pengadaan
  Welcome.tsx              # Dashboard
database/
  migrations/              # Skema database
  seeders/                 # Data awal
```
