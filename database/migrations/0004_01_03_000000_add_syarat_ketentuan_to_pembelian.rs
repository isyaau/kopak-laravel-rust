use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    // Daftar Syarat & Ketentuan per PO (JSON array). NULL = pakai template default.
    tx.schema()
        .alter("pembelian", |table| {
            table.text("syarat_ketentuan").nullable();
        })
        .await?;

    Ok(())
}
