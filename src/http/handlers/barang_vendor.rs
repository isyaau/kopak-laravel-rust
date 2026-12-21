use laravel::http::Download;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::handlers::excel;
use crate::models::{BarangPengadaan, BarangVendor};

// ===== Barang Vendor =====

const EXPORT_HEADERS: [&str; 7] = [
    "Kode Barang",
    "Kode Barang Kontrak",
    "Nama Barang",
    "Satuan",
    "Stok",
    "Status Barang",
    "Keterangan",
];

const TEMPLATE_HEADERS: [&str; 6] = [
    "Kode Barang Kontrak",
    "Nama Barang",
    "Satuan",
    "Stok",
    "Status Barang",
    "Keterangan",
];

#[laravel::input(fills = BarangVendor)]
#[validate(authenticated)]
pub struct NewBarangVendor {
    #[validate(max_length(50), exists(BarangPengadaan::kode_barang))]
    pub kode_barang_kontrak: Option<String>,
    #[validate(required, max_length(255))]
    pub nama_barang: String,
    #[validate(required, max_length(50))]
    pub satuan: String,
    #[validate(required, min_value(0))]
    pub stok: i64,
    #[validate(required, max_length(50), one_of("Utama", "Alternatif", "Varian"))]
    pub status_barang: String,
    #[validate(max_length(500))]
    pub keterangan: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct QuickBarangVendor {
    #[validate(required, max_length(50), exists(BarangPengadaan::kode_barang))]
    pub kode_barang_kontrak: String,
    #[validate(required, max_length(255))]
    pub nama_barang: String,
    #[validate(required, max_length(50))]
    pub satuan: String,
    #[validate(required, min_value(0))]
    pub stok: i64,
    #[serde(default)]
    pub status_barang: Option<String>,
    #[validate(max_length(500))]
    pub keterangan: Option<String>,
}

#[laravel::query]
pub struct IndexQuery {
    pub q: Option<String>,
    pub per_page: Option<u64>,
}

#[laravel::query]
pub struct CreateQuery {
    pub kode_barang_kontrak: Option<String>,
}

async fn ensure_utama_unik(
    kode_barang_kontrak: Option<&str>,
    status_barang: &str,
    ignore_id: Option<u64>,
) -> laravel::Result<()> {
    if status_barang != "Utama" {
        return Ok(());
    }

    let Some(kode) = kode_barang_kontrak.map(str::trim).filter(|kode| !kode.is_empty()) else {
        return Ok(());
    };

    let existing = BarangVendor::query()
        .filter(laravel::db::col("kode_barang_kontrak").eq(kode))
        .filter(laravel::db::col("status_barang").eq("Utama"))
        .get()
        .await?;

    if existing.iter().any(|vendor| Some(vendor.id) != ignore_id) {
        invalid!(
            "status_barang" =>
                format!(
                    "Barang pengadaan {kode} sudah memiliki barang vendor Utama. Pilih status Alternatif atau Varian, atau ubah status barang vendor lain terlebih dahulu."
                )
        );
    }

    Ok(())
}

pub async fn index(Query(query): Query<IndexQuery>) -> laravel::Result<Page> {
    let per_page = query.per_page.unwrap_or(20).clamp(5, 100);

    let mut barang_vendor = BarangVendor::query();

    if let Some(q) = query.q.as_deref().map(str::trim).filter(|q| !q.is_empty()) {
        barang_vendor = barang_vendor.filter(
            laravel::db::col("kode_barang").contains(q)
                | laravel::db::col("kode_barang_kontrak").contains(q)
                | laravel::db::col("nama_barang").contains(q)
                | laravel::db::col("status_barang").contains(q),
        );
    }

    let barang_vendor = barang_vendor
        .order_by("kode_barang")
        .paginate(per_page)
        .await?
        .with_query_string();

    Ok(inertia::render("BarangVendor/Index", props! { barang_vendor }))
}

pub async fn show(barang: BarangVendor) -> Page {
    inertia::render("BarangVendor/Show", props! { barang })
}

pub async fn create(Query(query): Query<CreateQuery>) -> laravel::Result<Page> {
    let barang_pengadaan = BarangPengadaan::query().order_by("nama_barang").get().await?;
    let selected = query
        .kode_barang_kontrak
        .as_deref()
        .map(str::trim)
        .filter(|kode| !kode.is_empty());
    let pengadaan = selected.and_then(|kode| barang_pengadaan.iter().find(|barang| barang.kode_barang == kode));
    let utama_ada = match selected {
        Some(kode) => BarangVendor::query()
            .filter(laravel::db::col("kode_barang_kontrak").eq(kode))
            .filter(laravel::db::col("status_barang").eq("Utama"))
            .first()
            .await?
            .is_some(),
        None => false,
    };

    let barang = serde_json::json!({
        "kode_barang_kontrak": selected.unwrap_or_default(),
        "nama_barang": pengadaan.map(|item| item.nama_barang.clone()).unwrap_or_default(),
        "satuan": pengadaan.map(|item| item.satuan.clone()).unwrap_or_default(),
        "stok": 0,
        "status_barang": if utama_ada { "Alternatif" } else { "Utama" },
        "keterangan": ""
    });

    Ok(inertia::render(
        "BarangVendor/Form",
        props! { barang, barang_pengadaan },
    ))
}

pub async fn store(Valid(mut input): Valid<NewBarangVendor>) -> laravel::Result<Redirect> {
    input.kode_barang_kontrak = input
        .kode_barang_kontrak
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty());
    ensure_utama_unik(input.kode_barang_kontrak.as_deref(), &input.status_barang, None).await?;

