use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;
use serde::Serialize;

use crate::http::handlers::stok;
use crate::models::{
    BarangPengadaan, BarangPermintaan, BarangVendor, DetailBarangPermintaan, DetailPembelian, DetailPengiriman,
    DetailRetur, Divisi, Kategori, PengirimanBarang, ReturBarang, Spk,
};

// ===== Pengiriman =====

#[laravel::input]
#[validate(authenticated)]
pub struct NewPengiriman {
    #[validate(required, max_length(50))]
    pub no_permintaan: String,
    #[validate(required)]
    pub tanggal: String,
    #[serde(default)]
    pub no_sjn_sequence: Option<String>,
    #[validate(required)]
    pub tanggal_kirim: String,
}

#[laravel::input]
#[derive(Clone)]
pub struct NewDetailPengiriman {
    #[validate(required, max_length(50))]
    pub kode_barang_kontrak: String,
    #[validate(required, max_length(50))]
    pub kode_barang: String,
    #[validate(required, max_length(255))]
    pub nama_barang: String,
    #[validate(required, max_length(50))]
    pub satuan: String,
    #[validate(required)]
    pub harga_vendor: i64,
    #[validate(required)]
    pub harga_kontrak: i64,
    #[validate(required)]
    pub qty_permintaan: i64,
    #[validate(required)]
    pub qty_kirim: i64,
    #[validate(max_length(500))]
    pub keterangan: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct CreatePengirimanWithItems {
    pub pengiriman: NewPengiriman,
    #[validate(max_items(100))]
    pub items: Vec<NewDetailPengiriman>,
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
pub struct TagihanQuery {
    pub bulan: Option<u32>,
    pub periode: Option<u32>,
    pub tahun: Option<i32>,
    pub ids: Option<String>,
}

#[laravel::query]
pub struct BakpQuery {
    pub bulan: Option<u32>,
    pub periode: Option<u32>,
    pub tahun: Option<i32>,
    pub ids: Option<String>,
    pub nomor: Option<String>,
    pub tanggal: Option<String>,
    pub no_sp_po: Option<String>,
    pub adendum: Option<String>,
}

#[derive(Serialize)]
struct PeriodeInfo {
    bulan: u32,
    periode: u32,
    tahun: i32,
}

#[derive(Serialize)]
struct TagihanItem {
    id: u64,
    kode_barang_kontrak: String,
    nama_barang: String,
    satuan: String,
    qty_kirim: i64,
    harga_kontrak: i64,
    keterangan: Option<String>,
}

#[derive(Serialize)]
struct TagihanRekap {
    periode: PeriodeInfo,
    items: Vec<TagihanItem>,
    total: i64,
    jumlah_sjn: usize,
    /// Tanggal kirim paling awal/akhir dari SJN yang benar-benar direkap.
    tanggal_mulai: String,
    tanggal_selesai: String,
    /// `true` bila rekap dibatasi pada SJN yang dipilih (bukan seluruh periode).
    terpilih: bool,
}

#[derive(Serialize)]
struct BakpInfo {
    nomor: String,
    tanggal: String,
    no_sp_po: String,
    adendum: String,
    mulai: String,
    selesai: String,
}

#[derive(Serialize)]
struct PengirimanOption {
    id: u64,
    no_sjn: String,
    no_permintaan: String,
    tanggal_kirim: String,
}

#[derive(Serialize)]
struct PengirimanRow {
    id: u64,
    no_sjn: String,
    no_permintaan: String,
    tanggal: String,
    tanggal_kirim: String,
    jumlah_item: i64,
    total_qty_kirim: i64,
    total_nilai: i64,
    pemenuhan: Option<u8>,
}

pub async fn index(Query(query): Query<IndexQuery>) -> laravel::Result<Page> {
    let per_page = query.per_page.unwrap_or(20).clamp(5, 100);

    let mut pengiriman = PengirimanBarang::query();

    if let Some(q) = query.q.as_deref().map(str::trim).filter(|q| !q.is_empty()) {
        pengiriman =
            pengiriman.filter(laravel::db::col("no_sjn").contains(q) | laravel::db::col("no_permintaan").contains(q));
    }

    let pengiriman = pengiriman
        .order_by("tanggal")
        .paginate(per_page)
        .await?
        .with_query_string();

    let ids: Vec<u64> = pengiriman.items().iter().map(|item| item.id).collect();
    let mut stats: HashMap<u64, (i64, i64, i64, i64)> = HashMap::new();

    if !ids.is_empty() {
        let details = DetailPengiriman::query()
            .filter(laravel::db::col("id_pengiriman").is_in(&ids))
            .get()
            .await?;

        for detail in details {
            let entry = stats.entry(detail.id_pengiriman).or_insert((0, 0, 0, 0));
            entry.0 += 1;
            entry.1 += detail.qty_kirim;
            entry.2 += detail.harga_kontrak * detail.qty_kirim;
            entry.3 += detail.qty_permintaan;
        }
    }

    let pengiriman = pengiriman.map(|item| {
        let (jumlah_item, total_qty_kirim, total_nilai, total_permintaan) =
            stats.get(&item.id).copied().unwrap_or((0, 0, 0, 0));
        let pemenuhan = if total_permintaan > 0 {
            Some((total_qty_kirim * 100 / total_permintaan).clamp(0, 100) as u8)
        } else {
            None
        };

        PengirimanRow {
            id: item.id,
            no_sjn: item.no_sjn,
            no_permintaan: item.no_permintaan,
            tanggal: item.tanggal,
            tanggal_kirim: item.tanggal_kirim,
            jumlah_item,
            total_qty_kirim,
            total_nilai,
            pemenuhan,
        }
    });

    Ok(inertia::render("Pengiriman/Index", props! { pengiriman }))
}

pub async fn show(mut pengiriman: PengirimanBarang) -> laravel::Result<Page> {
    let detail = DetailPengiriman::query()
        .filter(laravel::db::col("id_pengiriman").eq(pengiriman.id))
        .get()
        .await?;
    let barang = BarangVendor::query().get().await?;
    let barang_pengadaan = BarangPengadaan::query().get().await?;

    // Kepada selalu mengikuti instansi dari divisi surat jalan.
    if let Some(instansi) = kepada_from_divisi(pengiriman.divisi.as_deref()).await? {
        pengiriman.kepada = Some(instansi);
    }

    Ok(inertia::render(
        "Pengiriman/Show",
        props! { pengiriman, detail, barang, barang_pengadaan },
    ))
}

/// Cetak massal: beberapa Surat Jalan sekaligus, satu surat per halaman.
pub async fn print_bulk(Query(query): Query<PrintQuery>) -> laravel::Result<Page> {
    let ids = parse_ids(query.ids.as_deref());
    let mut pengiriman = if ids.is_empty() {
        Vec::new()
    } else {
        PengirimanBarang::query()
            .filter(laravel::db::col("id").is_in(&ids))
            .order_by("tanggal")
            .get()
            .await?
    };
    let detail = if ids.is_empty() {
        Vec::new()
    } else {
        DetailPengiriman::query()
            .filter(laravel::db::col("id_pengiriman").is_in(&ids))
            .get()
            .await?
    };

    let mut details: HashMap<u64, Vec<DetailPengiriman>> = HashMap::new();
    for item in detail {
        details.entry(item.id_pengiriman).or_default().push(item);
    }

    for surat in &mut pengiriman {
        if let Some(instansi) = kepada_from_divisi(surat.divisi.as_deref()).await? {
            surat.kepada = Some(instansi);
        }
    }

    Ok(inertia::render("Pengiriman/Print", props! { pengiriman, details }))
}

fn parse_ids(raw: Option<&str>) -> Vec<u64> {
    raw.unwrap_or_default()
        .split(',')
        .filter_map(|id| id.trim().parse::<u64>().ok())
        .take(200)
        .collect()
}

/// Halaman pemilih periode & pengiriman untuk Cetak Tagihan & BAKP.
pub async fn tagihan_create() -> laravel::Result<Page> {
    let pengiriman = PengirimanBarang::query()
        .order_by("tanggal_kirim")
        .get()
        .await?
        .into_iter()
        .map(|item| PengirimanOption {
            id: item.id,
            no_sjn: item.no_sjn,
            no_permintaan: item.no_permintaan,
            tanggal_kirim: item.tanggal_kirim,
        })
        .collect::<Vec<_>>();

    Ok(inertia::render("Pengiriman/Tagihan", props! { pengiriman }))
}

/// Cetak Tagihan ATK PT INKA untuk satu periode pengiriman.
pub async fn tagihan_print(Query(query): Query<TagihanQuery>) -> laravel::Result<Page> {
    let periode = resolve_periode(query.bulan, query.periode, query.tahun);
    let ids = parse_ids(query.ids.as_deref());
    let rekap = tagihan_rekap(periode, &ids).await?;

    Ok(inertia::render("Pengiriman/TagihanPrint", props! { rekap }))
}

/// Cetak BAKP; nominal Grand Total diambil dari rekap tagihan periode yang sama.
pub async fn bakp_print(Query(query): Query<BakpQuery>) -> laravel::Result<Page> {
    let periode = resolve_periode(query.bulan, query.periode, query.tahun);
    let ids = parse_ids(query.ids.as_deref());
    // Tanpa pilihan SJN: tanggal mengikuti rentang filter periode.
    // Dengan pilihan SJN: tanggal mengikuti tanggal kirim data yang dipilih.
    let (periode_mulai, periode_selesai) = periode_rentang(&periode);
    let rekap = tagihan_rekap(periode, &ids).await?;
    let (mulai, selesai) = if rekap.items.is_empty() {
        (periode_mulai, periode_selesai)
    } else {
        (rekap.tanggal_mulai.clone(), rekap.tanggal_selesai.clone())
    };
    let bakp = BakpInfo {
        nomor: query.nomor.unwrap_or_default(),
        tanggal: query.tanggal.unwrap_or_default(),
        no_sp_po: query.no_sp_po.unwrap_or_default(),
        adendum: query.adendum.unwrap_or_default(),
        mulai,
        selesai,
    };

    Ok(inertia::render("Pengiriman/BakpPrint", props! { rekap, bakp }))
}

fn resolve_periode(bulan: Option<u32>, periode: Option<u32>, tahun: Option<i32>) -> PeriodeInfo {
    let today = laravel::now().strftime("%Y-%m-%d").to_string();
    let mut parts = today.split('-');
    let default_tahun = parts.next().and_then(|value| value.parse::<i32>().ok()).unwrap_or(2026);
    let default_bulan = parts.next().and_then(|value| value.parse::<u32>().ok()).unwrap_or(1);

    PeriodeInfo {
        bulan: bulan.filter(|bulan| (1..=12).contains(bulan)).unwrap_or(default_bulan),
        periode: periode.filter(|periode| (1..=3).contains(periode)).unwrap_or(1),
        tahun: tahun.unwrap_or(default_tahun),
    }
}

/// Rentang tanggal filter pengiriman untuk satu periode.
/// 1 = tanggal 1–15, 2 = tanggal 16–akhir bulan, 3 = satu bulan penuh.
fn periode_rentang(periode: &PeriodeInfo) -> (String, String) {
    let akhir = akhir_bulan(periode.tahun, periode.bulan);
    let (start_day, end_day) = match periode.periode {
        1 => (1, 15),
        2 => (16, akhir),
        _ => (1, akhir),
    };

    (
        format!("{:04}-{:02}-{start_day:02}", periode.tahun, periode.bulan),
        format!("{:04}-{:02}-{end_day:02}", periode.tahun, periode.bulan),
    )
}

fn akhir_bulan(tahun: i32, bulan: u32) -> u32 {
    match bulan {
        4 | 6 | 9 | 11 => 30,
        2 if (tahun % 4 == 0 && tahun % 100 != 0) || tahun % 400 == 0 => 29,
        2 => 28,
        _ => 31,
    }
}

/// Ambil item dari SJN terpilih (atau semua SJN pada periode) lalu jumlahkan nilai kontraknya.
async fn tagihan_rekap(periode: PeriodeInfo, ids: &[u64]) -> laravel::Result<TagihanRekap> {
    let (start, end) = periode_rentang(&periode);
    let terpilih = !ids.is_empty();

    let mut query = PengirimanBarang::query();
    if !ids.is_empty() {
        // Pilihan SJN eksplisit mengabaikan batas periode.
        query = query.filter(laravel::db::col("id").is_in(ids));
    } else {
        query = query.filter(laravel::db::col("tanggal_kirim").between(&start, &end));
    }

    let pengiriman = query.order_by("tanggal_kirim").get().await?;
    let ids: Vec<u64> = pengiriman.iter().map(|item| item.id).collect();
    let detail = if ids.is_empty() {
        Vec::new()
    } else {
        DetailPengiriman::query()
            .filter(laravel::db::col("id_pengiriman").is_in(&ids))
            .order_by("id")
            .get()
            .await?
    };

    let mut details_by_sjn: HashMap<u64, Vec<DetailPengiriman>> = HashMap::new();
    for item in detail {
        details_by_sjn.entry(item.id_pengiriman).or_default().push(item);
    }

    // Harga satuan mengikuti master barang pengadaan (kontrak). Bila kode tidak
    // ditemukan, cari lewat nama barang, lalu snapshot PO/SJN sebagai cadangan.
    let mut harga_kode: HashMap<String, i64> = HashMap::new();
    let mut harga_nama: HashMap<String, i64> = HashMap::new();
    for barang in BarangPengadaan::query().get().await? {
        if barang.harga_kontrak > 0 {
            harga_kode.insert(barang.kode_barang.trim().to_string(), barang.harga_kontrak);
            harga_nama.insert(barang.nama_barang.trim().to_lowercase(), barang.harga_kontrak);
        }
    }

    // PO per barang: pakai harga kontrak bila ada, jika tidak harga vendor.
    let mut harga_po: HashMap<String, (i64, i64)> = HashMap::new();
    for item in DetailPembelian::query().order_by("id").get().await? {
        harga_po.insert(
            item.id_barang_kontrak.trim().to_string(),
            (item.harga_kontrak, item.harga_vendor),
        );
    }

    let mut items = Vec::new();
    let mut total = 0i64;
    for sjn in &pengiriman {
        for item in details_by_sjn.remove(&sjn.id).unwrap_or_default() {
            let harga = harga_tagihan(&item, &harga_kode, &harga_nama, &harga_po);

            total += harga * item.qty_kirim;
            items.push(TagihanItem {
                id: item.id,
                kode_barang_kontrak: item.kode_barang_kontrak,
                nama_barang: item.nama_barang,
                satuan: item.satuan,
                qty_kirim: item.qty_kirim,
                harga_kontrak: harga,
                keterangan: item.keterangan,
            });
        }
    }

    let tanggal_mulai = pengiriman
        .iter()
        .map(|item| item.tanggal_kirim.as_str())
        .min()
        .unwrap_or_default()
        .to_string();
    let tanggal_selesai = pengiriman
        .iter()
        .map(|item| item.tanggal_kirim.as_str())
        .max()
        .unwrap_or_default()
        .to_string();

    Ok(TagihanRekap {
        periode,
        items,
        total,
        jumlah_sjn: pengiriman.len(),
        tanggal_mulai,
        tanggal_selesai,
        terpilih,
    })
}

/// Urutan sumber harga tagihan: master pengadaan (kode lalu nama),
/// snapshot PO, lalu snapshot SJN. Nilai 0 dianggap tidak ada.
fn harga_tagihan(
    item: &DetailPengiriman,
    harga_kode: &HashMap<String, i64>,
    harga_nama: &HashMap<String, i64>,
    harga_po: &HashMap<String, (i64, i64)>,
) -> i64 {
    let kode = item.kode_barang_kontrak.trim();

    if let Some(harga) = harga_kode.get(kode) {
        return *harga;
    }

    if let Some(harga) = harga_nama.get(&item.nama_barang.trim().to_lowercase()) {
        return *harga;
    }

    if let Some((kontrak, vendor)) = harga_po.get(kode) {
        if *kontrak > 0 {
            return *kontrak;
        }
        if *vendor > 0 {
            return *vendor;
        }
    }

    if item.harga_kontrak > 0 {
        return item.harga_kontrak;
    }

    item.harga_vendor
}

async fn kepada_from_divisi(divisi: Option<&str>) -> laravel::Result<Option<String>> {
    let Some(nama_divisi) = divisi.map(str::trim).filter(|nama| !nama.is_empty()) else {
        return Ok(None);
    };

    Ok(Divisi::query()
        .filter(laravel::db::col("nama_divisi").eq(nama_divisi))
        .first()
        .await?
        .and_then(|divisi| divisi.instansi))
}

struct SuratDetails {
    divisi: Option<String>,
    kepada: Option<String>,
    no_spk: Option<String>,
    tanggal_spk: Option<String>,
}

/// Detail surat jalan diisi otomatis dari data yang sudah ada:
/// divisi & instansi (kepada) dari permintaan, No./tanggal SPK dari SPK
/// barang pengadaan yang dikirim.
async fn surat_details(no_permintaan: &str, items: &[NewDetailPengiriman]) -> laravel::Result<SuratDetails> {
    let divisi = match BarangPermintaan::query()
        .filter(laravel::db::col("nomor_nemo").eq(no_permintaan))
        .first()
        .await?
    {
        Some(permintaan) => {
            Divisi::query()
                .filter(laravel::db::col("id").eq(permintaan.id_divisi))
                .first()
                .await?
        }
        None => None,
    };

    let barang_pengadaan = BarangPengadaan::query().get().await?;
    let id_spk = items.iter().find_map(|item| {
        barang_pengadaan
            .iter()
            .find(|barang| barang.kode_barang == item.kode_barang_kontrak || barang.nama_barang == item.nama_barang)
            .and_then(|barang| barang.id_spk)
    });

    let spk = match id_spk {
        Some(id_spk) => Spk::query().filter(laravel::db::col("id").eq(id_spk)).first().await?,
        None => None,
    };

    Ok(SuratDetails {
        kepada: divisi.as_ref().and_then(|divisi| divisi.instansi.clone()),
        divisi: divisi.map(|divisi| divisi.nama_divisi),
        no_spk: spk.as_ref().map(|spk| spk.no_spk.clone()),
        tanggal_spk: spk.map(|spk| spk.tanggal_spk),
    })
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

#[laravel::query]
pub struct CreatePengirimanQuery {
    pub permintaan: Option<String>,
}

pub async fn create(Query(query): Query<CreatePengirimanQuery>) -> laravel::Result<Page> {
    let barang = BarangVendor::query().get().await?;
    let barang_pengadaan = BarangPengadaan::query().get().await?;
    let permintaan = BarangPermintaan::query().get().await?;
    let kategori = Kategori::query().get().await?;
    let permintaan_items = permintaan_items().await?;
    let next_no_sjn_sequence = next_no_sjn_sequence().await?;
    let no_permintaan = query.permintaan.unwrap_or_default();
    let pengiriman = serde_json::json!({
        "no_permintaan": no_permintaan,
        "tanggal": laravel::now().format("%Y-%m-%d").to_string(),
        "no_sjn": "",
        "tanggal_kirim": laravel::now().format("%Y-%m-%d").to_string()
    });
    Ok(inertia::render(
        "Pengiriman/Form",
        props! { pengiriman, barang, barang_pengadaan, permintaan, kategori, permintaan_items, next_no_sjn_sequence },
    ))
}

async fn next_no_sjn_sequence() -> laravel::Result<u32> {
    let existing: Vec<String> = PengirimanBarang::query()
        .get()
        .await?
        .into_iter()
        .map(|pengiriman| pengiriman.no_sjn)
        .collect();

    Ok(crate::http::handlers::nomor::next_sequence(&existing, "SJN"))
}

async fn kategori_token_for(items: &[NewDetailPengiriman]) -> laravel::Result<String> {
    crate::http::handlers::nomor::kategori_token_for_kontrak(items.first().map(|item| item.kode_barang_kontrak.clone()))
        .await
}

fn reject_over_quantity(items: &[NewDetailPengiriman]) -> laravel::Result<()> {
    for (index, item) in items.iter().enumerate() {
        if item.qty_kirim > item.qty_permintaan {
            invalid!(
                format!("items.{index}.qty_kirim") =>
                    format!(
                        "Qty kirim \"{}\" tidak boleh melebihi qty permintaan ({}).",
                        item.nama_barang, item.qty_permintaan
                    )
            );
        }
    }

    Ok(())
}

pub async fn store(Valid(input): Valid<CreatePengirimanWithItems>) -> laravel::Result<Redirect> {
    reject_over_quantity(&input.items)?;

    let kategori = kategori_token_for(&input.items).await?;
    let suffix = crate::http::handlers::nomor::document_suffix(&kategori, &input.pengiriman.tanggal);
    let existing: Vec<String> = PengirimanBarang::query()
        .get()
        .await?
        .into_iter()
        .map(|pengiriman| pengiriman.no_sjn)
        .collect();

    let requested = input
        .pengiriman
        .no_sjn_sequence
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty());
    let no_sjn = match requested {
        Some(raw) => {
            let Some(sequence) = crate::http::handlers::nomor::parse_sequence(raw) else {
                invalid!("pengiriman.no_sjn_sequence" => "Nomor urut SJN harus berupa angka lebih dari 0.");
            };

            if crate::http::handlers::nomor::sequence_taken(&existing, "SJN", sequence) {
                invalid!(
                    "pengiriman.no_sjn_sequence" =>
                        format!("Nomor urut SJN {sequence} sudah digunakan. Pilih nomor lain.")
                );
            }

            crate::http::handlers::nomor::format_number("SJN", sequence, &suffix)
        }
        None => crate::http::handlers::nomor::generate_number(&existing, "SJN", &suffix),
    };

    let surat = surat_details(&input.pengiriman.no_permintaan, &input.items).await?;

    let pengiriman = create!(PengirimanBarang {
        no_permintaan: input.pengiriman.no_permintaan.clone(),
        tanggal: input.pengiriman.tanggal.clone(),
        no_sjn,
        tanggal_kirim: input.pengiriman.tanggal_kirim.clone(),
        kepada: surat.kepada,
        no_spk: surat.no_spk,
        tanggal_spk: surat.tanggal_spk,
        divisi: surat.divisi,
    })
    .await?;

    let nomor_sjn = pengiriman.no_sjn.clone();
    let mut stok_changes: Vec<stok::Change> = Vec::new();

    for item in input.items {
        let kode_barang = item.kode_barang.clone();

        create!(DetailPengiriman {
            id_pengiriman: pengiriman.id,
            kode_barang_kontrak: item.kode_barang_kontrak,
            kode_barang: item.kode_barang,
            nama_barang: item.nama_barang,
            satuan: item.satuan,
            harga_vendor: item.harga_vendor,
            harga_kontrak: item.harga_kontrak,
            qty_permintaan: item.qty_permintaan,
            qty_kirim: item.qty_kirim,
            keterangan: item.keterangan,
        })
        .await?;

        stok_changes.push(stok::Change {
            kode_barang,
            masuk: 0,
            keluar: item.qty_kirim,
            keterangan: format!("Pengiriman {nomor_sjn}"),
        });
    }

    stok::apply(stok_changes).await?;

    inertia::flash("toast", "Pengiriman berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn edit(pengiriman: PengirimanBarang) -> laravel::Result<Page> {
    let barang = BarangVendor::query().get().await?;
    let barang_pengadaan = BarangPengadaan::query().get().await?;
    let permintaan = BarangPermintaan::query().get().await?;
    let kategori = Kategori::query().get().await?;
    let permintaan_items = permintaan_items().await?;
    let next_no_sjn_sequence = next_no_sjn_sequence().await?;
    let detail = DetailPengiriman::query()
        .filter(laravel::db::col("id_pengiriman").eq(pengiriman.id))
        .get()
        .await?;

    Ok(inertia::render(
        "Pengiriman/Form",
        props! { pengiriman, barang, barang_pengadaan, permintaan, kategori, permintaan_items, detail, next_no_sjn_sequence },
    ))
}

pub async fn update(
    mut pengiriman: PengirimanBarang,
    Valid(input): Valid<CreatePengirimanWithItems>,
) -> laravel::Result<Redirect> {
    reject_over_quantity(&input.items)?;

    let kategori = kategori_token_for(&input.items).await?;
    let suffix = crate::http::handlers::nomor::document_suffix(&kategori, &input.pengiriman.tanggal);
    let existing: Vec<String> = PengirimanBarang::query()
        .get()
        .await?
        .into_iter()
        .map(|pengiriman| pengiriman.no_sjn)
        .filter(|no_sjn| no_sjn != &pengiriman.no_sjn)
        .collect();

    let requested = input
        .pengiriman
        .no_sjn_sequence
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty());
    let no_sjn = match requested {
        Some(raw) => {
            let Some(sequence) = crate::http::handlers::nomor::parse_sequence(raw) else {
                invalid!("pengiriman.no_sjn_sequence" => "Nomor urut SJN harus berupa angka lebih dari 0.");
            };

            if crate::http::handlers::nomor::sequence_taken(&existing, "SJN", sequence) {
                invalid!(
                    "pengiriman.no_sjn_sequence" =>
                        format!("Nomor urut SJN {sequence} sudah digunakan. Pilih nomor lain.")
                );
            }

            crate::http::handlers::nomor::format_number("SJN", sequence, &suffix)
        }
        None if pengiriman.no_sjn.starts_with("SJN-") && pengiriman.no_sjn.ends_with(&suffix) => {
            pengiriman.no_sjn.clone()
        }
        None => crate::http::handlers::nomor::generate_number(&existing, "SJN", &suffix),
    };

    let surat = surat_details(&input.pengiriman.no_permintaan, &input.items).await?;
    let kepada = surat.kepada.or_else(|| pengiriman.kepada.clone());
    let no_spk = surat.no_spk.or_else(|| pengiriman.no_spk.clone());
    let tanggal_spk = surat.tanggal_spk.or_else(|| pengiriman.tanggal_spk.clone());
    let divisi = surat.divisi.or_else(|| pengiriman.divisi.clone());

    laravel::model::update!(pengiriman {
        no_permintaan: input.pengiriman.no_permintaan,
        tanggal: input.pengiriman.tanggal,
        no_sjn,
        tanggal_kirim: input.pengiriman.tanggal_kirim,
        kepada,
        no_spk,
        tanggal_spk,
        divisi,
    })
    .await?;

    let previous = DetailPengiriman::query()
        .filter(laravel::db::col("id_pengiriman").eq(pengiriman.id))
        .get()
        .await?;

    let mut diff: HashMap<String, i64> = HashMap::new();
    for item in &previous {
        *diff.entry(item.kode_barang.clone()).or_default() -= item.qty_kirim;
    }
    for item in &input.items {
        *diff.entry(item.kode_barang.clone()).or_default() += item.qty_kirim;
    }

    DetailPengiriman::query()
        .filter(laravel::db::col("id_pengiriman").eq(pengiriman.id))
        .delete()
        .await?;

    for item in input.items {
        create!(DetailPengiriman {
            id_pengiriman: pengiriman.id,
            kode_barang_kontrak: item.kode_barang_kontrak,
            kode_barang: item.kode_barang,
            nama_barang: item.nama_barang,
            satuan: item.satuan,
            harga_vendor: item.harga_vendor,
            harga_kontrak: item.harga_kontrak,
            qty_permintaan: item.qty_permintaan,
            qty_kirim: item.qty_kirim,
            keterangan: item.keterangan,
        })
        .await?;
    }

    let stok_changes = diff
        .into_iter()
        .filter(|(_, delta)| *delta != 0)
        .map(|(kode_barang, delta)| stok::Change {
            kode_barang,
            masuk: (-delta).max(0),
            keluar: delta.max(0),
            keterangan: format!("Penyesuaian pengiriman {}", pengiriman.no_sjn),
        })
        .collect::<Vec<_>>();

    stok::apply(stok_changes).await?;

    inertia::flash("toast", "Pengiriman berhasil diperbarui.")?;

    Ok(redirect!(index))
}

pub async fn destroy(pengiriman: PengirimanBarang) -> laravel::Result<Redirect> {
    let details = DetailPengiriman::query()
        .filter(laravel::db::col("id_pengiriman").eq(pengiriman.id))
        .get()
        .await?;

    let stok_changes = details
        .into_iter()
        .map(|item| stok::Change {
            kode_barang: item.kode_barang,
            masuk: item.qty_kirim,
            keluar: 0,
            keterangan: format!("Hapus pengiriman {}", pengiriman.no_sjn),
        })
        .collect::<Vec<_>>();

    DetailPengiriman::query()
        .filter(laravel::db::col("id_pengiriman").eq(pengiriman.id))
        .delete()
        .await?;

    pengiriman.delete().await?;

    stok::apply(stok_changes).await?;

    inertia::flash("toast", "Pengiriman berhasil dihapus.")?;

    Ok(redirect!(index))
}

// ===== Retur =====

#[laravel::input(fills = ReturBarang)]
#[validate(authenticated)]
pub struct NewRetur {
    #[validate(required, max_length(50))]
    pub no_permintaan: String,
    #[validate(required)]
    pub tanggal: String,
    #[validate(required, max_length(50))]
    pub no_retur: String,
    #[validate(required)]
    pub tanggal_ambil: String,
}

#[laravel::input]
#[derive(Clone)]
pub struct NewDetailRetur {
    #[validate(required, max_length(50))]
    pub kode_barang_kontrak: String,
    #[validate(required, max_length(50))]
    pub kode_barang: String,
    #[validate(required, max_length(255))]
    pub nama_barang: String,
    #[validate(required, max_length(50))]
    pub satuan: String,
    #[validate(required)]
    pub harga_kontrak: i64,
    #[validate(required)]
    pub qty_retur: i64,
}

#[laravel::input]
#[validate(authenticated)]
pub struct CreateReturWithItems {
    pub retur: NewRetur,
    #[validate(max_items(100))]
    pub items: Vec<NewDetailRetur>,
}

#[derive(Serialize)]
struct ReturRow {
    id: u64,
    no_permintaan: String,
    tanggal: String,
    no_retur: String,
    tanggal_ambil: String,
    jumlah_item: i64,
    total_qty_retur: i64,
}

pub async fn index_retur(Query(query): Query<IndexQuery>) -> laravel::Result<Page> {
    let per_page = query.per_page.unwrap_or(20).clamp(5, 100);

    let mut retur = ReturBarang::query();

    if let Some(q) = query.q.as_deref().map(str::trim).filter(|q| !q.is_empty()) {
        retur = retur.filter(laravel::db::col("no_retur").contains(q) | laravel::db::col("no_permintaan").contains(q));
    }

    let retur = retur.order_by("tanggal").paginate(per_page).await?.with_query_string();

    let ids: Vec<u64> = retur.items().iter().map(|item| item.id).collect();
    let mut stats: HashMap<u64, (i64, i64)> = HashMap::new();

    if !ids.is_empty() {
        let details = DetailRetur::query()
            .filter(laravel::db::col("id_retur").is_in(&ids))
            .get()
            .await?;

        for detail in details {
            let entry = stats.entry(detail.id_retur).or_insert((0, 0));
            entry.0 += 1;
            entry.1 += detail.qty_retur;
        }
    }

    let retur = retur.map(|item| {
        let (jumlah_item, total_qty_retur) = stats.get(&item.id).copied().unwrap_or((0, 0));

        ReturRow {
            id: item.id,
            no_permintaan: item.no_permintaan,
            tanggal: item.tanggal,
            no_retur: item.no_retur,
            tanggal_ambil: item.tanggal_ambil,
            jumlah_item,
            total_qty_retur,
        }
    });

    Ok(inertia::render("Retur/Index", props! { retur }))
}

pub async fn show_retur(retur: ReturBarang) -> laravel::Result<Page> {
    let detail = DetailRetur::query()
        .filter(laravel::db::col("id_retur").eq(retur.id))
        .get()
        .await?;
    let barang = BarangVendor::query().get().await?;
    let barang_pengadaan = BarangPengadaan::query().get().await?;

    Ok(inertia::render(
        "Retur/Show",
        props! { retur, detail, barang, barang_pengadaan },
    ))
}

pub async fn create_retur() -> laravel::Result<Page> {
    let barang = BarangVendor::query().get().await?;
    let retur = serde_json::json!({
        "no_permintaan": "",
        "tanggal": laravel::now().format("%Y-%m-%d").to_string(),
        "no_retur": "",
        "tanggal_ambil": laravel::now().format("%Y-%m-%d").to_string()
    });
    Ok(inertia::render("Retur/Form", props! { retur, barang }))
}

pub async fn store_retur(Valid(input): Valid<CreateReturWithItems>) -> laravel::Result<Redirect> {
    let retur = create!(ReturBarang {
        no_permintaan: input.retur.no_permintaan.clone(),
        tanggal: input.retur.tanggal.clone(),
        no_retur: input.retur.no_retur.clone(),
        tanggal_ambil: input.retur.tanggal_ambil.clone(),
    })
    .await?;

    let nomor_retur = retur.no_retur.clone();
    let mut stok_changes: Vec<stok::Change> = Vec::new();

    for item in input.items {
        let kode_barang = item.kode_barang.clone();

        create!(DetailRetur {
            id_retur: retur.id,
            kode_barang_kontrak: item.kode_barang_kontrak,
            kode_barang: item.kode_barang,
            nama_barang: item.nama_barang,
            satuan: item.satuan,
            harga_kontrak: item.harga_kontrak,
            qty_retur: item.qty_retur,
        })
        .await?;

        stok_changes.push(stok::Change {
            kode_barang,
            masuk: item.qty_retur,
            keluar: 0,
            keterangan: format!("Retur {nomor_retur}"),
        });
    }

    stok::apply(stok_changes).await?;

    inertia::flash("toast", "Retur berhasil ditambahkan.")?;

    Ok(redirect!(index_retur))
}

pub async fn edit_retur(retur: ReturBarang) -> laravel::Result<Page> {
    let barang = BarangVendor::query().get().await?;
    let detail = DetailRetur::query()
        .filter(laravel::db::col("id_retur").eq(retur.id))
        .get()
        .await?;

    Ok(inertia::render("Retur/Form", props! { retur, barang, detail }))
}

pub async fn update_retur(
    mut retur: ReturBarang,
    Valid(input): Valid<CreateReturWithItems>,
) -> laravel::Result<Redirect> {
    laravel::model::update!(retur {
        no_permintaan: input.retur.no_permintaan,
        tanggal: input.retur.tanggal,
        no_retur: input.retur.no_retur,
        tanggal_ambil: input.retur.tanggal_ambil,
    })
    .await?;

    let previous = DetailRetur::query()
        .filter(laravel::db::col("id_retur").eq(retur.id))
        .get()
        .await?;

    let mut diff: HashMap<String, i64> = HashMap::new();
    for item in &previous {
        *diff.entry(item.kode_barang.clone()).or_default() -= item.qty_retur;
    }
    for item in &input.items {
        *diff.entry(item.kode_barang.clone()).or_default() += item.qty_retur;
    }

    DetailRetur::query()
        .filter(laravel::db::col("id_retur").eq(retur.id))
        .delete()
        .await?;

    for item in input.items {
        create!(DetailRetur {
            id_retur: retur.id,
            kode_barang_kontrak: item.kode_barang_kontrak,
            kode_barang: item.kode_barang,
            nama_barang: item.nama_barang,
            satuan: item.satuan,
            harga_kontrak: item.harga_kontrak,
            qty_retur: item.qty_retur,
        })
        .await?;
    }

    let stok_changes = diff
        .into_iter()
        .filter(|(_, delta)| *delta != 0)
        .map(|(kode_barang, delta)| stok::Change {
            kode_barang,
            masuk: delta.max(0),
            keluar: (-delta).max(0),
            keterangan: format!("Penyesuaian retur {}", retur.no_retur),
        })
        .collect::<Vec<_>>();

    stok::apply(stok_changes).await?;

    inertia::flash("toast", "Retur berhasil diperbarui.")?;

    Ok(redirect!(index_retur))
}

pub async fn destroy_retur(retur: ReturBarang) -> laravel::Result<Redirect> {
    let details = DetailRetur::query()
        .filter(laravel::db::col("id_retur").eq(retur.id))
        .get()
        .await?;

    let stok_changes = details
        .into_iter()
        .map(|item| stok::Change {
            kode_barang: item.kode_barang,
            masuk: 0,
            keluar: item.qty_retur,
            keterangan: format!("Hapus retur {}", retur.no_retur),
        })
        .collect::<Vec<_>>();

    DetailRetur::query()
        .filter(laravel::db::col("id_retur").eq(retur.id))
        .delete()
        .await?;

    retur.delete().await?;

    stok::apply(stok_changes).await?;

    inertia::flash("toast", "Retur berhasil dihapus.")?;

    Ok(redirect!(index_retur))
}
