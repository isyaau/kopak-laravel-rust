use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    // Sesi stock opname: header menyimpan ringkasan, item menyimpan selisih fisik vs sistem.
    tx.schema()
        .create("stok_opname", |table| {
            table.id();
            table.string("tanggal");
            table.string("petugas");
            table.text("catatan").nullable();
            table.big_integer("jumlah_item").default(0);
            table.decimal("total_selisih", 15, 2).default(0);
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("stok_opname_item", |table| {
            table.id();
            table.big_integer("id_stok_opname").index();
            table.string("kode_barang");
            table.string("nama_barang");
            table.string("satuan");
            table.decimal("stok_sistem", 15, 2).default(0);
            table.decimal("stok_fisik", 15, 2).default(0);
            table.decimal("selisih", 15, 2).default(0);
            table.text("keterangan").nullable();
        })
        .await?;

    Ok(())
}
