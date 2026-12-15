use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::models::Kategori;

#[laravel::input(fills = Kategori)]
#[validate(authenticated)]
pub struct NewKategori {
    #[validate(required, max_length(50))]
    pub kode_kategori: String,
    #[validate(required, max_length(255))]
    pub nama_kategori: String,
}

#[laravel::query]
pub struct IndexQuery {
    pub q: Option<String>,
    pub per_page: Option<u64>,
}

pub async fn index(Query(query): Query<IndexQuery>) -> laravel::Result<Page> {
    let per_page = query.per_page.unwrap_or(20).clamp(5, 100);

    let mut kategori = Kategori::query();

    if let Some(q) = query.q.as_deref().map(str::trim).filter(|q| !q.is_empty()) {
        kategori = kategori
            .filter(laravel::db::col("kode_kategori").contains(q) | laravel::db::col("nama_kategori").contains(q));
    }

    let kategori = kategori
        .order_by("kode_kategori")
        .paginate(per_page)
        .await?
        .with_query_string();

    Ok(inertia::render("Kategori/Index", props! { kategori }))
}

pub async fn show(kategori: Kategori) -> Page {
    inertia::render("Kategori/Show", props! { kategori })
}

pub async fn create() -> Page {
    let kategori = serde_json::json!({ "kode_kategori": "", "nama_kategori": "" });
    inertia::render("Kategori/Form", props! { kategori })
}

pub async fn store(Valid(input): Valid<NewKategori>) -> laravel::Result<Redirect> {
    create!(Kategori { ..input }).await?;

    inertia::flash("toast", "Kategori berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn edit(kategori: Kategori) -> Page {
    inertia::render("Kategori/Form", props! { kategori })
}

pub async fn update(mut kategori: Kategori, Valid(input): Valid<NewKategori>) -> laravel::Result<Redirect> {
    laravel::model::update!(kategori { ..input }).await?;

    inertia::flash("toast", "Kategori berhasil diperbarui.")?;

    Ok(redirect!(index))
}

pub async fn destroy(kategori: Kategori) -> laravel::Result<Redirect> {
    kategori.delete().await?;

    inertia::flash("toast", "Kategori berhasil dihapus.")?;

    Ok(redirect!(index))
}