    let kode_barang = next_kode().await?;

    create!(BarangVendor { kode_barang, ..input }).await?;

    inertia::flash("toast", "Barang vendor berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn store_cepat(Valid(input): Valid<QuickBarangVendor>) -> laravel::Result<Redirect> {
    let kode_barang_kontrak = input.kode_barang_kontrak.trim().to_string();
    let status_barang = input
        .status_barang
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .unwrap_or("Utama")
        .to_string();

    if !matches!(status_barang.as_str(), "Utama" | "Alternatif" | "Varian") {
        invalid!("status_barang" => "Status barang harus Utama, Alternatif, atau Varian.");
    }

    ensure_utama_unik(Some(&kode_barang_kontrak), &status_barang, None).await?;

    let kode_barang = next_kode().await?;

    create!(BarangVendor {
        kode_barang,
        kode_barang_kontrak: Some(kode_barang_kontrak),
        nama_barang: input.nama_barang,
        satuan: input.satuan,
        stok: input.stok,
        status_barang: status_barang.clone(),
        keterangan: input.keterangan.filter(|value| !value.trim().is_empty()),
    })
    .await?;

    inertia::flash(
        "toast",
        format!("Barang vendor {} berhasil ditambahkan.", status_barang.to_lowercase()),
    )?;

    Ok(Redirect::back())
}

pub async fn edit(barang: BarangVendor) -> laravel::Result<Page> {
    let barang_pengadaan = BarangPengadaan::query().order_by("nama_barang").get().await?;

    Ok(inertia::render(
        "BarangVendor/Form",
        props! { barang, barang_pengadaan },
    ))
}

pub async fn update(mut barang: BarangVendor, Valid(mut input): Valid<NewBarangVendor>) -> laravel::Result<Redirect> {
    input.kode_barang_kontrak = input
        .kode_barang_kontrak
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty());
    ensure_utama_unik(
        input.kode_barang_kontrak.as_deref(),
        &input.status_barang,
        Some(barang.id),
    )
    .await?;

    laravel::model::update!(barang { ..input }).await?;

    inertia::flash("toast", "Barang vendor berhasil diperbarui.")?;

    Ok(redirect!(index))
}

pub async fn destroy(barang: BarangVendor) -> laravel::Result<Redirect> {
    barang.delete().await?;

    inertia::flash("toast", "Barang vendor berhasil dihapus.")?;

    Ok(redirect!(index))
}

