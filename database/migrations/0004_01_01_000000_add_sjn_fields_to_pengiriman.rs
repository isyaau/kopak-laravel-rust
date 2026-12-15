use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    // Kolom tambahan untuk format Surat Jalan resmi KOPINKA.
    tx.schema()
        .alter("pengiriman_barang", |table| {
            table.string("kepada").nullable();
            table.string("no_spk").nullable();
            table.string("tanggal_spk").nullable();
            table.string("divisi").nullable();
        })
        .await?;

    Ok(())
}
