use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    // Stok dimiliki barang vendor, jadi mutasi lama ikut memakai nama dan satuan barang vendor.
    tx.query(
        "UPDATE mutasi_barang m \
         SET nama_barang = b.nama_barang, satuan = b.satuan \
         FROM barang_vendor b \
         WHERE m.kode_barang = b.kode_barang",
    )
    .statement()
    .await?;

    tx.schema()
        .alter("mutasi_barang", |table| {
            table.drop_column("kode_barang_kontrak");
        })
        .await?;

    Ok(())
}