pub async fn export() -> laravel::Result<Download> {
    let barang_vendor = BarangVendor::query().order_by("kode_barang").get().await?;

    let rows = barang_vendor
        .into_iter()
        .map(|item| {
            vec![
                item.kode_barang,
                item.kode_barang_kontrak.unwrap_or_default(),
                item.nama_barang,
                item.satuan,
                item.stok.to_string(),
                item.status_barang,
                item.keterangan.unwrap_or_default(),
            ]
        })
        .collect::<Vec<_>>();

    let bytes = excel::export("Barang Vendor", &EXPORT_HEADERS, &rows)?;

    Ok(Download::new("data-barang-vendor.xlsx", bytes))
}

pub async fn template() -> laravel::Result<Download> {
    let bytes = excel::export("Template Barang Vendor", &TEMPLATE_HEADERS, &[])?;

    Ok(Download::new("template-import-barang-vendor.xlsx", bytes))
}

pub async fn import(Valid(form): Valid<excel::ImportExcel>) -> laravel::Result<Redirect> {
    let bytes = form.file.bytes().await?;

    match import_rows(&bytes).await {
        Ok(count) => {
            inertia::flash("toast", format!("{count} barang vendor berhasil diimpor."))?;
        }
        Err(message) => {
            inertia::flash("toast_error", format!("Import gagal: {message}"))?;
        }
    }

    Ok(redirect!(index))
}

async fn import_rows(bytes: &[u8]) -> Result<usize, String> {
    let sheet = excel::read(bytes).map_err(|error| error.to_string())?;

    let kontrak = sheet.column("Kode Barang Kontrak");
    let nama = sheet
        .column("Nama Barang")
        .ok_or("Kolom \"Nama Barang\" tidak ditemukan.")?;
    let satuan = sheet.column("Satuan").ok_or("Kolom \"Satuan\" tidak ditemukan.")?;
    let stok = sheet.column("Stok").ok_or("Kolom \"Stok\" tidak ditemukan.")?;
    let status = sheet
        .column("Status Barang")
        .ok_or("Kolom \"Status Barang\" tidak ditemukan.")?;
    let keterangan = sheet.column("Keterangan");

    let mut imported = 0;

    for (index, row) in sheet.rows.iter().enumerate() {
        let row_number = index + 2;
        let nama_barang = sheet.value(row, Some(nama));

        if nama_barang.is_empty() {
            continue;
        }

        let stok_value = sheet.value(row, Some(stok));
        let stok = excel::parse_number(&stok_value)
            .ok_or_else(|| format!("Baris {row_number}: stok bukan angka yang valid."))?;

        let status_value = sheet.value(row, Some(status));
        let status_barang = match status_value.to_lowercase().as_str() {
            "utama" => "Utama".to_string(),
            "alternatif" => "Alternatif".to_string(),
            "varian" => "Varian".to_string(),
            _ => {
                return Err(format!(
                    "Baris {row_number}: status barang harus \"Utama\", \"Alternatif\", atau \"Varian\"."
                ));
            }
        };

        let kode_barang_kontrak = kontrak
            .map(|column| sheet.value(row, Some(column)))
            .filter(|value| !value.is_empty());

        let keterangan = keterangan
            .map(|column| sheet.value(row, Some(column)))
            .filter(|value| !value.is_empty());

        let kode_barang = next_kode()
            .await
            .map_err(|error| format!("Baris {row_number}: {error}"))?;

        create!(BarangVendor {
            kode_barang,
            kode_barang_kontrak,
            nama_barang,
            satuan: sheet.value(row, Some(satuan)),
            stok,
            status_barang,
            keterangan,
        })
        .await
        .map_err(|error| format!("Baris {row_number}: {error}"))?;

        imported += 1;
    }

    Ok(imported)
}

async fn next_kode() -> laravel::Result<String> {
    let mut number = BarangVendor::query().count().await? + 1;

    loop {
        let kode = format!("BV-{:03}", number);
        let taken = BarangVendor::query()
            .filter(laravel::db::col("kode_barang").eq(kode.as_str()))
            .first()
            .await?;

        if taken.is_none() {
            return Ok(kode);
        }

        number += 1;
    }
}
