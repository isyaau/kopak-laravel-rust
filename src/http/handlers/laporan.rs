use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::{
    BarangPengadaan, BarangPermintaan, DetailBarangPermintaan, DetailPembelian, DetailPengiriman, Divisi, Kategori,
    Pembelian, PengirimanBarang, SupplierPengadaan,
};

#[derive(serde::Serialize)]
pub struct RekapHargaRow {
    pub kode_barang: String,
    pub nama_barang: String,
    pub kategori: String,
    pub id_kategori: u64,
    pub supplier: String,
    pub id_supplier: u64,
    pub harga_terakhir: i64,
    pub tanggal_terakhir: String,
    pub no_po_terakhir: String,
    pub harga_max: i64,
    pub harga_min: i64,
    pub harga_rata: i64,
    pub jumlah_po: i64,
    pub harga_kontrak: i64,
    pub selisih: i64,
}

#[laravel::query]
pub struct RekapHargaQuery {
    pub q: Option<String>,
    pub kategori: Option<u64>,
    pub supplier: Option<u64>,
}

#[derive(Default)]
struct RekapAgg {
    kode_barang: String,
    nama_barang: String,
    id_supplier: u64,
    harga_min: i64,
    harga_max: i64,
    sum: i64,
    count: i64,
    latest_key: (String, u64),
    latest_tanggal: String,
    latest_no_po: String,
    latest_harga: i64,
    jumlah_po: i64,
}

#[laravel::query]
pub struct BandingkanHargaQuery {
    pub q: Option<String>,
}

#[derive(serde::Serialize)]
pub struct RekapPermintaanRow {
    pub id: u64,
    pub nomor_nemo: String,
    pub tanggal: String,
    pub divisi: String,
    pub qty_permintaan: i64,
    pub sudah_dikirim: i64,
    pub sisa: i64,
    pub pemenuhan: f64,
    pub sjn: Vec<String>,
}

#[laravel::query]
pub struct RekapPermintaanQuery {
    pub q: Option<String>,
    pub bulan: Option<u32>,
    pub tahun: Option<u32>,
    pub periode: Option<u32>,
}

pub async fn rekap_harga(Query(query): Query<RekapHargaQuery>) -> laravel::Result<Page> {
    let mut rows = aggregate_harga().await?;

    if let Some(q) = query
        .q
        .as_deref()
        .map(|value| value.trim().to_lowercase())
        .filter(|value| !value.is_empty())
    {
        rows.retain(|row| {
            let haystack = format!(
                "{} {} {} {}",
                row.kode_barang, row.nama_barang, row.kategori, row.supplier
            )
            .to_lowercase();

            haystack.contains(&q)
        });
    }

    if let Some(kategori_id) = query.kategori {
        rows.retain(|row| row.id_kategori == kategori_id);
    }

    if let Some(supplier_id) = query.supplier {
        rows.retain(|row| row.id_supplier == supplier_id);
    }

    rows.sort_by(|a, b| a.nama_barang.cmp(&b.nama_barang));

    let kategori = Kategori::query().order_by("nama_kategori").get().await?;
    let supplier = SupplierPengadaan::query().order_by("nama_supplier").get().await?;

    Ok(inertia::render(
        "Laporan/RekapHarga",
        props! { rows, kategori, supplier },
    ))
}

pub async fn bandingkan_harga(Query(query): Query<BandingkanHargaQuery>) -> laravel::Result<Page> {
    let mut rows = aggregate_harga().await?;

    if let Some(q) = query
        .q
        .as_deref()
        .map(|value| value.trim().to_lowercase())
        .filter(|value| !value.is_empty())
    {
        rows.retain(|row| {
            let haystack = format!("{} {}", row.kode_barang, row.nama_barang).to_lowercase();

            haystack.contains(&q)
        });
    }

    rows.sort_by(|a, b| a.nama_barang.cmp(&b.nama_barang));

    Ok(inertia::render("Laporan/BandingkanHarga", props! { rows }))
}

