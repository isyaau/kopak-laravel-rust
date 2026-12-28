use app::models::User;
use laravel::http::client::{self, Attachment};
use laravel::testing::prelude::*;
use serde_json::json;

#[laravel::test]
async fn the_update_page_detects_a_newer_release(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _http = client::fake().with(
        "api.github.com/repos/isyaau/kopak-laravel-rust/releases/latest",
        json!({
            "tag_name": "v9.9.9",
            "name": "Rilis Uji",
            "body": "Perbaikan dan peningkatan.",
            "html_url": "https://github.com/isyaau/kopak-laravel-rust/releases/tag/v9.9.9",
            "published_at": "2026-12-01T08:00:00Z",
        }),
    );

    app.get("/pembaruan")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Pembaruan/Index")
        .equals("info.ada_pembaruan", true)
        .equals("info.versi_sekarang", env!("CARGO_PKG_VERSION"))
        .equals("info.versi_terbaru", "v9.9.9")
        .equals("info.sumber", "Rilis GitHub")
        .equals("info.nama_rilis", "Rilis Uji")
        .equals("bisa_update", false)
        .equals("terpasang", false);

    Ok(())
}

#[laravel::test]
async fn the_update_page_reports_when_the_app_is_up_to_date(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let versi = format!("v{}", env!("CARGO_PKG_VERSION"));
    let _http = client::fake().with(
        "api.github.com/repos/isyaau/kopak-laravel-rust/releases/latest",
        json!({ "tag_name": versi }),
    );

    app.get("/pembaruan")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Pembaruan/Index")
        .equals("info.ada_pembaruan", false)
        .equals("info.versi_terbaru", versi);

    Ok(())
}

#[laravel::test]
async fn the_update_page_reports_when_the_release_has_an_installer(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _http = client::fake().with(
        "api.github.com/repos/isyaau/kopak-laravel-rust/releases/latest",
        json!({
            "tag_name": "v9.9.9",
            "assets": [
                { "name": "catatan.txt", "size": 128 },
                { "name": "KOPINKA-Setup-9.9.9.exe", "size": 95_000_000 },
            ],
        }),
    );

    app.get("/pembaruan")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Pembaruan/Index")
        .equals("info.installer_tersedia", true)
        .equals("info.installer_nama", "KOPINKA-Setup-9.9.9.exe");

    Ok(())
}

#[laravel::test]
async fn the_update_page_reports_when_the_release_has_no_installer(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _http = client::fake().with(
        "api.github.com/repos/isyaau/kopak-laravel-rust/releases/latest",
        json!({ "tag_name": "v9.9.9", "assets": [] }),
    );

    app.get("/pembaruan")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Pembaruan/Index")
        .equals("info.installer_tersedia", false);

    Ok(())
}

#[laravel::test]
async fn the_update_page_survives_a_github_connection_failure(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _http = client::fake().with("*", client::failed_connection());

    app.get("/pembaruan")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Pembaruan/Index")
        .equals("info.ada_pembaruan", false);

    Ok(())
}

#[laravel::test]
async fn regular_users_cannot_start_an_update(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/pembaruan/jalankan")
        .acting_as(&user)
        .await
        .assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn regular_users_cannot_roll_back_an_update(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/pembaruan/rollback")
        .acting_as(&user)
        .await
        .assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn regular_users_cannot_manage_database_backups(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let nama = "manual-20261215-120000.dump";

    app.post("/pembaruan/backup").acting_as(&user).await.assert_forbidden();
    app.post("/pembaruan/backup/unggah")
        .attach(
            "backup",
            Attachment::from_data([b"PGDMP".as_slice(), &[0u8; 2048]].concat(), "cadangan.dump"),
        )
        .acting_as(&user)
        .await
        .assert_forbidden();
    app.get(format!("/pembaruan/backup/{nama}/unduh"))
        .acting_as(&user)
        .await
        .assert_forbidden();
    app.post(format!("/pembaruan/backup/{nama}/pulihkan"))
        .acting_as(&user)
        .await
        .assert_forbidden();
    app.delete(format!("/pembaruan/backup/{nama}"))
        .acting_as(&user)
        .await
        .assert_forbidden();

    Ok(())
}

#[laravel::test]
async fn the_update_page_lists_database_backups(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _http = client::fake().with(
        "api.github.com/repos/isyaau/kopak-laravel-rust/releases/latest",
        json!({ "tag_name": "v9.9.9" }),
    );

    app.get("/pembaruan")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Pembaruan/Index")
        .has("backups");

    Ok(())
}

#[laravel::test]
async fn the_update_status_endpoint_returns_json(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/pembaruan/status").acting_as(&user).await.assert_status(200);

    Ok(())
}
