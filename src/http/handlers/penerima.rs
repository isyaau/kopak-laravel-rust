use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::models::Penerima;

#[laravel::input(fills = Penerima)]
#[validate(authenticated)]
pub struct NewPenerima {
    #[validate(required, max_length(255))]
    pub nama: String,
    #[validate(max_length(20))]
    pub nip: Option<String>,
    #[validate(required, max_length(100))]
    pub unit_kerja: String,
    #[validate(max_length(100))]
    pub jabatan: Option<String>,
    #[validate(max_length(15))]
    pub telepon: Option<String>,
    #[validate(max_length(255))]
    pub email: Option<String>,
    #[validate(required)]
    pub aktif: bool,
}

#[laravel::query]
pub struct IndexQuery {
    pub per_page: Option<u64>,
}

pub async fn index(Query(query): Query<IndexQuery>) -> laravel::Result<Page> {
    let per_page = query.per_page.unwrap_or(20).clamp(5, 100);
    let penerima = Penerima::query()
        .order_by("nama")
        .paginate(per_page)
        .await?
        .with_query_string();

    Ok(inertia::render("Penerima/Index", props! { penerima }))
}

pub async fn show(penerima: Penerima) -> Page {
    inertia::render("Penerima/Show", props! { penerima })
}

pub async fn create() -> Page {
    let penerima = serde_json::json!({
        "nama": "",
        "nip": "",
        "unit_kerja": "",
        "jabatan": "",
        "telepon": "",
        "email": "",
        "aktif": true,
    });

    inertia::render("Penerima/Form", props! { penerima })
}

pub async fn store(Valid(input): Valid<NewPenerima>) -> laravel::Result<Redirect> {
    create!(Penerima { ..input }).await?;

    inertia::flash("toast", "Penerima berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn edit(penerima: Penerima) -> Page {
    inertia::render("Penerima/Form", props! { penerima })
}

pub async fn update(mut penerima: Penerima, Valid(input): Valid<NewPenerima>) -> laravel::Result<Redirect> {
    laravel::model::update!(penerima { ..input }).await?;

    inertia::flash("toast", "Penerima berhasil diperbarui.")?;

    Ok(redirect!(index))
}

pub async fn destroy(penerima: Penerima) -> laravel::Result<Redirect> {
    penerima.delete().await?;

    inertia::flash("toast", "Penerima berhasil dihapus.")?;

    Ok(redirect!(index))
}
