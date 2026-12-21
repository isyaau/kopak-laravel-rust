use std::collections::HashMap;

use laravel::http::Download;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::http::handlers::excel;
use crate::models::{BarangPengadaan, Kategori, Spk};

const EXPORT_HEADERS: [&str; 8] = [
    "Kode Barang",
    "Kategori",
    "Kode SPK",
    "Jenis Barang",
    "Nama Barang",
    "Satuan",
    "Harga Kontrak",
    "Harga Max Pengadaan",
];

const TEMPLATE_HEADERS: [&str; 7] = [
    "Kode Barang",
    "Kategori",
    "Kode SPK",
    "Jenis Barang",
    "Nama Barang",
    "Satuan",
    "Harga Kontrak",
];

/// Harga Max Pengadaan = Harga Kontrak * 100 / 112, dibulatkan ke bawah ke rupiah penuh.
fn hitung_harga_max(harga_kontrak: i64) -> i64 {
    ((harga_kontrak as i128 * 100) / 112) as i64
}

#[laravel::input(fills = BarangPengadaan)]
#[validate(authenticated)]
pub struct NewBarangPengadaan {
    #[validate(required, max_length(50))]
    pub kode_barang: String,
    #[validate(required)]
    pub id_kategori: u64,
    pub id_spk: Option<u64>,
    #[validate(required, max_length(50))]
    pub jenis_barang: String,
    #[validate(required, max_length(255))]
    pub nama_barang: String,
    #[validate(required, max_length(50))]
    pub satuan: String,
    #[validate(required)]
    pub harga_kontrak: i64,
}

#[laravel::query]
pub struct IndexQuery {
    pub q: Option<String>,
    pub per_page: Option<u64>,
}

pub async fn index(Query(query): Query<IndexQuery>) -> laravel::Result<Page> {
    let per_page = query.per_page.unwrap_or(20).clamp(5, 100);

    let mut barang_pengadaan = BarangPengadaan::query();

    if let Some(q) = query.q.as_deref().map(str::trim).filter(|q| !q.is_empty()) {
        barang_pengadaan = barang_pengadaan.filter(
            laravel::db::col("kode_barang").contains(q)
                | laravel::db::col("nama_barang").contains(q)
                | laravel::db::col("jenis_barang").contains(q)
                | laravel::db::col("satuan").contains(q),
        );
    }

    let barang_pengadaan = barang_pengadaan
        .order_by("kode_barang")
        .paginate(per_page)
        .await?
        .with_query_string();

    let kategori = Kategori::query().order_by("nama_kategori").get().await?;
    let spk = Spk::query().order_by("no_spk").get().await?;

    Ok(inertia::render(
        "BarangPengadaan/Index",
        props! { barang_pengadaan, kategori, spk },
    ))
}

pub async fn show(barang_pengadaan: BarangPengadaan) -> laravel::Result<Page> {
    let kategori = Kategori::query().order_by("nama_kategori").get().await?;
    let spk = Spk::query().order_by("no_spk").get().await?;

    Ok(inertia::render(
        "BarangPengadaan/Show",
        props! { barang_pengadaan, kategori, spk },
    ))
}

pub async fn create() -> laravel::Result<Page> {
    let kategori = Kategori::query().order_by("nama_kategori").get().await?;
    let spk = Spk::query().order_by("no_spk").get().await?;

    let barang_pengadaan = serde_json::json!({
        "kode_barang": "",
        "id_kategori": 0,
        "id_spk": null,
        "jenis_barang": "",
        "nama_barang": "",
        "satuan": "",
        "harga_kontrak": 0,
        "harga_max_pengadaan": 0
    });

    Ok(inertia::render(
        "BarangPengadaan/Form",
        props! { barang_pengadaan, kategori, spk },
    ))
}

