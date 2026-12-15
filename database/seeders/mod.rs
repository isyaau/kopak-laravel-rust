use laravel::db::seeder;
use laravel::model::create;

use crate::models::User;

mod pengadaan_atk_seeder;
mod sistem_pengadaan_seeder;

pub use pengadaan_atk_seeder::pengadaan_atk;
pub use sistem_pengadaan_seeder::sistem_pengadaan;

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    if User::query().count().await? == 0 {
        create!(User::factory() {
            name: "Administrator",
            email: "admin@kopin.id",
            password: "admin123",
        })
        .await?;
    }

    sistem_pengadaan().await?;
    pengadaan_atk().await?;

    Ok(())
}
