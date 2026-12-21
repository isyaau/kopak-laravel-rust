use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    // Harga Max Pengadaan kini dihitung sistem: Harga Kontrak * 100 / 112.
    tx.query("UPDATE barang_pengadaan SET harga_max_pengadaan = floor(harga_kontrak * 100 / 112)")
        .statement()
        .await?;

    Ok(())
}
