use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use laravel::time::Dates;

use crate::models::{
    BarangPengadaan, BarangPermintaan, DetailBarangPermintaan, DetailPembelian, DetailPengiriman, Divisi, Pembelian,
    PengirimanBarang, ReturBarang, SupplierPengadaan,
};

#[derive(serde::Serialize)]
pub struct DashboardStats {
    pub nilai_kontrak: i64,
    pub nilai_kontrak_bulan_ini: i64,
    pub nilai_modal: i64,
    pub nilai_modal_bulan_ini: i64,
    pub keuntungan: i64,
    pub margin_persen: f64,
    pub jumlah_permintaan: usize,
    pub jumlah_permintaan_bulan_ini: usize,
    pub qty_barang_masuk: i64,
    pub qty_barang_masuk_bulan_ini: i64,
    pub jumlah_retur: usize,
    pub jumlah_retur_bulan_ini: usize,
    pub jumlah_pengiriman: usize,
    pub permintaan_selesai: usize,
    pub permintaan_berjalan: usize,
    pub pemenuhan_persen: f64,
    pub total_qty_permintaan: i64,
    pub total_qty_dikirim: i64,
    pub total_sisa: i64,
}

#[derive(serde::Serialize)]
pub struct TrendPoint {
    pub bulan: String,
    pub pembelian: i64,
    pub permintaan: i64,
}

#[derive(serde::Serialize)]
pub struct DivisiStat {
    pub divisi: String,
    pub jumlah_permintaan: usize,
    pub qty_diminta: i64,
    pub qty_dikirim: i64,
    pub sisa: i64,
    pub pemenuhan: f64,
}

#[derive(serde::Serialize)]
pub struct RecentPembelian {
    pub id: u64,
    pub no_po: String,
    pub supplier: String,
    pub tanggal: String,
    pub total: i64,
}

#[derive(serde::Serialize)]
pub struct Activity {
    pub kind: String,
    pub title: String,
    pub detail: String,
    pub tanggal: String,
}

#[derive(serde::Serialize)]
pub struct PemenuhanRow {
    pub id: u64,
    pub nomor_nemo: String,
    pub divisi: String,
    pub tanggal: String,
    pub qty: i64,
    pub dikirim: i64,
    pub sisa: i64,
    pub pemenuhan: f64,
}

/// Harga kontrak (harga jual ke instansi) per unit. Master pengadaan
/// diprioritaskan (kode lalu nama), lalu snapshot PO. Nilai 0 dianggap kosong.
fn harga_kontrak_baris(
    detail: &DetailPembelian,
    harga_kode: &HashMap<String, i64>,
    harga_nama: &HashMap<String, i64>,
) -> i64 {
    let kode = detail.id_barang_kontrak.trim();

    if let Some(harga) = harga_kode.get(kode) {
        return *harga;
    }

    if let Some(harga) = harga_nama.get(&detail.nama_barang.trim().to_lowercase()) {
        return *harga;
    }

    if detail.harga_kontrak > 0 {
        return detail.harga_kontrak;
    }

    detail.harga_vendor
}

/// Harga pembelian (modal) per unit; bila kosong pakai harga kontrak.
fn harga_modal_baris(detail: &DetailPembelian, harga_kontrak: i64) -> i64 {
    if detail.harga_vendor > 0 {
        detail.harga_vendor
    } else {
        harga_kontrak
    }
}

fn bulan_label(key: &str) -> String {
    const NAMA: [&str; 12] = [
        "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
    ];

    key.get(5..7)
        .and_then(|bulan| bulan.parse::<usize>().ok())
        .and_then(|bulan| NAMA.get(bulan.saturating_sub(1)))
        .map(|label| (*label).to_string())
        .unwrap_or_else(|| key.to_string())
}

fn persen(dikirim: i64, diminta: i64) -> f64 {
    if diminta <= 0 {
        return 0.0;
    }

    ((dikirim.min(diminta) as f64 / diminta as f64) * 100.0 * 10.0).round() / 10.0
}

