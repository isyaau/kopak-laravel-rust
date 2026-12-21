use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;
use serde::Serialize;

use crate::http::handlers::nomor;
use crate::models::{BarangPengadaan, BarangPermintaan, DetailBarangPermintaan, Divisi};

#[laravel::input]
#[validate(authenticated)]
pub struct NewBarangPermintaan {
    #[serde(default)]
    pub no_memo_sequence: Option<String>,
    #[validate(required)]
    pub tanggal: String,
    #[validate(max_length(50))]
    pub tanggal_penyelesaian: Option<String>,
    #[validate(required)]
    pub id_divisi: u64,
}

#[laravel::input]
#[derive(Clone)]
pub struct NewDetailPermintaan {
    #[validate(required, max_length(50), exists(BarangPengadaan::kode_barang))]
    pub kode_barang: String,
    #[validate(required, max_length(255))]
    pub nama_barang: String,
    #[validate(required, max_length(50))]
    pub satuan: String,
    #[validate(required)]
    pub qty: i64,
    #[validate(max_length(500))]
    pub keterangan: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct CreatePermintaanWithItems {
    pub permintaan: NewBarangPermintaan,
    #[validate(max_items(100))]
    pub items: Vec<NewDetailPermintaan>,
}

#[laravel::query]
pub struct IndexQuery {
    pub q: Option<String>,
    pub per_page: Option<u64>,
}

const MEMO_PREFIXES: [&str; 2] = ["MEMO", "NEMO"];

fn memo_sequence_of(value: &str) -> Option<u32> {
    nomor::sequence_of_any(value, &MEMO_PREFIXES)
}

fn next_memo_sequence(existing: &[String]) -> u32 {
    existing
        .iter()
        .filter_map(|value| memo_sequence_of(value))
        .max()
        .unwrap_or(0)
        + 1
}

fn memo_sequence_taken(existing: &[String], sequence: u32) -> bool {
    existing.iter().any(|value| memo_sequence_of(value) == Some(sequence))
}

async fn existing_memo_numbers() -> laravel::Result<Vec<String>> {
    Ok(BarangPermintaan::query()
        .get()
        .await?
        .into_iter()
        .map(|permintaan| permintaan.nomor_nemo)
        .collect())
}

#[derive(Serialize)]
struct PermintaanRow {
    id: u64,
    nomor_nemo: String,
    tanggal: String,
    tanggal_penyelesaian: Option<String>,
    divisi: String,
    jumlah_item: i64,
    total_qty: i64,
}

pub async fn index(Query(query): Query<IndexQuery>) -> laravel::Result<Page> {
    let per_page = query.per_page.unwrap_or(20).clamp(5, 100);

    let mut permintaan = BarangPermintaan::query();

    if let Some(q) = query.q.as_deref().map(str::trim).filter(|q| !q.is_empty()) {
        let divisi_ids: Vec<u64> = Divisi::query()
            .filter(laravel::db::col("nama_divisi").contains(q))
            .get()
            .await?
            .into_iter()
            .map(|divisi| divisi.id)
            .collect();

        let mut condition = laravel::db::col("nomor_nemo").contains(q);

        if !divisi_ids.is_empty() {
            condition |= laravel::db::col("id_divisi").is_in(&divisi_ids);
        }

        permintaan = permintaan.filter(condition);
    }

    let permintaan = permintaan
        .order_by("tanggal")
        .paginate(per_page)
        .await?
        .with_query_string();

    let ids: Vec<u64> = permintaan.items().iter().map(|item| item.id).collect();
    let mut stats: HashMap<u64, (i64, i64)> = HashMap::new();

    if !ids.is_empty() {
        let details = DetailBarangPermintaan::query()
            .filter(laravel::db::col("id_permintaan").is_in(&ids))
            .get()
            .await?;

        for detail in details {
            let entry = stats.entry(detail.id_permintaan).or_insert((0, 0));
            entry.0 += 1;
            entry.1 += detail.qty;
        }
    }

    let divisi: HashMap<u64, String> = Divisi::query()
        .get()
        .await?
        .into_iter()
        .map(|item| (item.id, item.nama_divisi))
        .collect();

    let permintaan = permintaan.map(|item| {
        let (jumlah_item, total_qty) = stats.get(&item.id).copied().unwrap_or((0, 0));

        PermintaanRow {
            id: item.id,
            nomor_nemo: item.nomor_nemo,
            tanggal: item.tanggal,
            tanggal_penyelesaian: item.tanggal_penyelesaian,
            divisi: divisi.get(&item.id_divisi).cloned().unwrap_or_else(|| "-".into()),
            jumlah_item,
            total_qty,
        }
    });

    Ok(inertia::render("Permintaan/Index", props! { permintaan }))
}

pub async fn show(permintaan: BarangPermintaan) -> laravel::Result<Page> {
    let detail = DetailBarangPermintaan::query()
        .filter(laravel::db::col("id_permintaan").eq(permintaan.id))
        .get()
        .await?;
    let divisi = Divisi::query().get().await?;

    Ok(inertia::render(
        "Permintaan/Show",
        props! { permintaan, detail, divisi },
    ))
}

pub async fn create() -> laravel::Result<Page> {
    let divisi = crate::models::Divisi::query().get().await?;
    let barang_pengadaan = BarangPengadaan::query().order_by("nama_barang").get().await?;
    let next_no_memo_sequence = next_memo_sequence(&existing_memo_numbers().await?);

    let permintaan = serde_json::json!({
        "nomor_nemo": "",
        "tanggal": laravel::now().format("%Y-%m-%d").to_string(),
        "tanggal_penyelesaian": "",
        "id_divisi": 0
    });

    Ok(inertia::render(
        "Permintaan/Form",
        props! { permintaan, divisi, barang_pengadaan, next_no_memo_sequence },
    ))
}

pub async fn store(Valid(input): Valid<CreatePermintaanWithItems>) -> laravel::Result<Redirect> {
    let existing = existing_memo_numbers().await?;
    let suffix = nomor::memo_suffix(&input.permintaan.tanggal);
    let requested = input
        .permintaan
        .no_memo_sequence
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty());
    let nomor_nemo = match requested {
        Some(raw) => {
            let Some(sequence) = nomor::parse_sequence(raw) else {
                invalid!("permintaan.no_memo_sequence" => "Nomor urut memo harus berupa angka lebih dari 0.");
            };

            if memo_sequence_taken(&existing, sequence) {
                invalid!(
                    "permintaan.no_memo_sequence" =>
                        format!("Nomor urut memo {sequence} sudah digunakan. Pilih nomor lain.")
                );
            }

            nomor::format_number("MEMO", sequence, &suffix)
        }
        None => nomor::format_number("MEMO", next_memo_sequence(&existing), &suffix),
    };

