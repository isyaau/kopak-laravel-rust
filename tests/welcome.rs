use app::models::User;
use app::seeders;
use laravel::testing::prelude::*;

#[laravel::test]
async fn the_welcome_page_renders(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/").acting_as(&user).await.assert_ok();

    Ok(())
}

#[laravel::test]
async fn dashboard_shares_application_version_metadata(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let tahun = laravel::now().date().year();

    app.get("/")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Welcome")
        .equals("appVersion", env!("CARGO_PKG_VERSION"))
        .equals("frameworkVersion", laravel::VERSION)
        .equals("year", tahun)
        .equals("permintaanBelumTuntas", 0);

    Ok(())
}

#[laravel::test]
async fn dashboard_shows_real_fulfillment_statistics(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    app.seed(seeders::sistem_pengadaan).await;

    app.get("/")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Welcome")
        .equals("stats.nilai_kontrak", 2_500_000)
        .equals("stats.nilai_modal", 2_400_000)
        .equals("stats.keuntungan", 100_000)
        .equals("stats.margin_persen", 4.0)
        .equals("stats.jumlah_permintaan", 1)
        .equals("stats.total_qty_permintaan", 50)
        .equals("stats.total_qty_dikirim", 50)
        .equals("stats.pemenuhan_persen", 100.0)
        .equals("stats.permintaan_selesai", 1)
        .equals("pemenuhan.0.nomor_nemo", "NEMO-001/2026")
        .equals("pemenuhan.0.pemenuhan", 100.0);

    Ok(())
}
