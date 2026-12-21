use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::http::handlers::stok;
use crate::models::{BarangVendor, MutasiBarang};

#[laravel::input]
#[validate(authenticated)]
pub struct KoreksiStok {
    #[validate(required, min_value(0))]
    pub stok_akhir: i64,
    #[validate(required, max_length(500))]
    pub keterangan: String,
}

#[derive(serde::Serialize)]
pub struct AuditRow {
    pub barang_id: u64,
    pub kode_barang: String,
    pub nama_barang: String,
    pub satuan: String,
    pub status_barang: String,
    pub stok_barang: i64,
    pub jumlah_mutasi: usize,
    pub mutasi_terakhir: Option<String>,
    pub stok_akhir_mutasi: Option<i64>,
    pub selisih: i64,
    pub status: String,
    pub tidak_sinkron: bool,
    pub rantai_rusak: bool,
    pub stok_negatif: bool,
    pub masalah: Vec<String>,
}

#[derive(serde::Serialize)]
pub struct MutasiYatim {
    pub id: u64,
    pub timestamp: String,
    pub kode_barang: String,
    pub nama_barang: String,
    pub satuan: String,
    pub stok_awal: i64,
    pub stok_masuk: i64,
    pub stok_keluar: i64,
    pub stok_akhir: i64,
    pub keterangan: Option<String>,
}

#[derive(serde::Serialize)]
pub struct AuditSummary {
    pub total_barang: usize,
    pub sesuai: usize,
    pub bermasalah: usize,
    pub belum_ada_mutasi: usize,
    pub tidak_sinkron: usize,
    pub rantai_rusak: usize,
    pub stok_negatif: usize,
    pub total_mutasi: usize,
    pub mutasi_yatim: usize,
}

#[laravel::query]
#[derive(serde::Serialize)]
pub struct AuditFilters {
    pub q: Option<String>,
    pub status: Option<String>,
}

struct HasilAnalisis {
    rows: Vec<AuditRow>,
    orphans: Vec<MutasiYatim>,
    ringkasan: AuditSummary,
}

struct HasilPerbaikan {
    jumlah_mutasi: usize,
    baris_berubah: usize,
    stok_berubah: bool,
}

