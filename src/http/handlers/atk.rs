use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::models::Atk;

#[laravel::input(fills = Atk)]
#[validate(authenticated)]
pub struct NewAtk {
    #[validate(required, max_length(255))]
    pub nama: String,
    #[validate(required, max_length(50))]
    pub kode: String,
    #[validate(required, max_length(100))]
    pub kategori: String,
    #[validate(required, max_length(50))]
    pub satuan: String,
    #[validate(required)]
    pub harga_satuan: i64,
    #[validate(required)]
    pub stok_awal: i64,
    #[validate(required)]
    pub stok_minimal: i64,
    #[validate(max_length(50))]
    pub satuan_pembelian: Option<String>,
    #[validate(required)]
    pub konversi: i64,
    #[validate(max_length(500))]
    pub keterangan: Option<String>,
    #[validate(required)]
    pub aktif: bool,
}

#[laravel::query]
#[derive(serde::Serialize)]
pub struct AtkFilters {
    pub q: Option<String>,
    pub kategori: Option<String>,
    pub aktif: Option<bool>,
    pub per_page: Option<u64>,
}

pub async fn index(Query(filters): Query<AtkFilters>) -> laravel::Result<Page> {
    let mut query = Atk::query();

    if let Some(q) = &filters.q {
        query = query.filter(laravel::db::col("nama").like(format!("%{}%", q)));
    }
    if let Some(kategori) = &filters.kategori {
        query = query.filter(laravel::db::col("kategori").eq(kategori.as_str()));
    }
    if let Some(aktif) = filters.aktif {
        query = query.filter(laravel::db::col("aktif").eq(aktif));
    }

    let per_page = filters.per_page.unwrap_or(20).clamp(5, 100);
    let atk = query.order_by("nama").paginate(per_page).await?.with_query_string();

    Ok(inertia::render("Atk/Index", props! { atk, filters }))
}

pub async fn show(atk: Atk) -> Page {
    inertia::render("Atk/Show", props! { atk })
}

pub async fn create() -> Page {
    let atk = serde_json::json!({
        "nama": "",
        "kode": "",
        "kategori": "Kertas",
        "satuan": "",
        "harga_satuan": 0,
        "stok_awal": 0,
        "stok_akhir": 0,
        "stok_minimal": 0,
        "satuan_pembelian": serde_json::Value::Null,
        "konversi": 1,
        "keterangan": "",
        "aktif": true,
    });

    inertia::render("Atk/Form", props! { atk })
}

pub async fn store(Valid(input): Valid<NewAtk>) -> laravel::Result<Redirect> {
    create!(Atk { ..input }).await?;

    inertia::flash("toast", "ATK berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn edit(atk: Atk) -> Page {
    inertia::render("Atk/Form", props! { atk })
}

pub async fn update(mut atk: Atk, Valid(input): Valid<NewAtk>) -> laravel::Result<Redirect> {
    laravel::model::update!(atk { ..input }).await?;

    inertia::flash("toast", "ATK berhasil diperbarui.")?;

    Ok(redirect!(index))
}

pub async fn destroy(atk: Atk) -> laravel::Result<Redirect> {
    atk.delete().await?;

    inertia::flash("toast", "ATK berhasil dihapus.")?;

    Ok(redirect!(index))
}
