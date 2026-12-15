use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("divisi", |table| {
            table.string("instansi").nullable();
        })
        .await?;

    Ok(())
}
