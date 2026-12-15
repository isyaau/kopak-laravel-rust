use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::models::Settings;

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateSetting {
    #[validate(required, max_length(5000))]
    pub value: String,
}

/// Pengaturan bawaan yang dipakai formulir pengaturan.
/// Nilai yang sudah ada tidak pernah ditimpa.
const DEFAULT_SETTINGS: &[(&str, &str)] = &[
    ("nama_instansi", "Koperasi Jasa Pegawai Industri Kereta Api"),
    ("nama_koperasi", "KOPINKA"),
    ("badan_hukum", ""),
    ("npwp", ""),
    ("alamat", "Jl. Pahlawan No. 1 Madiun"),
    ("kota", "Madiun"),
    ("telepon", "0351-123456"),
    ("email", ""),
    ("website", ""),
    ("kepala_koperasi", "Endah Romayanti"),
    ("staff_pengadaan", "Fikry Augusta P"),
    ("ppn_default", "11"),
];

async fn ensure_default_settings() -> laravel::Result<()> {
    let existing: Vec<String> = Settings::query()
        .get()
        .await?
        .into_iter()
        .map(|item| item.key)
        .collect();

    for (key, value) in DEFAULT_SETTINGS {
        if existing.iter().any(|item| item == key) {
            continue;
        }

        create!(Settings {
            key: key.to_string(),
            value: value.to_string(),
        })
        .await?;
    }

    Ok(())
}

pub async fn index() -> laravel::Result<Page> {
    ensure_default_settings().await?;

    let settings = Settings::query().order_by("key").get().await?;

    Ok(inertia::render("Settings/Index", props! { settings }))
}

pub async fn edit(settings: Settings) -> Page {
    inertia::render("Settings/Form", props! { settings })
}

pub async fn update(mut settings: Settings, Valid(input): Valid<UpdateSetting>) -> laravel::Result<Redirect> {
    laravel::model::update!(settings { value: input.value }).await?;

    inertia::flash("toast", "Pengaturan berhasil diperbarui.")?;

    Ok(redirect!(index))
}
