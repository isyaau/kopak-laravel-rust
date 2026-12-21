use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;
use serde::Serialize;

use crate::http::handlers::{nomor, stok};
use crate::models::{
    BarangPengadaan, BarangPermintaan, BarangVendor, DetailBarangPermintaan, DetailPembelian, Kategori, Pembelian, Spk,
    SupplierPengadaan,
};

#[laravel::input]
#[validate(authenticated)]
pub struct NewPembelian {
    #[serde(default)]
    pub no_po_sequence: Option<String>,
    #[validate(required)]
    pub tanggal_po: String,
    #[validate(required)]
    pub id_permintaan: u64,
    pub id_supplier: u64,
    #[validate(max_length(50))]
    pub tanggal_kirim: Option<String>,
    #[validate(required, max_length(100))]
    pub skema_pembayaran: String,
    #[validate(required)]
    pub ppn: i64,
    #[validate(required)]
    pub pakai_ppn: bool,
    #[validate(max_length(50))]
    pub syarat_po: Option<u64>,
    #[serde(default)]
    pub syarat_ketentuan: Vec<String>,
}

#[laravel::input]
#[derive(Clone)]
pub struct NewDetailPembelian {
    #[validate(required, max_length(50))]
    pub id_barang_kontrak: String,
    #[validate(required)]
    pub id_barang: u64,
    #[validate(required, max_length(255))]
    pub nama_barang: String,
    #[validate(required)]
    pub id_supplier: u64,
    #[validate(required)]
    pub harga_kontrak: i64,
    #[validate(required)]
    pub harga_vendor: i64,
    #[validate(required)]
    pub qty_po: i64,
    #[validate(max_length(500))]
    pub keterangan: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct CreatePembelianWithItems {
    pub pembelian: NewPembelian,
    #[validate(max_items(100))]
    pub items: Vec<NewDetailPembelian>,
}

#[laravel::query]
pub struct IndexQuery {
    pub q: Option<String>,
    pub per_page: Option<u64>,
}

#[laravel::query]
pub struct PrintQuery {
    pub ids: Option<String>,
}

#[laravel::query]
pub struct KasbonQuery {
    pub ids: Option<String>,
    pub bulan: Option<u32>,
    pub periode: Option<u32>,
    pub tahun: Option<i32>,
}

#[derive(Serialize)]
struct KasbonPembelian {
    id: u64,
    no_po: String,
    tanggal_po: String,
    nama_supplier: String,
}

#[derive(Serialize)]
struct KasbonItem {
    id: u64,
    id_barang_kontrak: String,
    nama_barang: String,
    satuan: String,
    harga_vendor: i64,
    qty_po: i64,
    keterangan: Option<String>,
}

#[derive(Serialize)]
struct KasbonMeta {
    mode: String,
    jumlah_po: usize,
    no_po: Option<String>,
    tanggal_awal: Option<String>,
    tanggal_akhir: Option<String>,
    bulan: Option<u32>,
    periode: Option<u32>,
    tahun: Option<i32>,
}

#[derive(Serialize)]
struct PembelianRow {
    id: u64,
    no_po: String,
    tanggal_po: String,
    nama_supplier: String,
    jumlah_item: i64,
    total_qty_po: i64,
}

pub async fn index(Query(query): Query<IndexQuery>) -> laravel::Result<Page> {
    let per_page = query.per_page.unwrap_or(20).clamp(5, 100);

    let mut pembelian = Pembelian::query();

    if let Some(q) = query.q.as_deref().map(str::trim).filter(|q| !q.is_empty()) {
        let supplier_ids: Vec<u64> = SupplierPengadaan::query()
            .filter(laravel::db::col("nama_supplier").contains(q) | laravel::db::col("nama_perusahaan").contains(q))
            .get()
            .await?
            .into_iter()
            .map(|supplier| supplier.id)
            .collect();

        let mut condition = laravel::db::col("no_po").contains(q);

        if !supplier_ids.is_empty() {
            condition |= laravel::db::col("id_supplier").is_in(&supplier_ids);
        }

        pembelian = pembelian.filter(condition);
    }

    let pembelian = pembelian
        .order_by("tanggal_po")
        .paginate(per_page)
        .await?
        .with_query_string();

    let ids: Vec<u64> = pembelian.items().iter().map(|item| item.id).collect();
    let mut stats: HashMap<u64, (i64, i64)> = HashMap::new();

    if !ids.is_empty() {
        let details = DetailPembelian::query()
            .filter(laravel::db::col("id_pembelian").is_in(&ids))
            .get()
            .await?;

        for detail in details {
            let entry = stats.entry(detail.id_pembelian).or_insert((0, 0));
            entry.0 += 1;
            entry.1 += detail.qty_po;
        }
    }

    let supplier: HashMap<u64, String> = SupplierPengadaan::query()
        .get()
        .await?
        .into_iter()
        .map(|item| (item.id, item.nama_supplier))
        .collect();

    let pembelian = pembelian.map(|item| {
        let (jumlah_item, total_qty_po) = stats.get(&item.id).copied().unwrap_or((0, 0));

        PembelianRow {
            id: item.id,
            no_po: item.no_po,
            tanggal_po: item.tanggal_po,
            nama_supplier: supplier.get(&item.id_supplier).cloned().unwrap_or_else(|| "-".into()),
            jumlah_item,
            total_qty_po,
        }
    });

    Ok(inertia::render("Pembelian/Index", props! { pembelian }))
}

pub async fn show(pembelian: Pembelian) -> laravel::Result<Page> {
    let detail = DetailPembelian::query()
        .filter(laravel::db::col("id_pembelian").eq(pembelian.id))
        .get()
        .await?;
    let supplier = SupplierPengadaan::query().get().await?;
    let barang_pengadaan = BarangPengadaan::query().get().await?;
    let permintaan = BarangPermintaan::query().find(&pembelian.id_permintaan).await?;

    // Nama pekerjaan diambil dari SPK barang kontrak yang dipesan.
    let spk = Spk::query().get().await?;
    let pekerjaan = detail
        .iter()
        .find_map(|item| {
            barang_pengadaan
                .iter()
                .find(|barang| barang.kode_barang == item.id_barang_kontrak)
                .and_then(|barang| barang.id_spk)
        })
        .and_then(|id_spk| spk.iter().find(|spk| spk.id == id_spk))
        .map(|spk| spk.nama.clone())
        .unwrap_or_else(|| "-".to_string());

    Ok(inertia::render(
        "Pembelian/Show",
        props! { pembelian, detail, supplier, barang_pengadaan, permintaan, pekerjaan },
    ))
}

/// Cetak massal: beberapa Purchase Order sekaligus, satu surat per halaman.
pub async fn print_bulk(Query(query): Query<PrintQuery>) -> laravel::Result<Page> {
    let ids = parse_print_ids(query.ids.as_deref());
    let pembelian = if ids.is_empty() {
        Vec::new()
    } else {
        Pembelian::query()
            .filter(laravel::db::col("id").is_in(&ids))
            .order_by("tanggal_po")
            .get()
            .await?
    };
    let detail = if ids.is_empty() {
        Vec::new()
    } else {
        DetailPembelian::query()
            .filter(laravel::db::col("id_pembelian").is_in(&ids))
            .get()
            .await?
    };
    let supplier = SupplierPengadaan::query().get().await?;
    let barang_pengadaan = BarangPengadaan::query().get().await?;
    let spk = Spk::query().get().await?;

    let mut details: HashMap<u64, Vec<DetailPembelian>> = HashMap::new();
    for item in detail {
        details.entry(item.id_pembelian).or_default().push(item);
    }

    Ok(inertia::render(
        "Pembelian/Print",
        props! { pembelian, details, supplier, barang_pengadaan, spk },
    ))
}

fn parse_print_ids(raw: Option<&str>) -> Vec<u64> {
    raw.unwrap_or_default()
        .split(',')
        .filter_map(|id| id.trim().parse::<u64>().ok())
        .take(200)
        .collect()
}

/// Halaman pemilih cetak kasbon: pilih beberapa PO atau filter periode.
pub async fn kasbon_create() -> laravel::Result<Page> {
    let supplier: HashMap<u64, String> = SupplierPengadaan::query()
        .get()
        .await?
        .into_iter()
        .map(|item| (item.id, item.nama_supplier))
        .collect();

    let pembelian = Pembelian::query()
        .order_by("tanggal_po")
        .get()
        .await?
        .into_iter()
        .map(|item| KasbonPembelian {
            id: item.id,
            no_po: item.no_po,
            tanggal_po: item.tanggal_po,
            nama_supplier: supplier.get(&item.id_supplier).cloned().unwrap_or_else(|| "-".into()),
        })
        .collect::<Vec<_>>();

    Ok(inertia::render("Pembelian/Kasbon", props! { pembelian }))
}

/// Rekap kasbon: gabungan item dari PO terpilih atau PO dalam satu periode.
pub async fn kasbon_print(Query(query): Query<KasbonQuery>) -> laravel::Result<Page> {
    let ids = parse_print_ids(query.ids.as_deref());

    let (pembelian, mode, periode) = if !ids.is_empty() {
        let list = Pembelian::query()
            .filter(laravel::db::col("id").is_in(&ids))
            .order_by("tanggal_po")
            .get()
            .await?;
        (list, "po", None)
    } else if let (Some(bulan), Some(tahun)) = (query.bulan, query.tahun) {
        let periode = query.periode.unwrap_or(1).clamp(1, 2);
        let (start_day, end_day) = if periode == 1 { ("01", "15") } else { ("16", "31") };
        let start = format!("{tahun:04}-{bulan:02}-{start_day}");
        let end = format!("{tahun:04}-{bulan:02}-{end_day}");
        let list = Pembelian::query()
            .filter(laravel::db::col("tanggal_po").between(&start, &end))
            .order_by("tanggal_po")
            .get()
            .await?;
        (list, "periode", Some(periode))
    } else {
        (Vec::new(), "periode", None)
    };

    let po_ids: Vec<u64> = pembelian.iter().map(|item| item.id).collect();
    let detail = if po_ids.is_empty() {
        Vec::new()
    } else {
        DetailPembelian::query()
            .filter(laravel::db::col("id_pembelian").is_in(&po_ids))
            .get()
            .await?
    };
    let barang_pengadaan = BarangPengadaan::query().get().await?;
    let satuan: HashMap<&str, &str> = barang_pengadaan
        .iter()
        .map(|barang| (barang.kode_barang.as_str(), barang.satuan.as_str()))
        .collect();

    let mut details_by_po: HashMap<u64, Vec<DetailPembelian>> = HashMap::new();
    for item in detail {
        details_by_po.entry(item.id_pembelian).or_default().push(item);
    }

    let mut items = Vec::new();
    for pembelian in &pembelian {
        for item in details_by_po.remove(&pembelian.id).unwrap_or_default() {
            items.push(KasbonItem {
                satuan: satuan
                    .get(item.id_barang_kontrak.as_str())
                    .copied()
                    .unwrap_or("-")
                    .to_string(),
                id: item.id,
                id_barang_kontrak: item.id_barang_kontrak,
                nama_barang: item.nama_barang,
                harga_vendor: item.harga_vendor,
                qty_po: item.qty_po,
                keterangan: item.keterangan,
            });
        }
    }

    let meta = KasbonMeta {
        mode: mode.to_string(),
        jumlah_po: pembelian.len(),
        no_po: (mode == "po").then(|| {
            pembelian
                .iter()
                .map(|item| item.no_po.clone())
                .collect::<Vec<_>>()
                .join(", ")
        }),
        tanggal_awal: pembelian.first().map(|item| item.tanggal_po.clone()),
        tanggal_akhir: pembelian.last().map(|item| item.tanggal_po.clone()),
        bulan: (mode == "periode").then_some(query.bulan).flatten(),
        periode: (mode == "periode").then_some(periode).flatten(),
        tahun: (mode == "periode").then_some(query.tahun).flatten(),
    };

    Ok(inertia::render("Pembelian/KasbonPrint", props! { items, meta }))
}

/// Pastikan setiap item memakai barang vendor Utama yang terhubung ke barang pengadaan.
async fn normalize_items(items: &mut [NewDetailPembelian]) -> laravel::Result<()> {
    let pengadaan: HashMap<String, BarangPengadaan> = BarangPengadaan::query()
        .get()
        .await?
        .into_iter()
        .map(|item| (item.kode_barang.clone(), item))
        .collect();
    let vendor: HashMap<u64, BarangVendor> = BarangVendor::query()
        .get()
        .await?
        .into_iter()
        .map(|item| (item.id, item))
        .collect();

    for item in items.iter_mut() {
        let Some(kontrak) = pengadaan.get(&item.id_barang_kontrak) else {
            invalid!(
                "items.id_barang_kontrak" =>
                    format!("Barang pengadaan {} tidak ditemukan.", item.id_barang_kontrak)
            );
        };

        let Some(barang) = vendor.get(&item.id_barang) else {
            invalid!(
                "items.id_barang" =>
                    format!(
                        "Barang vendor Utama untuk barang pengadaan {} belum ada. Tambahkan terlebih dahulu.",
                        kontrak.kode_barang
                    )
            );
        };

        if barang.kode_barang_kontrak.as_deref() != Some(kontrak.kode_barang.as_str())
            || barang.status_barang != "Utama"
        {
            invalid!(
                "items.id_barang" =>
                    format!(
                        "Barang vendor {} bukan barang vendor Utama untuk barang pengadaan {}.",
                        barang.kode_barang, kontrak.kode_barang
                    )
            );
        }

        item.nama_barang = barang.nama_barang.clone();
        item.harga_kontrak = kontrak.harga_kontrak;
    }

    Ok(())
}

async fn permintaan_items() -> laravel::Result<HashMap<u64, Vec<DetailBarangPermintaan>>> {
    Ok(DetailBarangPermintaan::query()
        .get()
        .await?
        .into_iter()
        .fold(HashMap::new(), |mut map, item| {
            map.entry(item.id_permintaan).or_default().push(item);
            map
        }))
}

async fn next_no_po_sequence() -> laravel::Result<u32> {
    let existing: Vec<String> = Pembelian::query()
        .get()
        .await?
        .into_iter()
        .map(|pembelian| pembelian.no_po)
        .collect();

    Ok(nomor::next_sequence(&existing, "PO"))
}

/// Harga vendor dari PO terakhir untuk setiap barang kontrak.
async fn harga_vendor_terakhir() -> laravel::Result<HashMap<String, i64>> {
    let pembelian: HashMap<u64, String> = Pembelian::query()
        .get()
        .await?
        .into_iter()
        .map(|item| (item.id, item.tanggal_po))
        .collect();

    let mut terakhir: HashMap<String, (String, u64, i64)> = HashMap::new();

    for item in DetailPembelian::query().order_by("id").get().await? {
        let tanggal = pembelian.get(&item.id_pembelian).cloned().unwrap_or_default();
        let urutan = (tanggal, item.id_pembelian);

        let ganti = terakhir
            .get(&item.id_barang_kontrak)
            .map(|(current_tanggal, current_id, _)| urutan >= (current_tanggal.clone(), *current_id))
            .unwrap_or(true);

        if ganti {
            terakhir.insert(item.id_barang_kontrak, (urutan.0, urutan.1, item.harga_vendor));
        }
    }

    Ok(terakhir
        .into_iter()
        .map(|(kode, (_, _, harga))| (kode, harga))
        .collect())
}

pub async fn create() -> laravel::Result<Page> {
    let permintaan = BarangPermintaan::query().get().await?;
    let supplier = SupplierPengadaan::query().get().await?;
    let barang = crate::models::BarangVendor::query().get().await?;
    let barang_pengadaan = BarangPengadaan::query().get().await?;
    let kategori = Kategori::query().get().await?;
    let permintaan_items = permintaan_items().await?;
    let next_no_po_sequence = next_no_po_sequence().await?;
    let harga_vendor_terakhir = harga_vendor_terakhir().await?;

    let pembelian = serde_json::json!({
        "no_po": "",
        "tanggal_po": laravel::now().format("%Y-%m-%d").to_string(),
        "id_permintaan": 0,
        "id_supplier": 0,
        "tanggal_kirim": "",
        "skema_pembayaran": "Tunai",
        "ppn": 0,
        "pakai_ppn": false,
        "syarat_po": null,
        "syarat_ketentuan": null
    });

    Ok(inertia::render(
        "Pembelian/Form",
        props! { pembelian, permintaan, supplier, barang, barang_pengadaan, kategori, permintaan_items, next_no_po_sequence, harga_vendor_terakhir },
    ))
}

pub async fn store(Valid(mut input): Valid<CreatePembelianWithItems>) -> laravel::Result<Redirect> {
    normalize_items(&mut input.items).await?;

    let default_supplier = input.pembelian.id_supplier;
    let kode_by_id = vendor_codes().await?;
    let mut stok_changes: Vec<stok::Change> = Vec::new();
    let syarat_ketentuan = serialize_syarat_ketentuan(&input.pembelian.syarat_ketentuan);

    let mut groups: Vec<(u64, Vec<NewDetailPembelian>)> = Vec::new();

    for mut item in input.items {
        if item.id_supplier == 0 {
            item.id_supplier = default_supplier;
        }

        if let Some((_, items)) = groups.iter_mut().find(|(id, _)| *id == item.id_supplier) {
            items.push(item);
        } else {
            groups.push((item.id_supplier, vec![item]));
        }
    }

    let total_groups = groups.len();
    let mut existing: Vec<String> = Pembelian::query()
        .get()
        .await?
        .into_iter()
        .map(|pembelian| pembelian.no_po)
        .collect();

    let requested = input
        .pembelian
        .no_po_sequence
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty());
    let requested = match requested {
        Some(raw) => Some(match nomor::parse_sequence(raw) {
            Some(sequence) => sequence,
            None => invalid!("pembelian.no_po_sequence" => "Nomor urut PO harus berupa angka lebih dari 0."),
        }),
        None => None,
    };

