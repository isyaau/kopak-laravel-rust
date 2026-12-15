use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    // Tabel ATK (Alat Tulis Kantor)
    tx.schema()
        .create("atk", |table| {
            table.id();
            table.string("nama");
            table.string("kode").unique();
            table.string("kategori");
            table.string("satuan");
            table.decimal("harga_satuan", 15, 2).default(0);
            table.decimal("stok_awal", 15, 2).default(0);
            table.decimal("stok_akhir", 15, 2).default(0);
            table.decimal("stok_minimal", 15, 2).default(0);
            table.string("satuan_pembelian").nullable();
            table.decimal("konversi", 15, 2).default(1);
            table.text("keterangan").nullable();
            table.boolean("aktif").default(true);
            table.timestamps();
        })
        .await?;

    // Tabel Supplier
    tx.schema()
        .create("suppliers", |table| {
            table.id();
            table.string("nama");
            table.string("nip").unique();
            table.text("alamat").nullable();
            table.string("telepon").nullable();
            table.string("email").nullable();
            table.string("kontak").nullable();
            table.string("no_rekening").nullable();
            table.string("bank").nullable();
            table.string("npwp").nullable();
            table.decimal("limit_kredit", 15, 2).default(0);
            table.decimal("saldo_kredit", 15, 2).default(0);
            table.boolean("aktif").default(true);
            table.timestamps();
        })
        .await?;

    // Tabel Penerima
    tx.schema()
        .create("penerima", |table| {
            table.id();
            table.string("nama");
            table.string("nip").nullable();
            table.string("unit_kerja");
            table.string("jabatan").nullable();
            table.string("telepon").nullable();
            table.string("email").nullable();
            table.boolean("aktif").default(true);
            table.timestamps();
        })
        .await?;

    // Tabel Pengadaan
    tx.schema()
        .create("pengadaans", |table| {
            table.id();
            table.string("no_surat").unique();
            table.date("tanggal_pengajuan");
            table.date("tanggal_disetujui").nullable();
            table.string("no_pengadaan").nullable();
            table.date("tanggal_pengadaan").nullable();
            table.string("status").default("pending");
            table.decimal("total_nilai", 15, 2).default(0);
            table.text("keterangan").nullable();
            table.big_integer("pengaju_id");
            table.big_integer("disetujui_oleh_id").nullable();
            table.timestamps();
        })
        .await?;

    // Tabel Item Pengadaan
    tx.schema()
        .create("items_pengadaan", |table| {
            table.id();
            table.big_integer("pengadaan_id");
            table.big_integer("atk_id");
            table.decimal("jumlah", 15, 2).default(0);
            table.decimal("harga_satuan", 15, 2).default(0);
            table.decimal("subtotal", 15, 2).default(0);
            table.text("keterangan").nullable();
            table.timestamps();
        })
        .await?;

    // Tabel Penerimaan
    tx.schema()
        .create("penerimaans", |table| {
            table.id();
            table.big_integer("pengadaan_id");
            table.date("tanggal_penerimaan");
            table.string("no_bast").nullable();
            table.text("keterangan").nullable();
            table.big_integer("diterima_oleh_id");
            table.timestamps();
        })
        .await?;

    // Tabel Detail Penerimaan
    tx.schema()
        .create("details_penerimaan", |table| {
            table.id();
            table.big_integer("penerimaan_id");
            table.big_integer("item_pengadaan_id");
            table.decimal("jumlah_diterima", 15, 2).default(0);
            table.decimal("jumlah_reject", 15, 2).default(0);
            table.text("keterangan").nullable();
            table.timestamps();
        })
        .await
}