async fn aggregate_harga() -> laravel::Result<Vec<RekapHargaRow>> {
    let detail = DetailPembelian::query().order_by("id").get().await?;
    let pembelian = Pembelian::query().get().await?;
    let supplier = SupplierPengadaan::query().order_by("nama_supplier").get().await?;
    let barang_pengadaan = BarangPengadaan::query().get().await?;
    let kategori = Kategori::query().order_by("nama_kategori").get().await?;

    let pembelian_map: HashMap<u64, (String, String)> = pembelian
        .into_iter()
        .map(|item| (item.id, (item.no_po, item.tanggal_po)))
        .collect();
    let supplier_names: HashMap<u64, String> = supplier
        .iter()
        .map(|item| (item.id, item.nama_supplier.clone()))
        .collect();
    let kategori_names: HashMap<u64, String> = kategori
        .iter()
        .map(|item| (item.id, item.nama_kategori.clone()))
        .collect();
    let kontrak: HashMap<String, (u64, i64, String)> = barang_pengadaan
        .into_iter()
        .map(|item| {
            (
                item.kode_barang,
                (item.id_kategori, item.harga_kontrak, item.nama_barang),
            )
        })
        .collect();

    let mut grouped: HashMap<(String, u64), RekapAgg> = HashMap::new();

    for item in detail {
        let key = (item.id_barang_kontrak.clone(), item.id_supplier);
        let entry = grouped.entry(key).or_insert_with(|| RekapAgg {
            kode_barang: item.id_barang_kontrak.clone(),
            nama_barang: item.nama_barang.clone(),
            id_supplier: item.id_supplier,
            harga_min: item.harga_vendor,
            harga_max: item.harga_vendor,
            ..RekapAgg::default()
        });

        entry.jumlah_po += 1;
        entry.count += 1;
        entry.sum += item.harga_vendor;
        entry.harga_min = entry.harga_min.min(item.harga_vendor);
        entry.harga_max = entry.harga_max.max(item.harga_vendor);

        if let Some((no_po, tanggal)) = pembelian_map.get(&item.id_pembelian) {
            let order = (tanggal.clone(), item.id_pembelian);

            if order >= entry.latest_key {
                entry.latest_key = order;
                entry.latest_tanggal = tanggal.clone();
                entry.latest_no_po = no_po.clone();
                entry.latest_harga = item.harga_vendor;
            }
        }
    }

    let rows: Vec<RekapHargaRow> = grouped
        .into_values()
        .map(|agg| {
            let (id_kategori, harga_kontrak, nama_kontrak) =
                kontrak.get(&agg.kode_barang).cloned().unwrap_or((0, 0, String::new()));

            RekapHargaRow {
                kode_barang: agg.kode_barang,
                nama_barang: if nama_kontrak.is_empty() {
                    agg.nama_barang
                } else {
                    nama_kontrak
                },
                kategori: kategori_names
                    .get(&id_kategori)
                    .cloned()
                    .unwrap_or_else(|| "-".to_string()),
                id_kategori,
                supplier: supplier_names
                    .get(&agg.id_supplier)
                    .cloned()
                    .unwrap_or_else(|| "-".to_string()),
                id_supplier: agg.id_supplier,
                harga_terakhir: agg.latest_harga,
                tanggal_terakhir: agg.latest_tanggal,
                no_po_terakhir: agg.latest_no_po,
                harga_max: agg.harga_max,
                harga_min: agg.harga_min,
                harga_rata: if agg.count > 0 { agg.sum / agg.count } else { 0 },
                jumlah_po: agg.jumlah_po,
                harga_kontrak,
                selisih: agg.latest_harga - harga_kontrak,
            }
        })
        .collect();

    Ok(rows)
}