    for (index, (supplier_id, items)) in groups.into_iter().enumerate() {
        let kategori =
            nomor::kategori_token_for_kontrak(items.first().map(|item| item.id_barang_kontrak.clone())).await?;
        let suffix = nomor::document_suffix(&kategori, &input.pembelian.tanggal_po);
        let sequence = match requested {
            Some(base) => {
                let wanted = base.saturating_add(index as u32);

                if index == 0 && nomor::sequence_taken(&existing, "PO", wanted) {
                    invalid!(
                        "pembelian.no_po_sequence" =>
                            format!("Nomor urut PO {wanted} sudah digunakan. Pilih nomor lain.")
                    );
                }

                nomor::next_free_sequence(&existing, "PO", wanted)
            }
            None => nomor::next_sequence(&existing, "PO"),
        };
        let no_po = nomor::format_number("PO", sequence, &suffix);
        existing.push(no_po.clone());
        let nomor_po = no_po.clone();

        let pembelian = create!(Pembelian {
            no_po,
            tanggal_po: input.pembelian.tanggal_po.clone(),
            id_permintaan: input.pembelian.id_permintaan,
            id_supplier: supplier_id,
            tanggal_kirim: input.pembelian.tanggal_kirim.clone(),
            skema_pembayaran: input.pembelian.skema_pembayaran.clone(),
            ppn: input.pembelian.ppn,
            pakai_ppn: input.pembelian.pakai_ppn,
            syarat_po: input.pembelian.syarat_po,
            syarat_ketentuan: syarat_ketentuan.clone(),
        })
        .await?;

        for item in items {
            create!(DetailPembelian {
                id_pembelian: pembelian.id,
                id_barang_kontrak: item.id_barang_kontrak,
                id_barang: item.id_barang,
                nama_barang: item.nama_barang,
                id_supplier: item.id_supplier,
                harga_kontrak: item.harga_kontrak,
                harga_vendor: item.harga_vendor,
                qty_po: item.qty_po,
                keterangan: item.keterangan,
            })
            .await?;

            if let Some(kode) = kode_by_id.get(&item.id_barang) {
                stok_changes.push(stok::Change {
                    kode_barang: kode.clone(),
                    masuk: item.qty_po,
                    keluar: 0,
                    keterangan: format!("Pembelian {nomor_po}"),
                });
            }
        }
    }

