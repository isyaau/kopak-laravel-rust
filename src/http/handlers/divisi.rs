use laravel::http::Download;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::http::handlers::excel;
use crate::models::Divisi;

const HEADERS: [&str; 2] = ["Nama Divisi", "Instansi"];

#[laravel::input(fills = Divisi)]
#[validate(authenticated)]
pub struct NewDivisi {
    #[validate(required, max_length(255))]
    pub nama_divisi: String,
    #[validate(max_length(255))]
    pub instansi: Option<String>,
}

#[laravel::query]
pub struct IndexQuery {
    pub q: Option<String>,
    pub per_page: Option<u64>,
}

pub async fn index(Query(query): Query<IndexQuery>) -> laravel::Result<Page> {
    let per_page = query.per_page.unwrap_or(20).clamp(5, 100);

    let mut divisi = Divisi::query();

    if let Some(q) = query.q.as_deref().map(str::trim).filter(|q| !q.is_empty()) {
        divisi = divisi.filter(laravel::db::col("nama_divisi").contains(q));
    }

    let divisi = divisi
        .order_by("nama_divisi")
        .paginate(per_page)
        .await?
        .with_query_string();

    Ok(inertia::render("Divisi/Index", props! { divisi }))
}

pub async fn show(divisi: Divisi) -> Page {
    inertia::render("Divisi/Show", props! { divisi })
}

pub async fn create() -> Page {
    let divisi = serde_json::json!({ "nama_divisi": "", "instansi": "" });
    inertia::render("Divisi/Form", props! { divisi })
}

pub async fn store(Valid(input): Valid<NewDivisi>) -> laravel::Result<Redirect> {
    create!(Divisi { ..input }).await?;

    inertia::flash("toast", "Divisi berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn edit(divisi: Divisi) -> Page {
    inertia::render("Divisi/Form", props! { divisi })
}

pub async fn update(mut divisi: Divisi, Valid(input): Valid<NewDivisi>) -> laravel::Result<Redirect> {
    laravel::model::update!(divisi { ..input }).await?;

    inertia::flash("toast", "Divisi berhasil diperbarui.")?;

    Ok(redirect!(index))
}

pub async fn destroy(divisi: Divisi) -> laravel::Result<Redirect> {
    divisi.delete().await?;

    inertia::flash("toast", "Divisi berhasil dihapus.")?;

    Ok(redirect!(index))
}

pub async fn export() -> laravel::Result<Download> {
    let divisi = Divisi::query().order_by("nama_divisi").get().await?;

    let rows = divisi
        .into_iter()
        .map(|item| vec![item.nama_divisi, item.instansi.unwrap_or_default()])
        .collect::<Vec<_>>();

    let bytes = excel::export("Divisi", &HEADERS, &rows)?;

    Ok(Download::new("data-divisi.xlsx", bytes))
}

pub async fn template() -> laravel::Result<Download> {
    let bytes = excel::export("Template Divisi", &HEADERS, &[])?;

    Ok(Download::new("template-import-divisi.xlsx", bytes))
}

pub async fn import(Valid(form): Valid<excel::ImportExcel>) -> laravel::Result<Redirect> {
    let bytes = form.file.bytes().await?;

    match import_rows(&bytes).await {
        Ok(count) => {
            inertia::flash("toast", format!("{count} divisi berhasil diimpor."))?;
        }
        Err(message) => {
            inertia::flash("toast_error", format!("Import gagal: {message}"))?;
        }
    }

    Ok(redirect!(index))
}

async fn import_rows(bytes: &[u8]) -> Result<usize, String> {
    let sheet = excel::read(bytes).map_err(|error| error.to_string())?;

    let nama = sheet
        .column("Nama Divisi")
        .ok_or("Kolom \"Nama Divisi\" tidak ditemukan.")?;
    let instansi = sheet.column("Instansi");

    let mut imported = 0;

    for (index, row) in sheet.rows.iter().enumerate() {
        let nama_divisi = sheet.value(row, Some(nama));

        if nama_divisi.is_empty() {
            continue;
        }

        if nama_divisi.len() > 255 {
            return Err(format!("Baris {}: nama divisi terlalu panjang.", index + 2));
        }

        let instansi = sheet.value(row, instansi);
        let instansi = if instansi.is_empty() { None } else { Some(instansi) };

        create!(Divisi { nama_divisi, instansi })
            .await
            .map_err(|error| format!("Baris {}: {error}", index + 2))?;

        imported += 1;
    }

    Ok(imported)
}