pub async fn store(Valid(input): Valid<NewBarangPengadaan>) -> laravel::Result<Redirect> {
    let harga_max_pengadaan = hitung_harga_max(input.harga_kontrak);

    create!(BarangPengadaan {
        harga_max_pengadaan,
        ..input
    })
    .await?;

    inertia::flash("toast", "Barang pengadaan berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn edit(barang_pengadaan: BarangPengadaan) -> laravel::Result<Page> {
    let kategori = Kategori::query().order_by("nama_kategori").get().await?;
    let spk = Spk::query().order_by("no_spk").get().await?;

    Ok(inertia::render(
        "BarangPengadaan/Form",
        props! { barang_pengadaan, kategori, spk },
    ))
}

pub async fn update(
    mut barang_pengadaan: BarangPengadaan,
    Valid(input): Valid<NewBarangPengadaan>,
) -> laravel::Result<Redirect> {
    let harga_max_pengadaan = hitung_harga_max(input.harga_kontrak);

    laravel::model::update!(barang_pengadaan {
        harga_max_pengadaan,
        ..input
    })
    .await?;

    inertia::flash("toast", "Barang pengadaan berhasil diperbarui.")?;

    Ok(redirect!(index))
}

pub async fn destroy(barang_pengadaan: BarangPengadaan) -> laravel::Result<Redirect> {
    barang_pengadaan.delete().await?;

    inertia::flash("toast", "Barang pengadaan berhasil dihapus.")?;

    Ok(redirect!(index))
}

pub async fn export() -> laravel::Result<Download> {
    let kategori: HashMap<u64, String> = Kategori::query()
        .get()
        .await?
        .into_iter()
        .map(|item| (item.id, item.nama_kategori))
        .collect();
    let spk: HashMap<u64, String> = Spk::query()
        .get()
        .await?
        .into_iter()
        .map(|item| (item.id, item.no_spk))
        .collect();

    let barang_pengadaan = BarangPengadaan::query().order_by("kode_barang").get().await?;

    let rows = barang_pengadaan
        .into_iter()
        .map(|item| {
            vec![
                item.kode_barang,
                kategori.get(&item.id_kategori).cloned().unwrap_or_default(),
                item.id_spk.and_then(|id| spk.get(&id).cloned()).unwrap_or_default(),
                item.jenis_barang,
                item.nama_barang,
                item.satuan,
                item.harga_kontrak.to_string(),
                item.harga_max_pengadaan.to_string(),
            ]
        })
        .collect::<Vec<_>>();

    let bytes = excel::export("Barang Pengadaan", &EXPORT_HEADERS, &rows)?;

    Ok(Download::new("data-barang-pengadaan.xlsx", bytes))
}

pub async fn template() -> laravel::Result<Download> {
    let bytes = excel::export("Template Barang Pengadaan", &TEMPLATE_HEADERS, &[])?;

    Ok(Download::new("template-import-barang-pengadaan.xlsx", bytes))
}

pub async fn import(Valid(form): Valid<excel::ImportExcel>) -> laravel::Result<Redirect> {
    let bytes = form.file.bytes().await?;

    match import_rows(&bytes).await {
        Ok(count) => {
            inertia::flash("toast", format!("{count} barang pengadaan berhasil diimpor."))?;
        }
        Err(message) => {
            inertia::flash("toast_error", format!("Import gagal: {message}"))?;
        }
    }

    Ok(redirect!(index))
}

async fn import_rows(bytes: &[u8]) -> Result<usize, String> {
    let sheet = excel::read(bytes).map_err(|error| error.to_string())?;

    let kode = sheet
        .column("Kode Barang")
        .ok_or("Kolom \"Kode Barang\" tidak ditemukan.")?;
    let kategori_column = sheet.column("Kategori").ok_or("Kolom \"Kategori\" tidak ditemukan.")?;
    let spk_column = sheet.column("Kode SPK");
    let jenis = sheet
        .column("Jenis Barang")
        .ok_or("Kolom \"Jenis Barang\" tidak ditemukan.")?;
    let nama = sheet
        .column("Nama Barang")
        .ok_or("Kolom \"Nama Barang\" tidak ditemukan.")?;
    let satuan = sheet.column("Satuan").ok_or("Kolom \"Satuan\" tidak ditemukan.")?;
    let harga_kontrak = sheet
        .column("Harga Kontrak")
        .ok_or("Kolom \"Harga Kontrak\" tidak ditemukan.")?;

    let mut kategori_by_key: HashMap<String, u64> = HashMap::new();
    for item in Kategori::query().get().await.map_err(|error| error.to_string())? {
        kategori_by_key.insert(normalize(&item.kode_kategori), item.id);
        kategori_by_key.insert(normalize(&item.nama_kategori), item.id);
    }

    let mut spk_by_key: HashMap<String, u64> = HashMap::new();
    for item in Spk::query().get().await.map_err(|error| error.to_string())? {
        spk_by_key.insert(normalize(&item.no_spk), item.id);
    }

    let mut imported = 0;

    for (index, row) in sheet.rows.iter().enumerate() {
        let row_number = index + 2;
        let kode_barang = sheet.value(row, Some(kode));
        let nama_barang = sheet.value(row, Some(nama));

        if kode_barang.is_empty() && nama_barang.is_empty() {
            continue;
        }

        if kode_barang.is_empty() || nama_barang.is_empty() {
            return Err(format!("Baris {row_number}: Kode Barang dan Nama Barang wajib diisi."));
        }

        let kategori_value = sheet.value(row, Some(kategori_column));
        let id_kategori = kategori_by_key
            .get(&normalize(&kategori_value))
            .copied()
            .ok_or_else(|| format!("Baris {row_number}: kategori \"{kategori_value}\" tidak ditemukan."))?;

        let spk_value = spk_column
            .map(|column| sheet.value(row, Some(column)))
            .unwrap_or_default();
        let id_spk = if spk_value.is_empty() {
            None
        } else {
            Some(
                spk_by_key
                    .get(&normalize(&spk_value))
                    .copied()
                    .ok_or_else(|| format!("Baris {row_number}: SPK \"{spk_value}\" tidak ditemukan."))?,
            )
        };

        let harga_kontrak = parse_money(&sheet.value(row, Some(harga_kontrak)), row_number, "Harga Kontrak")?;
        let harga_max_pengadaan = hitung_harga_max(harga_kontrak);

        create!(BarangPengadaan {
            kode_barang,
            id_kategori,
            id_spk,
            jenis_barang: sheet.value(row, Some(jenis)),
            nama_barang,
            satuan: sheet.value(row, Some(satuan)),
            harga_kontrak,
            harga_max_pengadaan,
        })
        .await
        .map_err(|error| format!("Baris {row_number}: {error}"))?;

        imported += 1;
    }

    Ok(imported)
}

fn parse_money(value: &str, row: usize, label: &str) -> Result<i64, String> {
    if value.trim().is_empty() {
        return Ok(0);
    }

    excel::parse_number(value).ok_or_else(|| format!("Baris {row}: {label} bukan angka yang valid (\"{value}\")."))
}

fn normalize(value: &str) -> String {
    value.trim().to_lowercase()
}