    stok::apply(stok_changes).await?;

    let message = if total_groups > 1 {
        format!("{total_groups} PO pembelian dibuat, satu untuk tiap vendor.")
    } else {
        "Pembelian berhasil ditambahkan.".to_string()
    };

    inertia::flash("toast", message)?;

    Ok(redirect!(index))
}

pub async fn edit(pembelian: Pembelian) -> laravel::Result<Page> {
    let permintaan = crate::models::BarangPermintaan::query().get().await?;
    let supplier = crate::models::SupplierPengadaan::query().get().await?;
    let barang = crate::models::BarangVendor::query().get().await?;
    let barang_pengadaan = BarangPengadaan::query().get().await?;
    let kategori = Kategori::query().get().await?;
    let permintaan_items = permintaan_items().await?;
    let next_no_po_sequence = next_no_po_sequence().await?;
    let detail = DetailPembelian::query()
        .filter(laravel::db::col("id_pembelian").eq(pembelian.id))
        .get()
        .await?;
    let harga_vendor_terakhir = harga_vendor_terakhir().await?;

    Ok(inertia::render(
        "Pembelian/Form",
        props! { pembelian, permintaan, supplier, barang, barang_pengadaan, kategori, permintaan_items, detail, next_no_po_sequence, harga_vendor_terakhir },
    ))
}