fn buat_baris(vendor: &BarangVendor, daftar: &[MutasiBarang]) -> AuditRow {
    let stok_negatif_vendor = vendor.stok < 0;

    if daftar.is_empty() {
        let masalah = if stok_negatif_vendor {
            vec![format!("Stok barang vendor negatif ({}).", vendor.stok)]
        } else {
            Vec::new()
        };

        return AuditRow {
            barang_id: vendor.id,
            kode_barang: vendor.kode_barang.clone(),
            nama_barang: vendor.nama_barang.clone(),
            satuan: vendor.satuan.clone(),
            status_barang: vendor.status_barang.clone(),
            stok_barang: vendor.stok,
            jumlah_mutasi: 0,
            mutasi_terakhir: None,
            stok_akhir_mutasi: None,
            selisih: 0,
            status: if stok_negatif_vendor {
                "bermasalah".to_string()
            } else {
                "belum_ada_mutasi".to_string()
            },
            tidak_sinkron: false,
            rantai_rusak: false,
            stok_negatif: stok_negatif_vendor,
            masalah,
        };
    }

    let mut masalah = Vec::new();
    let mut rantai_putus = 0usize;
    let mut akhir_aneh = 0usize;
    let mut akhir_negatif = 0usize;
    let mut sebelumnya: Option<i64> = None;

    for row in daftar {
        if row.stok_akhir != row.stok_awal + row.stok_masuk - row.stok_keluar {
            akhir_aneh += 1;
        }

        if let Some(akhir) = sebelumnya
            && row.stok_awal != akhir
        {
            rantai_putus += 1;
        }

        if row.stok_akhir < 0 {
            akhir_negatif += 1;
        }

        sebelumnya = Some(row.stok_akhir);
    }

    let terakhir = daftar.last().expect("daftar mutasi tidak kosong");
    let stok_akhir_mutasi = terakhir.stok_akhir;
    let selisih = vendor.stok - stok_akhir_mutasi;
    let tidak_sinkron = selisih != 0;
    let rantai_rusak = rantai_putus > 0 || akhir_aneh > 0;
    let stok_negatif = stok_negatif_vendor || akhir_negatif > 0;

    if tidak_sinkron {
        masalah.push(format!(
            "Stok barang {} berbeda dengan stok akhir mutasi terakhir {} (selisih {:+}).",
            vendor.stok, stok_akhir_mutasi, selisih
        ));
    }

    if rantai_putus > 0 {
        masalah.push(format!(
            "{rantai_putus} mutasi memiliki stok awal yang tidak nyambung dengan stok akhir mutasi sebelumnya."
        ));
    }

    if akhir_aneh > 0 {
        masalah.push(format!(
            "{akhir_aneh} mutasi memiliki stok akhir yang tidak sama dengan stok awal + masuk - keluar."
        ));
    }

    if stok_negatif_vendor {
        masalah.push(format!("Stok barang vendor negatif ({}).", vendor.stok));
    }

    if akhir_negatif > 0 {
        masalah.push(format!("{akhir_negatif} mutasi memiliki stok akhir negatif."));
    }

    AuditRow {
        barang_id: vendor.id,
        kode_barang: vendor.kode_barang.clone(),
        nama_barang: vendor.nama_barang.clone(),
        satuan: vendor.satuan.clone(),
        status_barang: vendor.status_barang.clone(),
        stok_barang: vendor.stok,
        jumlah_mutasi: daftar.len(),
        mutasi_terakhir: Some(terakhir.timestamp.format("%Y-%m-%d %H:%M:%S")),
        stok_akhir_mutasi: Some(stok_akhir_mutasi),
        selisih,
        status: if masalah.is_empty() {
            "sesuai".to_string()
        } else {
            "bermasalah".to_string()
        },
        tidak_sinkron,
        rantai_rusak,
        stok_negatif,
        masalah,
    }
}

async fn analisis() -> laravel::Result<HasilAnalisis> {
    let vendors = BarangVendor::query().order_by("kode_barang").get().await?;
    let mutasi = MutasiBarang::query().order_by("id").get().await?;

    let mut per_kode: HashMap<String, Vec<MutasiBarang>> = HashMap::new();
    for row in mutasi {
        per_kode.entry(row.kode_barang.clone()).or_default().push(row);
    }

    let mut rows = Vec::with_capacity(vendors.len());
    let mut ringkasan = AuditSummary {
        total_barang: 0,
        sesuai: 0,
        bermasalah: 0,
        belum_ada_mutasi: 0,
        tidak_sinkron: 0,
        rantai_rusak: 0,
        stok_negatif: 0,
        total_mutasi: 0,
        mutasi_yatim: 0,
    };

    for vendor in vendors {
        let daftar = per_kode.remove(&vendor.kode_barang).unwrap_or_default();
        let row = buat_baris(&vendor, &daftar);

        ringkasan.total_barang += 1;
        ringkasan.total_mutasi += row.jumlah_mutasi;

        match row.status.as_str() {
            "sesuai" => ringkasan.sesuai += 1,
            "bermasalah" => ringkasan.bermasalah += 1,
            _ => ringkasan.belum_ada_mutasi += 1,
        }

        if row.tidak_sinkron {
            ringkasan.tidak_sinkron += 1;
        }

        if row.rantai_rusak {
            ringkasan.rantai_rusak += 1;
        }

        if row.stok_negatif {
            ringkasan.stok_negatif += 1;
        }

        rows.push(row);
    }

    let mut orphans = Vec::new();
    for (_, daftar) in per_kode {
        for row in daftar {
            orphans.push(MutasiYatim {
                id: row.id,
                timestamp: row.timestamp.format("%Y-%m-%d %H:%M:%S"),
                kode_barang: row.kode_barang,
                nama_barang: row.nama_barang,
                satuan: row.satuan,
                stok_awal: row.stok_awal,
                stok_masuk: row.stok_masuk,
                stok_keluar: row.stok_keluar,
                stok_akhir: row.stok_akhir,
                keterangan: row.keterangan,
            });
        }
    }

    ringkasan.mutasi_yatim = orphans.len();

    let urutan = |status: &str| match status {
        "bermasalah" => 0,
        "belum_ada_mutasi" => 1,
        _ => 2,
    };

    rows.sort_by(|a, b| {
        urutan(&a.status)
            .cmp(&urutan(&b.status))
            .then_with(|| a.kode_barang.cmp(&b.kode_barang))
    });
    orphans.sort_by(|a, b| a.timestamp.cmp(&b.timestamp).then_with(|| a.id.cmp(&b.id)));

    Ok(HasilAnalisis {
        rows,
        orphans,
        ringkasan,
    })
}

