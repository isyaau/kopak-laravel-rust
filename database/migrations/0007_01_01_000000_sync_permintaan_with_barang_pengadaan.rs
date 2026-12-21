use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    // Hubungkan barang vendor lama ke barang pengadaan dengan nama yang sama bila belum terhubung.
    tx.query(
        "UPDATE barang_vendor b \
         SET kode_barang_kontrak = p.kode_barang \
         FROM barang_pengadaan p \
         WHERE b.kode_barang_kontrak IS NULL \
           AND lower(trim(b.nama_barang)) = lower(trim(p.nama_barang)) \
           AND ( \
               SELECT count(*) FROM barang_pengadaan p2 \
               WHERE lower(trim(p2.nama_barang)) = lower(trim(p.nama_barang)) \
           ) = 1",
    )
    .statement()
    .await?;

    // Detail permintaan kini mengacu ke barang pengadaan, bukan barang vendor.
    tx.query(
        "UPDATE detail_barang_permintaan d \
         SET kode_barang = b.kode_barang_kontrak, \
             nama_barang = p.nama_barang, \
             satuan = p.satuan \
         FROM barang_vendor b \
         JOIN barang_pengadaan p ON p.kode_barang = b.kode_barang_kontrak \
         WHERE d.kode_barang = b.kode_barang \
           AND b.kode_barang_kontrak IS NOT NULL",
    )
    .statement()
    .await?;

    Ok(())
}
