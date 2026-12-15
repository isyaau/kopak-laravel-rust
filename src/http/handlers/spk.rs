use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::models::Spk;

#[laravel::input(fills = Spk)]
#[validate(authenticated)]
pub struct NewSpk {
    #[validate(required, max_length(50))]
    pub no_spk: String,
    #[validate(required)]
    pub tanggal_spk: String,
    #[validate(required, max_length(255))]
    pub nama: String,
}

#[laravel::query]
pub struct IndexQuery {
    pub q: Option<String>,
    pub per_page: Option<u64>,
}

pub async fn index(Query(query): Query<IndexQuery>) -> laravel::Result<Page> {
    let per_page = query.per_page.unwrap_or(20).clamp(5, 100);

    let mut spk = Spk::query();

    if let Some(q) = query.q.as_deref().map(str::trim).filter(|q| !q.is_empty()) {
        spk = spk.filter(laravel::db::col("no_spk").contains(q) | laravel::db::col("nama").contains(q));
    }

    let spk = spk.order_by("no_spk").paginate(per_page).await?.with_query_string();

    Ok(inertia::render("Spk/Index", props! { spk }))
}

pub async fn show(spk: Spk) -> Page {
    inertia::render("Spk/Show", props! { spk })
}

pub async fn create() -> Page {
    let spk = serde_json::json!({
        "no_spk": "",
        "tanggal_spk": laravel::now().format("%Y-%m-%d").to_string(),
        "nama": ""
    });
    inertia::render("Spk/Form", props! { spk })
}

pub async fn store(Valid(input): Valid<NewSpk>) -> laravel::Result<Redirect> {
    create!(Spk { ..input }).await?;

    inertia::flash("toast", "SPK berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn edit(spk: Spk) -> Page {
    inertia::render("Spk/Form", props! { spk })
}

pub async fn update(mut spk: Spk, Valid(input): Valid<NewSpk>) -> laravel::Result<Redirect> {
    laravel::model::update!(spk { ..input }).await?;

    inertia::flash("toast", "SPK berhasil diperbarui.")?;

    Ok(redirect!(index))
}

pub async fn destroy(spk: Spk) -> laravel::Result<Redirect> {
    spk.delete().await?;

    inertia::flash("toast", "SPK berhasil dihapus.")?;

    Ok(redirect!(index))
}