pub async fn index(Query(filters): Query<AuditFilters>) -> laravel::Result<Page> {
    let mut hasil = analisis().await?;

    if let Some(q) = filters.q.as_deref().map(str::trim).filter(|q| !q.is_empty()) {
        let q = q.to_lowercase();
        hasil.rows.retain(|row| {
            row.kode_barang.to_lowercase().contains(&q)
                || row.nama_barang.to_lowercase().contains(&q)
                || row.satuan.to_lowercase().contains(&q)
        });
        hasil.orphans.retain(|row| {
            row.kode_barang.to_lowercase().contains(&q)
                || row.nama_barang.to_lowercase().contains(&q)
                || row.satuan.to_lowercase().contains(&q)
        });
    }

    if let Some(status) = filters.status.as_deref().map(str::trim).filter(|s| !s.is_empty())
        && matches!(status, "bermasalah" | "sesuai" | "belum_ada_mutasi")
    {
        hasil.rows.retain(|row| row.status == status);
    }

    Ok(inertia::render(
        "AuditStok/Index",
        props! {
            rows => hasil.rows,
            orphans => hasil.orphans,
            ringkasan => hasil.ringkasan,
            filters,
        },
    ))
}

async fn perbaiki_daftar(mut vendor: BarangVendor, daftar: &mut [MutasiBarang]) -> laravel::Result<HasilPerbaikan> {
    let jumlah_mutasi = daftar.len();

    if jumlah_mutasi == 0 {
        return Ok(HasilPerbaikan {
            jumlah_mutasi: 0,
            baris_berubah: 0,
            stok_berubah: false,
        });
    }

    let mut berjalan = daftar[0].stok_awal;
    let mut baris_berubah = 0usize;

    for mutasi in daftar.iter_mut() {
        let stok_awal = berjalan;
        let stok_akhir = stok_awal + mutasi.stok_masuk - mutasi.stok_keluar;
        berjalan = stok_akhir;

        let angka_berubah = mutasi.stok_awal != stok_awal || mutasi.stok_akhir != stok_akhir;
        let teks_berubah = mutasi.nama_barang != vendor.nama_barang || mutasi.satuan != vendor.satuan;

        if angka_berubah || teks_berubah {
            laravel::model::update!(mutasi {
                stok_awal,
                stok_akhir,
                nama_barang: vendor.nama_barang.clone(),
                satuan: vendor.satuan.clone(),
            })
            .await?;
            baris_berubah += 1;
        }
    }

    let stok_berubah = vendor.stok != berjalan;
    if stok_berubah {
        laravel::model::update!(vendor { stok: berjalan }).await?;
    }

    Ok(HasilPerbaikan {
        jumlah_mutasi,
        baris_berubah,
        stok_berubah,
    })
}

