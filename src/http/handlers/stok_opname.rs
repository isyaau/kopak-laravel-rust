use std::collections::{HashMap, HashSet};

use laravel::auth::Authenticated;
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::http::handlers::stok;
use crate::models::{BarangVendor, StokOpname, StokOpnameItem, User};

#[laravel::input]
pub struct OpnameItemInput {
    #[validate(required, exists(BarangVendor::id))]
    pub barang_id: u64,
    #[validate(required, min_value(0))]
    pub stok_fisik: i64,
    #[validate(max_length(500))]
    pub keterangan: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct SimpanOpname {
    #[validate(required, max_length(10))]
    pub tanggal: String,
    #[validate(max_length(500))]
    pub catatan: Option<String>,
    #[validate(required, max_items(5000))]
    pub items: Vec<OpnameItemInput>,
}

#[laravel::query]
pub struct OpnameFilters {
    pub q: Option<String>,
    pub per_page: Option<u64>,
}

#[derive(serde::Serialize)]
pub struct OpnameSummary {
    pub total_opname: usize,
    pub total_item: i64,
    pub total_selisih: i64,
}

struct PerubahanItem {
    kode_barang: String,
    nama_barang: String,
    satuan: String,
    stok_sistem: i64,
    stok_fisik: i64,
    selisih: i64,
    keterangan: Option<String>,
}

pub async fn index(Query(filters): Query<OpnameFilters>) -> laravel::Result<Page> {
    let mut query = StokOpname::query();

    if let Some(q) = filters.q.as_deref().map(str::trim).filter(|q| !q.is_empty()) {
        query = query.filter(
            laravel::db::col("petugas").contains(q)
                | laravel::db::col("tanggal").contains(q)
                | laravel::db::col("catatan").contains(q),
        );
    }

    let per_page = filters.per_page.unwrap_or(20).clamp(5, 100);
    let riwayat = query
        .order_by(laravel::db::col("id").desc())
        .paginate(per_page)
        .await?
        .with_query_string();

    let semua = StokOpname::query().get().await?;
    let ringkasan = OpnameSummary {
        total_opname: semua.len(),
        total_item: semua.iter().map(|row| row.jumlah_item).sum(),
        total_selisih: semua.iter().map(|row| row.total_selisih).sum(),
    };

    Ok(inertia::render(
        "StokOpname/Index",
        props! { riwayat => riwayat, ringkasan },
    ))
}

pub async fn create() -> laravel::Result<Page> {
    let barang = BarangVendor::query().order_by("kode_barang").get().await?;
    let tanggal = laravel::now().format("%Y-%m-%d").to_string();

    Ok(inertia::render("StokOpname/Create", props! { barang, tanggal }))
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<SimpanOpname>,
) -> laravel::Result<Redirect> {
    let vendors = BarangVendor::query().order_by("kode_barang").get().await?;
    let per_id: HashMap<u64, BarangVendor> = vendors.into_iter().map(|vendor| (vendor.id, vendor)).collect();

    let mut dilihat = HashSet::new();
    let mut perubahan = Vec::new();
    let mut total_selisih = 0i64;

    for item in input.items {
        if !dilihat.insert(item.barang_id) {
            continue;
        }

        let Some(vendor) = per_id.get(&item.barang_id) else {
            continue;
        };

        let selisih = item.stok_fisik - vendor.stok;
        if selisih == 0 {
            continue;
        }

        total_selisih += selisih.abs();
        perubahan.push(PerubahanItem {
            kode_barang: vendor.kode_barang.clone(),
            nama_barang: vendor.nama_barang.clone(),
            satuan: vendor.satuan.clone(),
            stok_sistem: vendor.stok,
            stok_fisik: item.stok_fisik,
            selisih,
            keterangan: item
                .keterangan
                .as_deref()
                .map(str::trim)
                .filter(|text| !text.is_empty())
                .map(ToOwned::to_owned),
        });
    }

    if perubahan.is_empty() {
        inertia::flash(
            "toast_error",
            "Tidak ada selisih stok. Isi stok fisik yang berbeda dari stok sistem terlebih dahulu.",
        )?;
        return Ok(redirect!(create));
    }

    let catatan = input
        .catatan
        .as_deref()
        .map(str::trim)
        .filter(|text| !text.is_empty())
        .map(ToOwned::to_owned);

    let opname = create!(StokOpname {
        tanggal: input.tanggal.trim().to_string(),
        petugas: user.name.clone(),
        catatan,
        jumlah_item: perubahan.len() as i64,
        total_selisih,
    })
    .await?;

    let mut changes = Vec::with_capacity(perubahan.len());

    for item in perubahan {
        let alasan = item
            .keterangan
            .clone()
            .or_else(|| opname.catatan.clone())
            .unwrap_or_else(|| "Penyesuaian hasil opname stok".to_string());
        let keterangan_mutasi = format!("Opname stok #{}: {}", opname.id, alasan);

        create!(StokOpnameItem {
            id_stok_opname: opname.id,
            kode_barang: item.kode_barang.clone(),
            nama_barang: item.nama_barang.clone(),
            satuan: item.satuan.clone(),
            stok_sistem: item.stok_sistem,
            stok_fisik: item.stok_fisik,
            selisih: item.selisih,
            keterangan: item.keterangan,
        })
        .await?;

        changes.push(stok::Change {
            kode_barang: item.kode_barang,
            masuk: item.selisih.max(0),
            keluar: (-item.selisih).max(0),
            keterangan: keterangan_mutasi,
        });
    }

    stok::apply(changes).await?;

    inertia::flash(
        "toast",
        format!(
            "Opname stok berhasil disimpan. {} item disesuaikan dengan total selisih {} unit.",
            opname.jumlah_item, opname.total_selisih
        ),
    )?;

    Ok(redirect!(show, opname.id))
}

pub async fn show(stok_opname: StokOpname) -> laravel::Result<Page> {
    let items = StokOpnameItem::query()
        .filter(laravel::db::col("id_stok_opname").eq(stok_opname.id))
        .order_by("id")
        .get()
        .await?;

    let opname = stok_opname;

    Ok(inertia::render("StokOpname/Show", props! { opname, items }))
}
