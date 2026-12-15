use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    // Tabel Divisi
    tx.schema()
        .create("divisi", |table| {
            table.id();
            table.string("nama_divisi");
            table.timestamps();
        })
        .await?;

    // Tabel Kategori
    tx.schema()
        .create("kategori", |table| {
            table.id();
            table.string("kode_kategori").unique();
            table.string("nama_kategori");
            table.timestamps();
        })
        .await?;

    // Tabel Supplier (extended)
    tx.schema()
        .create("supplier_pengadaan", |table| {
            table.id();
            table.string("nama_supplier");
            table.string("nama_perusahaan");
            table.text("alamat");
            table.string("telepon");
            table.timestamps();
        })
        .await?;

    // Tabel Syarat PO
    tx.schema()
        .create("syarat_po", |table| {
            table.big_integer("urut");
            table.text("teks");
            table.boolean("aktif").default(true);
        })
        .await?;

    // Tabel Barang Vendor
    tx.schema()
        .create("barang_vendor", |table| {
            table.id();
            table.string("kode_barang").index();
            table.string("kode_barang_kontrak").nullable();
            table.string("nama_barang");
            table.string("satuan");
            table.decimal("stok", 15, 2).default(0);
            table.string("status_barang");
            table.text("keterangan").nullable();
            table.timestamps();
        })
        .await?;

    // Tabel Barang Pengadaan
    tx.schema()
        .create("barang_pengadaan", |table| {
            table.id();
            table.string("kode_barang").index();
            table.big_integer("id_kategori");
            table.big_integer("id_spk").nullable();
            table.string("jenis_barang");
            table.string("nama_barang");
            table.string("satuan");
            table.decimal("harga_kontrak", 15, 2).default(0);
            table.decimal("harga_max_pengadaan", 15, 2).default(0);
            table.timestamps();
        })
        .await?;

    // Tabel SPK
    tx.schema()
        .create("spk", |table| {
            table.id();
            table.string("no_spk").unique();
            table.string("tanggal_spk");
            table.string("nama");
            table.timestamps();
        })
        .await?;

    // Tabel Barang Permintaan
    tx.schema()
        .create("barang_permintaan", |table| {
            table.id();
            table.string("nomor_nemo");
            table.string("tanggal");
            table.string("tanggal_penyelesaian").nullable();
            table.big_integer("id_divisi");
            table.timestamps();
        })
        .await?;

    // Tabel Detail Barang Permintaan
    tx.schema()
        .create("detail_barang_permintaan", |table| {
            table.id();
            table.big_integer("id_permintaan").index();
            table.string("kode_barang");
            table.string("nama_barang");
            table.string("satuan");
            table.decimal("qty", 15, 2).default(0);
            table.text("keterangan").nullable();
            table.timestamps();
        })
        .await?;

    // Tabel Mutasi Barang
    tx.schema()
        .create("mutasi_barang", |table| {
            table.id();
            table.timestamp("timestamp");
            table.string("kode_barang");
            table.string("kode_barang_kontrak");
            table.string("nama_barang");
            table.string("satuan");
            table.decimal("stok_awal", 15, 2).default(0);
            table.decimal("stok_masuk", 15, 2).default(0);
            table.decimal("stok_keluar", 15, 2).default(0);
            table.decimal("stok_akhir", 15, 2).default(0);
            table.text("keterangan").nullable();
        })
        .await?;

    // Tabel Pembelian
    tx.schema()
        .create("pembelian", |table| {
            table.id();
            table.string("no_po");
            table.string("tanggal_po");
            table.big_integer("id_permintaan");
            table.big_integer("id_supplier");
            table.string("tanggal_kirim").nullable();
            table.string("skema_pembayaran");
            table.decimal("ppn", 15, 2).default(0);
            table.boolean("pakai_ppn").default(false);
            table.big_integer("syarat_po").nullable();
            table.timestamps();
        })
        .await?;

    // Tabel Detail Pembelian
    tx.schema()
        .create("detail_pembelian", |table| {
            table.id();
            table.big_integer("id_pembelian").index();
            table.string("id_barang_kontrak");
            table.big_integer("id_barang");
            table.string("nama_barang");
            table.big_integer("id_supplier");
            table.decimal("harga_kontrak", 15, 2).default(0);
            table.decimal("harga_vendor", 15, 2).default(0);
            table.decimal("qty_po", 15, 2).default(0);
            table.text("keterangan").nullable();
            table.timestamps();
        })
        .await?;

    // Tabel Pengiriman Barang
    tx.schema()
        .create("pengiriman_barang", |table| {
            table.id();
            table.string("no_permintaan");
            table.string("tanggal");
            table.string("no_sjn");
            table.string("tanggal_kirim");
            table.timestamps();
        })
        .await?;

    // Tabel Detail Pengiriman
    tx.schema()
        .create("detail_pengiriman", |table| {
            table.id();
            table.big_integer("id_pengiriman").index();
            table.string("kode_barang_kontrak");
            table.string("kode_barang");
            table.string("nama_barang");
            table.string("satuan");
            table.decimal("harga_vendor", 15, 2).default(0);
            table.decimal("harga_kontrak", 15, 2).default(0);
            table.decimal("qty_permintaan", 15, 2).default(0);
            table.decimal("qty_kirim", 15, 2).default(0);
            table.text("keterangan").nullable();
            table.timestamps();
        })
        .await?;

    // Tabel Retur Barang
    tx.schema()
        .create("retur_barang", |table| {
            table.id();
            table.string("no_permintaan");
            table.string("tanggal");
            table.string("no_retur");
            table.string("tanggal_ambil");
            table.timestamps();
        })
        .await?;

    // Tabel Detail Retur
    tx.schema()
        .create("detail_retur", |table| {
            table.id();
            table.big_integer("id_retur").index();
            table.string("kode_barang_kontrak");
            table.string("kode_barang");
            table.string("nama_barang");
            table.string("satuan");
            table.decimal("harga_kontrak", 15, 2).default(0);
            table.decimal("qty_retur", 15, 2).default(0);
            table.timestamps();
        })
        .await?;

    // Tabel Settings
    tx.schema()
        .create("settings", |table| {
            table.id();
            table.string("key").unique();
            table.text("value");
            table.timestamps();
        })
        .await?;

    // Tabel Users (extended - separate from auth users)
    tx.schema()
        .create("user_pengadaan", |table| {
            table.id();
            table.string("username").unique();
            table.string("password");
            table.string("nama");
            table.string("role");
            table.timestamps();
        })
        .await
}
