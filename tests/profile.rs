use app::models::User;
use laravel::testing::prelude::*;
use serde_json::json;

#[laravel::test]
async fn the_profile_page_shows_the_signed_in_user(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/profile")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Profile/Edit")
        .equals("user.name", user.name.clone())
        .equals("user.email", user.email.clone());

    Ok(())
}

#[laravel::test]
async fn a_user_can_update_their_own_profile(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.put("/profile")
        .acting_as(&user)
        .json(json!({ "name": "Nama Baru", "email": "baru@kopin.id" }))
        .await
        .assert_redirect();

    let updated = User::query()
        .filter(laravel::db::col("id").eq(user.id))
        .first()
        .await?
        .expect("user masih tersedia");

    assert_eq!(updated.name, "Nama Baru");
    assert_eq!(updated.email, "baru@kopin.id");

    Ok(())
}

#[laravel::test]
async fn a_user_can_change_their_password(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.put("/profile/password")
        .acting_as(&user)
        .json(json!({
            "current_password": "password",
            "password": "sandi-baru-123",
            "password_confirmation": "sandi-baru-123",
        }))
        .await
        .assert_redirect();

    let updated = User::query()
        .filter(laravel::db::col("id").eq(user.id))
        .first()
        .await?
        .expect("user masih tersedia");

    assert!(laravel::hash::check("sandi-baru-123", &updated.password).await);

    Ok(())
}
