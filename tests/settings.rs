use app::models::{Settings, User};
use laravel::prelude::*;
use laravel::testing::prelude::*;
use serde_json::json;

#[laravel::test]
async fn settings_page_exposes_professional_defaults(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/settings")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Settings/Index")
        .equals("settings.0.key", "alamat");

    let jumlah = Settings::query().count().await?;
    assert_eq!(jumlah, 12, "pengaturan bawaan lengkap tersedia");

    Ok(())
}

#[laravel::test]
async fn a_setting_value_can_be_updated(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    // Halaman index memastikan seluruh pengaturan bawaan tersedia.
    app.get("/settings").acting_as(&user).await.assert_ok();

    let setting = Settings::query()
        .filter(laravel::db::col("key").eq("nama_instansi"))
        .first()
        .await?
        .expect("pengaturan nama instansi tersedia");

    app.put(format!("/settings/{}", setting.id))
        .acting_as(&user)
        .json(json!({ "value": "Koperasi Baru" }))
        .await
        .assert_redirect();

    let updated = Settings::query()
        .filter(laravel::db::col("id").eq(setting.id))
        .first()
        .await?
        .expect("pengaturan masih tersedia");

    assert_eq!(updated.value, "Koperasi Baru");

    Ok(())
}