    let permintaan = create!(BarangPermintaan {
        nomor_nemo,
        tanggal: input.permintaan.tanggal.clone(),
        tanggal_penyelesaian: input.permintaan.tanggal_penyelesaian.clone(),
        id_divisi: input.permintaan.id_divisi,
    })
    .await?;

    let barang_pengadaan: HashMap<String, BarangPengadaan> = BarangPengadaan::query()
        .get()
        .await?
        .into_iter()
        .map(|barang| (barang.kode_barang.clone(), barang))
        .collect();

    for item in input.items {
        let Some(pengadaan) = barang_pengadaan.get(&item.kode_barang) else {
            invalid!("items.kode_barang" => "Barang pengadaan tidak ditemukan.");
        };

        create!(DetailBarangPermintaan {
            id_permintaan: permintaan.id,
            kode_barang: pengadaan.kode_barang.clone(),
            nama_barang: pengadaan.nama_barang.clone(),
            satuan: pengadaan.satuan.clone(),
            qty: item.qty,
            keterangan: item.keterangan,
        })
        .await?;
    }

    inertia::flash("toast", "Permintaan berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn edit(permintaan: BarangPermintaan) -> laravel::Result<Page> {
    let divisi = crate::models::Divisi::query().get().await?;
    let barang_pengadaan = BarangPengadaan::query().order_by("nama_barang").get().await?;
    let next_no_memo_sequence = next_memo_sequence(&existing_memo_numbers().await?);
    let detail = DetailBarangPermintaan::query()
        .filter(laravel::db::col("id_permintaan").eq(permintaan.id))
        .get()
        .await?;

    Ok(inertia::render(
        "Permintaan/Form",
        props! { permintaan, divisi, barang_pengadaan, detail, next_no_memo_sequence },
    ))
}

pub async fn update(
    mut permintaan: BarangPermintaan,
    Valid(input): Valid<CreatePermintaanWithItems>,
) -> laravel::Result<Redirect> {
    let existing: Vec<String> = existing_memo_numbers()
        .await?
        .into_iter()
        .filter(|nomor| nomor != &permintaan.nomor_nemo)
        .collect();
    let suffix = nomor::memo_suffix(&input.permintaan.tanggal);
    let requested = input
        .permintaan
        .no_memo_sequence
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty());
    let nomor_nemo = match requested {
        Some(raw) => {
            let Some(sequence) = nomor::parse_sequence(raw) else {
                invalid!("permintaan.no_memo_sequence" => "Nomor urut memo harus berupa angka lebih dari 0.");
            };

            if memo_sequence_taken(&existing, sequence) {
                invalid!(
                    "permintaan.no_memo_sequence" =>
                        format!("Nomor urut memo {sequence} sudah digunakan. Pilih nomor lain.")
                );
            }

            nomor::format_number("MEMO", sequence, &suffix)
        }
        None if permintaan.nomor_nemo.starts_with("MEMO-") && permintaan.nomor_nemo.ends_with(&suffix) => {
            permintaan.nomor_nemo.clone()
        }
        None => nomor::format_number("MEMO", next_memo_sequence(&existing), &suffix),
    };