pub async fn show() -> laravel::Result<Page> {
    let permintaan = BarangPermintaan::query().order_by("tanggal").get().await?;
    let detail_permintaan = DetailBarangPermintaan::query().get().await?;
    let pembelian = Pembelian::query().get().await?;
    let detail_pembelian = DetailPembelian::query().get().await?;
    let pengiriman = PengirimanBarang::query().get().await?;
    let detail_pengiriman = DetailPengiriman::query().get().await?;
    let retur = ReturBarang::query().order_by("tanggal").get().await?;
    let divisi = Divisi::query().get().await?;
    let supplier = SupplierPengadaan::query().get().await?;
    let barang_pengadaan = BarangPengadaan::query().get().await?;

    let bulan_ini = laravel::now().format("%Y-%m");

    let divisi_names: HashMap<u64, String> = divisi.into_iter().map(|item| (item.id, item.nama_divisi)).collect();
    let supplier_names: HashMap<u64, String> = supplier.into_iter().map(|item| (item.id, item.nama_supplier)).collect();
    let pembelian_meta: HashMap<u64, (String, String)> = pembelian
        .iter()
        .map(|item| (item.id, (item.no_po.clone(), item.tanggal_po.clone())))
        .collect();

    // Qty permintaan per memo.
    let mut qty_per_permintaan: HashMap<u64, i64> = HashMap::new();
    for item in &detail_permintaan {
        *qty_per_permintaan.entry(item.id_permintaan).or_default() += item.qty;
    }

    // Qty kirim per pengiriman lalu digulung ke no. permintaan.
    let mut qty_per_pengiriman: HashMap<u64, i64> = HashMap::new();
    for item in &detail_pengiriman {
        *qty_per_pengiriman.entry(item.id_pengiriman).or_default() += item.qty_kirim;
    }

    let tanggal_kirim: HashMap<u64, String> = pengiriman
        .iter()
        .map(|item| (item.id, item.tanggal_kirim.clone()))
        .collect();

    let mut kirim_per_memo: HashMap<String, i64> = HashMap::new();
    for item in &pengiriman {
        *kirim_per_memo.entry(item.no_permintaan.clone()).or_default() +=
            qty_per_pengiriman.get(&item.id).copied().unwrap_or(0);
    }

    // Nilai kontrak (penjualan), modal (pembelian), dan keuntungan.
    let mut harga_kode: HashMap<String, i64> = HashMap::new();
    let mut harga_nama: HashMap<String, i64> = HashMap::new();
    for barang in &barang_pengadaan {
        if barang.harga_kontrak <= 0 {
            continue;
        }

        harga_kode.insert(barang.kode_barang.trim().to_string(), barang.harga_kontrak);
        harga_nama.insert(barang.nama_barang.trim().to_lowercase(), barang.harga_kontrak);
    }

    let mut total_per_pembelian: HashMap<u64, i64> = HashMap::new();
    let mut nilai_kontrak_total = 0i64;
    let mut nilai_kontrak_bulan_ini = 0i64;
    let mut nilai_modal_total = 0i64;
    let mut nilai_modal_bulan_ini = 0i64;
    let mut pembelian_per_bulan: HashMap<String, i64> = HashMap::new();

    for item in &detail_pembelian {
        let kontrak_unit = harga_kontrak_baris(item, &harga_kode, &harga_nama);
        let modal_unit = harga_modal_baris(item, kontrak_unit);
        let kontrak = kontrak_unit * item.qty_po;
        let modal = modal_unit * item.qty_po;

        *total_per_pembelian.entry(item.id_pembelian).or_default() += kontrak;
        nilai_kontrak_total += kontrak;
        nilai_modal_total += modal;

        if let Some((_, tanggal)) = pembelian_meta.get(&item.id_pembelian) {
            let bulan = tanggal.get(0..7).unwrap_or("").to_string();
            *pembelian_per_bulan.entry(bulan.clone()).or_default() += kontrak;

            if bulan == bulan_ini {
                nilai_kontrak_bulan_ini += kontrak;
                nilai_modal_bulan_ini += modal;
            }
        }
    }

    let keuntungan_total = nilai_kontrak_total - nilai_modal_total;
    let margin_persen = if nilai_kontrak_total > 0 {
        ((keuntungan_total as f64 / nilai_kontrak_total as f64) * 100.0 * 10.0).round() / 10.0
    } else {
        0.0
    };

    // Barang masuk.
    let qty_barang_masuk: i64 = detail_pengiriman.iter().map(|item| item.qty_kirim).sum();
    let qty_barang_masuk_bulan_ini: i64 = detail_pengiriman
        .iter()
        .filter(|item| {
            tanggal_kirim
                .get(&item.id_pengiriman)
                .is_some_and(|tanggal| tanggal.starts_with(&bulan_ini))
        })
        .map(|item| item.qty_kirim)
        .sum();

    // Retur.
    let jumlah_retur = retur.len();
    let jumlah_retur_bulan_ini = retur.iter().filter(|item| item.tanggal.starts_with(&bulan_ini)).count();

    // Ringkasan pemenuhan.
    let mut total_qty_permintaan = 0i64;
    let mut total_qty_dikirim = 0i64;
    let mut total_sisa = 0i64;
    let mut permintaan_selesai = 0usize;
    let mut permintaan_bulan_ini = 0usize;
    let mut permintaan_per_bulan: HashMap<String, i64> = HashMap::new();
    let mut pemenuhan_rows = Vec::with_capacity(permintaan.len());
    let mut divisi_agg: HashMap<u64, DivisiStat> = HashMap::new();

    for item in &permintaan {
        let qty = qty_per_permintaan.get(&item.id).copied().unwrap_or(0);
        let dikirim = kirim_per_memo.get(&item.nomor_nemo).copied().unwrap_or(0);
        let sisa = (qty - dikirim).max(0);
        let pemenuhan = persen(dikirim, qty);
        let nama_divisi = divisi_names
            .get(&item.id_divisi)
            .cloned()
            .unwrap_or_else(|| "-".to_string());

        total_qty_permintaan += qty;
        total_qty_dikirim += dikirim;
        total_sisa += sisa;

        if qty > 0 && dikirim >= qty {
            permintaan_selesai += 1;
        }

        if item.tanggal.starts_with(&bulan_ini) {
            permintaan_bulan_ini += 1;
        }

        *permintaan_per_bulan
            .entry(item.tanggal.get(0..7).unwrap_or("").to_string())
            .or_default() += 1;

        pemenuhan_rows.push(PemenuhanRow {
            id: item.id,
            nomor_nemo: item.nomor_nemo.clone(),
            divisi: nama_divisi.clone(),
            tanggal: item.tanggal.clone(),
            qty,
            dikirim,
            sisa,
            pemenuhan,
        });

        let agg = divisi_agg.entry(item.id_divisi).or_insert_with(|| DivisiStat {
            divisi: nama_divisi,
            jumlah_permintaan: 0,
            qty_diminta: 0,
            qty_dikirim: 0,
            sisa: 0,
            pemenuhan: 0.0,
        });

        agg.jumlah_permintaan += 1;
        agg.qty_diminta += qty;
        agg.qty_dikirim += dikirim;
    }

    for agg in divisi_agg.values_mut() {
        agg.sisa = (agg.qty_diminta - agg.qty_dikirim).max(0);
        agg.pemenuhan = persen(agg.qty_dikirim, agg.qty_diminta);
    }

    let mut divisi_stats: Vec<DivisiStat> = divisi_agg.into_values().collect();
    divisi_stats.sort_by(|a, b| b.qty_diminta.cmp(&a.qty_diminta).then_with(|| a.divisi.cmp(&b.divisi)));

    pemenuhan_rows.sort_by(|a, b| {
        b.sisa
            .cmp(&a.sisa)
            .then_with(|| b.tanggal.cmp(&a.tanggal))
            .then_with(|| a.nomor_nemo.cmp(&b.nomor_nemo))
    });

    let jumlah_permintaan = permintaan.len();
    let jumlah_pengiriman = pengiriman.len();
    let permintaan_berjalan = jumlah_permintaan.saturating_sub(permintaan_selesai);

    let stats = DashboardStats {
        nilai_kontrak: nilai_kontrak_total,
        nilai_kontrak_bulan_ini,
        nilai_modal: nilai_modal_total,
        nilai_modal_bulan_ini,
        keuntungan: keuntungan_total,
        margin_persen,
        jumlah_permintaan,
        jumlah_permintaan_bulan_ini: permintaan_bulan_ini,
        qty_barang_masuk,
        qty_barang_masuk_bulan_ini,
        jumlah_retur,
        jumlah_retur_bulan_ini,
        jumlah_pengiriman,
        permintaan_selesai,
        permintaan_berjalan,
        pemenuhan_persen: persen(total_qty_dikirim, total_qty_permintaan),
        total_qty_permintaan,
        total_qty_dikirim,
        total_sisa,
    };

    // Tren enam bulan terakhir yang memiliki data.
    let mut bulan_keys: Vec<String> = pembelian_per_bulan
        .keys()
        .chain(permintaan_per_bulan.keys())
        .filter(|key| key.len() == 7)
        .cloned()
        .collect();
    bulan_keys.sort();
    bulan_keys.dedup();
    let bulan_keys = if bulan_keys.len() > 6 {
        bulan_keys.split_off(bulan_keys.len() - 6)
    } else {
        bulan_keys
    };

    let trend: Vec<TrendPoint> = bulan_keys
        .into_iter()
        .map(|bulan| TrendPoint {
            bulan: bulan_label(&bulan),
            pembelian: pembelian_per_bulan.get(&bulan).copied().unwrap_or(0),
            permintaan: permintaan_per_bulan.get(&bulan).copied().unwrap_or(0),
        })
        .collect();

    // Transaksi pembelian terbaru.
    let mut recent_pembelian: Vec<RecentPembelian> = pembelian
        .iter()
        .map(|item| RecentPembelian {
            id: item.id,
            no_po: item.no_po.clone(),
            supplier: supplier_names
                .get(&item.id_supplier)
                .cloned()
                .unwrap_or_else(|| "-".to_string()),
            tanggal: item.tanggal_po.clone(),
            total: total_per_pembelian.get(&item.id).copied().unwrap_or(0),
        })
        .collect();
    recent_pembelian.sort_by(|a, b| b.tanggal.cmp(&a.tanggal).then_with(|| b.id.cmp(&a.id)));
    recent_pembelian.truncate(6);

    // Aktivitas terbaru dari setiap modul.
    let mut activities: Vec<Activity> = Vec::new();

    if let Some(item) = permintaan.iter().max_by(|a, b| a.tanggal.cmp(&b.tanggal)) {
        activities.push(Activity {
            kind: "permintaan".to_string(),
            title: format!("Permintaan {} dibuat", item.nomor_nemo),
            detail: divisi_names
                .get(&item.id_divisi)
                .cloned()
                .unwrap_or_else(|| "-".to_string()),
            tanggal: item.tanggal.clone(),
        });
    }

    if let Some(item) = pembelian.iter().max_by(|a, b| a.tanggal_po.cmp(&b.tanggal_po)) {
        activities.push(Activity {
            kind: "pembelian".to_string(),
            title: format!("PO {} diterbitkan", item.no_po),
            detail: supplier_names
                .get(&item.id_supplier)
                .cloned()
                .unwrap_or_else(|| "-".to_string()),
            tanggal: item.tanggal_po.clone(),
        });
    }

    if let Some(item) = pengiriman.iter().max_by(|a, b| a.tanggal_kirim.cmp(&b.tanggal_kirim)) {
        activities.push(Activity {
            kind: "pengiriman".to_string(),
            title: format!("Pengiriman {} dicatat", item.no_sjn),
            detail: item
                .divisi
                .clone()
                .or_else(|| item.kepada.clone())
                .unwrap_or_else(|| item.no_permintaan.clone()),
            tanggal: item.tanggal_kirim.clone(),
        });
    }

    if let Some(item) = retur.iter().max_by(|a, b| a.tanggal.cmp(&b.tanggal)) {
        activities.push(Activity {
            kind: "retur".to_string(),
            title: format!("Retur {} diproses", item.no_retur),
            detail: item.no_permintaan.clone(),
            tanggal: item.tanggal.clone(),
        });
    }

    activities.sort_by(|a, b| b.tanggal.cmp(&a.tanggal));

    Ok(inertia::render(
        "Welcome",
        props! {
            laravelVersion => laravel::VERSION,
            stats,
            trend,
            divisi_stats,
            recent_pembelian,
            activities,
            pemenuhan => pemenuhan_rows,
        },
    ))
}
