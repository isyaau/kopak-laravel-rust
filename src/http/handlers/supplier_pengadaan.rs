use laravel::http::Download;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::http::handlers::excel;
use crate::models::SupplierPengadaan;

const HEADERS: [&str; 4] = ["Nama Supplier", "Nama Perusahaan", "Alamat", "Telepon"];

#[laravel::input(fills = SupplierPengadaan)]
#[validate(authenticated)]
pub struct NewSupplierPengadaan {
    #[validate(required, max_length(255))]
    pub nama_supplier: String,
    #[validate(required, max_length(255))]
    pub nama_perusahaan: String,
    #[validate(required, max_length(500))]
    pub alamat: String,
    #[validate(required, max_length(15))]
    pub telepon: String,
}

#[laravel::query]
pub struct IndexQuery {
    pub q: Option<String>,
    pub per_page: Option<u64>,
}

pub async fn index(Query(query): Query<IndexQuery>) -> laravel::Result<Page> {
    let per_page = query.per_page.unwrap_or(20).clamp(5, 100);

    let mut suppliers = SupplierPengadaan::query();

    if let Some(q) = query.q.as_deref().map(str::trim).filter(|q| !q.is_empty()) {
        suppliers = suppliers.filter(
            laravel::db::col("nama_supplier").contains(q)
                | laravel::db::col("nama_perusahaan").contains(q)
                | laravel::db::col("alamat").contains(q)
                | laravel::db::col("telepon").contains(q),
        );
    }

    let suppliers = suppliers
        .order_by("nama_supplier")
        .paginate(per_page)
        .await?
        .with_query_string();

    Ok(inertia::render("Supplier/Index", props! { suppliers }))
}

pub async fn show(supplier: SupplierPengadaan) -> Page {
    inertia::render("Supplier/Show", props! { supplier })
}

pub async fn create() -> Page {
    let supplier = serde_json::json!({
        "nama_supplier": "",
        "nama_perusahaan": "",
        "alamat": "",
        "telepon": ""
    });
    inertia::render("Supplier/Form", props! { supplier })
}

pub async fn store(Valid(input): Valid<NewSupplierPengadaan>) -> laravel::Result<Redirect> {
    create!(SupplierPengadaan { ..input }).await?;

    inertia::flash("toast", "Supplier berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn edit(supplier: SupplierPengadaan) -> Page {
    inertia::render("Supplier/Form", props! { supplier })
}

pub async fn update(
    mut supplier: SupplierPengadaan,
    Valid(input): Valid<NewSupplierPengadaan>,
) -> laravel::Result<Redirect> {
    laravel::model::update!(supplier { ..input }).await?;

    inertia::flash("toast", "Supplier berhasil diperbarui.")?;

    Ok(redirect!(index))
}

pub async fn destroy(supplier: SupplierPengadaan) -> laravel::Result<Redirect> {
    supplier.delete().await?;

    inertia::flash("toast", "Supplier berhasil dihapus.")?;

    Ok(redirect!(index))
}

pub async fn export() -> laravel::Result<Download> {
    let suppliers = SupplierPengadaan::query().order_by("nama_supplier").get().await?;

    let rows = suppliers
        .into_iter()
        .map(|supplier| {
            vec![
                supplier.nama_supplier,
                supplier.nama_perusahaan,
                supplier.alamat,
                supplier.telepon,
            ]
        })
        .collect::<Vec<_>>();

    let bytes = excel::export("Supplier", &HEADERS, &rows)?;

    Ok(Download::new("data-supplier.xlsx", bytes))
}

pub async fn template() -> laravel::Result<Download> {
    let bytes = excel::export("Template Supplier", &HEADERS, &[])?;

    Ok(Download::new("template-import-supplier.xlsx", bytes))
}

pub async fn import(Valid(form): Valid<excel::ImportExcel>) -> laravel::Result<Redirect> {
    let bytes = form.file.bytes().await?;

    let result = import_rows(&bytes).await;

    match result {
        Ok(count) => {
            inertia::flash("toast", format!("{count} supplier berhasil diimpor."))?;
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
        .column("Nama Supplier")
        .ok_or("Kolom \"Nama Supplier\" tidak ditemukan.")?;
    let perusahaan = sheet
        .column("Nama Perusahaan")
        .ok_or("Kolom \"Nama Perusahaan\" tidak ditemukan.")?;
    let alamat = sheet.column("Alamat").ok_or("Kolom \"Alamat\" tidak ditemukan.")?;
    let telepon = sheet.column("Telepon").ok_or("Kolom \"Telepon\" tidak ditemukan.")?;

    let mut imported = 0;

    for (index, row) in sheet.rows.iter().enumerate() {
        let nama_supplier = sheet.value(row, Some(nama));
        let nama_perusahaan = sheet.value(row, Some(perusahaan));
        let alamat = sheet.value(row, Some(alamat));
        let telepon = sheet.value(row, Some(telepon));

        if nama_supplier.is_empty() {
            continue;
        }

        if nama_supplier.len() > 255 || nama_perusahaan.len() > 255 || alamat.len() > 500 || telepon.len() > 15 {
            return Err(format!("Baris {}: panjang teks melebihi batas kolom.", index + 2));
        }

        create!(SupplierPengadaan {
            nama_supplier,
            nama_perusahaan,
            alamat,
            telepon,
        })
        .await
        .map_err(|error| format!("Baris {}: {error}", index + 2))?;

        imported += 1;
    }

    Ok(imported)
}