pub async fn rekap_permintaan(Query(query): Query<RekapPermintaanQuery>) -> laravel::Result<Page> {
    let permintaan = BarangPermintaan::query().order_by("tanggal").get().await?;
    let detail = DetailBarangPermintaan::query().order_by("id").get().await?;
    let divisi = Divisi::query().order_by("nama_divisi").get().await?;
    let pengiriman = PengirimanBarang::query().get().await?;
    let detail_pengiriman = DetailPengiriman::query().get().await?;

    let divisi_names: HashMap<u64, String> = divisi.into_iter().map(|item| (item.id, item.nama_divisi)).collect();

    let mut items_per_permintaan: HashMap<u64, i64> = HashMap::new();
    for item in detail {
        *items_per_permintaan.entry(item.id_permintaan).or_default() += item.qty;
    }

    let mut kirim_per_pengiriman: HashMap<u64, i64> = HashMap::new();
    for item in detail_pengiriman {
        *kirim_per_pengiriman.entry(item.id_pengiriman).or_default() += item.qty_kirim;
    }

    let mut pengiriman_per_memo: HashMap<String, (Vec<String>, i64)> = HashMap::new();
    for item in pengiriman {
        let entry = pengiriman_per_memo
            .entry(item.no_permintaan)
            .or_insert_with(|| (Vec::new(), 0));
        entry.0.push(item.no_sjn);
        entry.1 += kirim_per_pengiriman.get(&item.id).copied().unwrap_or(0);
    }

    let mut rows: Vec<RekapPermintaanRow> = permintaan
        .into_iter()
        .map(|item| {
            let qty_permintaan = items_per_permintaan.get(&item.id).copied().unwrap_or(0);
            let (sjn, sudah_dikirim) = pengiriman_per_memo
                .get(&item.nomor_nemo)
                .cloned()
                .unwrap_or_else(|| (Vec::new(), 0));
            let sisa = (qty_permintaan - sudah_dikirim).max(0);
            let pemenuhan = if qty_permintaan > 0 {
                ((sudah_dikirim as f64 / qty_permintaan as f64) * 100.0).clamp(0.0, 100.0)
            } else {
                0.0
            };

            RekapPermintaanRow {
                id: item.id,
                nomor_nemo: item.nomor_nemo,
                tanggal: item.tanggal,
                divisi: divisi_names
                    .get(&item.id_divisi)
                    .cloned()
                    .unwrap_or_else(|| "-".to_string()),
                qty_permintaan,
                sudah_dikirim,
                sisa,
                pemenuhan,
                sjn,
            }
        })
        .collect();

    if let Some(q) = query
        .q
        .as_deref()
        .map(|value| value.trim().to_lowercase())
        .filter(|value| !value.is_empty())
    {
        rows.retain(|row| {
            let haystack = format!("{} {}", row.nomor_nemo, row.divisi).to_lowercase();

            haystack.contains(&q)
        });
    }

    if let Some(tahun) = query.tahun {
        let tahun = tahun.to_string();
        rows.retain(|row| row.tanggal.starts_with(&tahun));
    }

    if let Some(bulan) = query.bulan {
        let bulan = format!("{bulan:02}");
        rows.retain(|row| row.tanggal.get(5..7) == Some(bulan.as_str()));
    }

    if let Some(periode) = query.periode {
        rows.retain(|row| {
            let day = row
                .tanggal
                .get(8..10)
                .and_then(|value| value.parse::<u32>().ok())
                .unwrap_or(0);

            match periode {
                1 => (1..=15).contains(&day),
                2 => day >= 16,
                _ => true,
            }
        });
    }

    // Yang belum terkirim penuh tampil di depan (sisa terbesar lebih dulu),
    // permintaan yang sudah 100% ditempatkan di bagian belakang.
    rows.sort_by(|a, b| {
        let a_lunas = a.sisa <= 0;
        let b_lunas = b.sisa <= 0;

        a_lunas
            .cmp(&b_lunas)
            .then_with(|| b.sisa.cmp(&a.sisa))
            .then_with(|| b.tanggal.cmp(&a.tanggal))
            .then_with(|| a.nomor_nemo.cmp(&b.nomor_nemo))
    });

    Ok(inertia::render("Laporan/RekapPermintaan", props! { rows }))
}