    laravel::model::update!(permintaan {
        nomor_nemo,
        tanggal: input.permintaan.tanggal,
        tanggal_penyelesaian: input.permintaan.tanggal_penyelesaian,
        id_divisi: input.permintaan.id_divisi,
    })
    .await?;

    DetailBarangPermintaan::query()
        .filter(laravel::db::col("id_permintaan").eq(permintaan.id))
        .delete()
        .await?;

    let barang_pengadaan: HashMap<String, BarangPengadaan> = BarangPengadaan::query()
        .get()
        .await?
        .into_iter()
        .map(|barang| (barang.kode_barang.clone(), barang))
        .collect();

    for item in input.items {
        let Some(pengadaan) = barang_pengadaan.get(&item.kode_barang) else {
            invalid!("items.kode_barang" => "Barang pengadaan tidak ditemukan.");
        };

        create!(DetailBarangPermintaan {
            id_permintaan: permintaan.id,
            kode_barang: pengadaan.kode_barang.clone(),
            nama_barang: pengadaan.nama_barang.clone(),
            satuan: pengadaan.satuan.clone(),
            qty: item.qty,
            keterangan: item.keterangan,
        })
        .await?;
    }

    inertia::flash("toast", "Permintaan berhasil diperbarui.")?;

    Ok(redirect!(index))
}

pub async fn destroy(permintaan: BarangPermintaan) -> laravel::Result<Redirect> {
    DetailBarangPermintaan::query()
        .filter(laravel::db::col("id_permintaan").eq(permintaan.id))
        .delete()
        .await?;

    permintaan.delete().await?;

    inertia::flash("toast", "Permintaan berhasil dihapus.")?;

    Ok(redirect!(index))
}