pub async fn perbaiki(barang_vendor: BarangVendor) -> laravel::Result<Redirect> {
    let mut daftar = MutasiBarang::query()
        .filter(laravel::db::col("kode_barang").eq(barang_vendor.kode_barang.as_str()))
        .order_by("id")
        .get()
        .await?;

    let kode = barang_vendor.kode_barang.clone();
    let hasil = perbaiki_daftar(barang_vendor, &mut daftar).await?;

    if hasil.jumlah_mutasi == 0 {
        inertia::flash(
            "toast_error",
            format!("Belum ada mutasi untuk barang {kode}. Gunakan Koreksi Stok untuk menetapkan stok."),
        )?;
    } else if hasil.baris_berubah == 0 && !hasil.stok_berubah {
        inertia::flash("toast", format!("Data mutasi dan stok {kode} sudah konsisten."))?;
    } else {
        inertia::flash(
            "toast",
            format!("Data mutasi dan stok {kode} berhasil diperbaiki dan disinkronkan."),
        )?;
    }

    Ok(redirect!(index))
}

pub async fn perbaiki_semua() -> laravel::Result<Redirect> {
    let vendors = BarangVendor::query().order_by("kode_barang").get().await?;
    let mutasi = MutasiBarang::query().order_by("id").get().await?;

    let mut per_kode: HashMap<String, Vec<MutasiBarang>> = HashMap::new();
    for row in mutasi {
        per_kode.entry(row.kode_barang.clone()).or_default().push(row);
    }

    let mut diperbaiki = 0usize;

    for vendor in vendors {
        let Some(mut daftar) = per_kode.remove(&vendor.kode_barang) else {
            continue;
        };

        let hasil = perbaiki_daftar(vendor, &mut daftar).await?;
        if hasil.baris_berubah > 0 || hasil.stok_berubah {
            diperbaiki += 1;
        }
    }

    if diperbaiki == 0 {
        inertia::flash("toast", "Tidak ada data stok atau mutasi yang perlu diperbaiki.")?;
    } else {
        inertia::flash(
            "toast",
            format!("{diperbaiki} barang berhasil diperbaiki dan disinkronkan dengan mutasinya."),
        )?;
    }

    Ok(redirect!(index))
}

pub async fn koreksi(barang_vendor: BarangVendor, Valid(input): Valid<KoreksiStok>) -> laravel::Result<Redirect> {
    let selisih = input.stok_akhir - barang_vendor.stok;

    if selisih == 0 {
        inertia::flash(
            "toast_error",
            format!(
                "Stok {} sudah sama dengan angka yang dimasukkan.",
                barang_vendor.kode_barang
            ),
        )?;
        return Ok(redirect!(index));
    }

    let change = if selisih > 0 {
        stok::Change {
            kode_barang: barang_vendor.kode_barang,
            masuk: selisih,
            keluar: 0,
            keterangan: format!("Koreksi stok: {}", input.keterangan.trim()),
        }
    } else {
        stok::Change {
            kode_barang: barang_vendor.kode_barang,
            masuk: 0,
            keluar: -selisih,
            keterangan: format!("Koreksi stok: {}", input.keterangan.trim()),
        }
    };

    stok::apply(vec![change]).await?;

    inertia::flash("toast", "Koreksi stok berhasil dicatat sebagai mutasi baru.")?;

    Ok(redirect!(index))
}

pub async fn destroy_mutasi(mutasi_barang: MutasiBarang) -> laravel::Result<Redirect> {
    let masih_ada = BarangVendor::query()
        .filter(laravel::db::col("kode_barang").eq(mutasi_barang.kode_barang.as_str()))
        .first()
        .await?
        .is_some();

    if masih_ada {
        inertia::flash(
            "toast_error",
            "Mutasi ini masih terhubung dengan barang vendor dan tidak dapat dihapus dari audit.",
        )?;
    } else {
        mutasi_barang.delete().await?;
        inertia::flash("toast", "Mutasi yatim berhasil dihapus.")?;
    }

    Ok(redirect!(index))
}