pub async fn update(
    mut pembelian: Pembelian,
    Valid(mut input): Valid<CreatePembelianWithItems>,
) -> laravel::Result<Redirect> {
    normalize_items(&mut input.items).await?;

    let kategori =
        nomor::kategori_token_for_kontrak(input.items.first().map(|item| item.id_barang_kontrak.clone())).await?;
    let suffix = nomor::document_suffix(&kategori, &input.pembelian.tanggal_po);
    let existing: Vec<String> = Pembelian::query()
        .get()
        .await?
        .into_iter()
        .map(|pembelian| pembelian.no_po)
        .filter(|no_po| no_po != &pembelian.no_po)
        .collect();

    let requested = input
        .pembelian
        .no_po_sequence
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty());
    let no_po = match requested {
        Some(raw) => {
            let Some(sequence) = nomor::parse_sequence(raw) else {
                invalid!("pembelian.no_po_sequence" => "Nomor urut PO harus berupa angka lebih dari 0.");
            };

            if nomor::sequence_taken(&existing, "PO", sequence) {
                invalid!(
                    "pembelian.no_po_sequence" =>
                        format!("Nomor urut PO {sequence} sudah digunakan. Pilih nomor lain.")
                );
            }

            nomor::format_number("PO", sequence, &suffix)
        }
        None if pembelian.no_po.starts_with("PO-") && pembelian.no_po.ends_with(&suffix) => pembelian.no_po.clone(),
        None => nomor::generate_number(&existing, "PO", &suffix),
    };

    let syarat_ketentuan = serialize_syarat_ketentuan(&input.pembelian.syarat_ketentuan);

    laravel::model::update!(pembelian {
        no_po,
        tanggal_po: input.pembelian.tanggal_po,
        id_permintaan: input.pembelian.id_permintaan,
        id_supplier: input.pembelian.id_supplier,
        tanggal_kirim: input.pembelian.tanggal_kirim,
        skema_pembayaran: input.pembelian.skema_pembayaran,
        ppn: input.pembelian.ppn,
        pakai_ppn: input.pembelian.pakai_ppn,
        syarat_po: input.pembelian.syarat_po,
        syarat_ketentuan,
    })
    .await?;

    let kode_by_id = vendor_codes().await?;
    let previous = DetailPembelian::query()
        .filter(laravel::db::col("id_pembelian").eq(pembelian.id))
        .get()
        .await?;

    let mut diff: HashMap<u64, i64> = HashMap::new();
    for item in &previous {
        *diff.entry(item.id_barang).or_default() -= item.qty_po;
    }
    for item in &input.items {
        *diff.entry(item.id_barang).or_default() += item.qty_po;
    }

    DetailPembelian::query()
        .filter(laravel::db::col("id_pembelian").eq(pembelian.id))
        .delete()
        .await?;

    for item in input.items {
        create!(DetailPembelian {
            id_pembelian: pembelian.id,
            id_barang_kontrak: item.id_barang_kontrak,
            id_barang: item.id_barang,
            nama_barang: item.nama_barang,
            id_supplier: item.id_supplier,
            harga_kontrak: item.harga_kontrak,
            harga_vendor: item.harga_vendor,
            qty_po: item.qty_po,
            keterangan: item.keterangan,
        })
        .await?;
    }

    let stok_changes = diff
        .into_iter()
        .filter_map(|(id, delta)| {
            if delta == 0 {
                return None;
            }

            Some(stok::Change {
                kode_barang: kode_by_id.get(&id)?.clone(),
                masuk: delta.max(0),
                keluar: (-delta).max(0),
                keterangan: format!("Penyesuaian pembelian {}", pembelian.no_po),
            })
        })
        .collect::<Vec<_>>();

    stok::apply(stok_changes).await?;

    inertia::flash("toast", "Pembelian berhasil diperbarui.")?;

    Ok(redirect!(index))
}

