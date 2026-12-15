use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::models::Supplier;

#[laravel::input(fills = Supplier)]
#[validate(authenticated)]
pub struct NewSupplier {
    #[validate(required, max_length(255))]
    pub nama: String,
    #[validate(required, max_length(20))]
    pub nip: String,
    #[validate(max_length(500))]
    pub alamat: Option<String>,
    #[validate(max_length(15))]
    pub telepon: Option<String>,
    #[validate(max_length(255))]
    pub email: Option<String>,
    #[validate(max_length(100))]
    pub kontak: Option<String>,
    #[validate(max_length(50))]
    pub no_rekening: Option<String>,
    #[validate(max_length(50))]
    pub bank: Option<String>,
    #[validate(max_length(20))]
    pub npwp: Option<String>,
    #[validate(required)]
    pub limit_kredit: i64,
    #[validate(required)]
    pub saldo_kredit: i64,
    #[validate(required)]
    pub aktif: bool,
}

#[laravel::query]
pub struct IndexQuery {
    pub per_page: Option<u64>,
}

pub async fn index(Query(query): Query<IndexQuery>) -> laravel::Result<Page> {
    let per_page = query.per_page.unwrap_or(20).clamp(5, 100);
    let suppliers = Supplier::query()
        .order_by("nama")
        .paginate(per_page)
        .await?
        .with_query_string();

    Ok(inertia::render("Suppliers/Index", props! { suppliers }))
}

pub async fn show(supplier: Supplier) -> Page {
    inertia::render("Suppliers/Show", props! { supplier })
}

pub async fn create() -> Page {
    let supplier = serde_json::json!({
        "nama": "",
        "nip": "",
        "alamat": "",
        "telepon": "",
        "email": "",
        "kontak": "",
        "no_rekening": "",
        "bank": "",
        "npwp": "",
        "limit_kredit": 0,
        "saldo_kredit": 0,
        "aktif": true,
    });

    inertia::render("Suppliers/Form", props! { supplier })
}

pub async fn store(Valid(input): Valid<NewSupplier>) -> laravel::Result<Redirect> {
    create!(Supplier { ..input }).await?;

    inertia::flash("toast", "Supplier berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn edit(supplier: Supplier) -> Page {
    inertia::render("Suppliers/Form", props! { supplier })
}

pub async fn update(mut supplier: Supplier, Valid(input): Valid<NewSupplier>) -> laravel::Result<Redirect> {
    laravel::model::update!(supplier { ..input }).await?;

    inertia::flash("toast", "Supplier berhasil diperbarui.")?;

    Ok(redirect!(index))
}

pub async fn destroy(supplier: Supplier) -> laravel::Result<Redirect> {
    supplier.delete().await?;

    inertia::flash("toast", "Supplier berhasil dihapus.")?;

    Ok(redirect!(index))
}
