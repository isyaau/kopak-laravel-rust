use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::MutasiBarang;

#[laravel::query]
#[derive(serde::Serialize)]
pub struct MutasiFilters {
    pub q: Option<String>,
    pub per_page: Option<u64>,
}

pub async fn index(Query(filters): Query<MutasiFilters>) -> laravel::Result<Page> {
    let mut query = MutasiBarang::query();

    if let Some(q) = filters.q.as_deref().map(str::trim).filter(|q| !q.is_empty()) {
        query = query.filter(
            laravel::db::col("nama_barang").contains(q)
                | laravel::db::col("kode_barang").contains(q)
                | laravel::db::col("kode_barang_kontrak").contains(q),
        );
    }

    let per_page = filters.per_page.unwrap_or(20).clamp(5, 100);
    let mutasi = query.order_by("id").paginate(per_page).await?.with_query_string();

    Ok(inertia::render("MutasiBarang/Index", props! { mutasi, filters }))
}

pub async fn show(mutasi_barang: MutasiBarang) -> Page {
    inertia::render("MutasiBarang/Show", props! { mutasi_barang })
}