pub async fn destroy(pembelian: Pembelian) -> laravel::Result<Redirect> {
    let kode_by_id = vendor_codes().await?;
    let details = DetailPembelian::query()
        .filter(laravel::db::col("id_pembelian").eq(pembelian.id))
        .get()
        .await?;

    let stok_changes = details
        .into_iter()
        .filter_map(|item| {
            Some(stok::Change {
                kode_barang: kode_by_id.get(&item.id_barang)?.clone(),
                masuk: 0,
                keluar: item.qty_po,
                keterangan: format!("Hapus pembelian {}", pembelian.no_po),
            })
        })
        .collect::<Vec<_>>();

    DetailPembelian::query()
        .filter(laravel::db::col("id_pembelian").eq(pembelian.id))
        .delete()
        .await?;

    pembelian.delete().await?;

    stok::apply(stok_changes).await?;

    inertia::flash("toast", "Pembelian berhasil dihapus.")?;

    Ok(redirect!(index))
}

/// Simpan daftar Syarat & Ketentuan sebagai JSON array. Array kosong tetap
/// disimpan (`[]`) agar pengguna bisa menghapus semua butir.
fn serialize_syarat_ketentuan(terms: &[String]) -> Option<String> {
    let terms: Vec<String> = terms
        .iter()
        .map(|term| term.trim())
        .filter(|term| !term.is_empty())
        .map(str::to_string)
        .collect();

    Some(serde_json::to_string(&terms).unwrap_or_else(|_| "[]".to_string()))
}

async fn vendor_codes() -> laravel::Result<HashMap<u64, String>> {
    Ok(BarangVendor::query()
        .get()
        .await?
        .into_iter()
        .map(|item| (item.id, item.kode_barang))
        .collect())
}
