use laravel::db::seeder;
use laravel::model::{create, update};

use crate::models::{
    BarangPengadaan, BarangPermintaan, BarangVendor, DetailBarangPermintaan, DetailPembelian, DetailPengiriman,
    DetailRetur, Divisi, Kategori, MutasiBarang, Pembelian, PengirimanBarang, ReturBarang, Settings, Spk,
    SupplierPengadaan, SyaratPo, UserPengadaan,
};

#[seeder]
pub async fn sistem_pengadaan() -> laravel::Result<()> {
    // Divisi
    if Divisi::query().count().await? == 0 {
        for nama in [
            "Divisi Umum",
            "Divisi Keuangan",
            "Divisi Sumber Daya Manusia",
            "Divisi Operasional",
            "Divisi Pemasaran",
        ] {
            create!(Divisi {
                nama_divisi: nama.to_string(),
                instansi: Some("PT INKA".to_string()),
            })
            .await?;
        }
    }

    // Kategori
    if Kategori::query().count().await? == 0 {
        for (kode, nama) in [
            ("KAT-001", "Kertas & Stationery"),
            ("KAT-002", "Alat Tulis"),
            ("KAT-003", "Peralatan Kantor"),
            ("KAT-004", "Perabot Kantor"),
            ("KAT-005", "ATK Elektronik"),
        ] {
            create!(Kategori {
                kode_kategori: kode.to_string(),
                nama_kategori: nama.to_string(),
            })
            .await?;
        }
    }

    // Supplier
    if SupplierPengadaan::query().count().await? == 0 {
        for (nama, perusahaan, alamat, telepon) in [
            (
                "PT Sumber Alat",
                "PT Sumber Alat Nusantara",
                "Jl. Merdeka No. 1 Madiun",
                "081234567890",
            ),
            (
                "CV Maju Jaya",
                "CV Maju Jaya Abadi",
                "Jl. Raya No. 45 Madiun",
                "081298765432",
            ),
            (
                "UD Berkah Abadi",
                "UD Berkah Abadi",
                "Jl. Pahlawan No. 78 Madiun",
                "081211223344",
            ),
        ] {
            create!(SupplierPengadaan {
                nama_supplier: nama.to_string(),
                nama_perusahaan: perusahaan.to_string(),
                alamat: alamat.to_string(),
                telepon: telepon.to_string(),
            })
            .await?;
        }
    }

    // SPK
    if Spk::query().count().await? == 0 {
        for (no, tanggal, nama) in [
            ("SPK-001/2026", "2026-01-05", "Pengadaan ATK Semester 1"),
            ("SPK-002/2026", "2026-04-05", "Pengadaan Perabot Kantor"),
        ] {
            create!(Spk {
                no_spk: no.to_string(),
                tanggal_spk: tanggal.to_string(),
                nama: nama.to_string(),
            })
            .await?;
        }
    }

    // Barang Vendor
    if BarangVendor::query().count().await? == 0 {
        for (index, (kode, nama, satuan)) in [
            ("BV-001", "Kertas A4 70gsm", "rim"),
            ("BV-002", "Pulpen Stabilo", "buah"),
            ("BV-003", "Spidol Whiteboard", "buah"),
            ("BV-004", "Buku Tulis 200 lembar", "pisi"),
            ("BV-005", "Stapler Besar", "buah"),
            ("BV-006", "Map Kancing", "buah"),
            ("BV-007", "Lem Kertas", "buah"),
            ("BV-008", "Papan Tulis", "lembar"),
        ]
        .into_iter()
        .enumerate()
        {
            create!(BarangVendor {
                kode_barang: kode.to_string(),
                kode_barang_kontrak: Some(format!("BP-{:03}", index + 1)),
                nama_barang: nama.to_string(),
                satuan: satuan.to_string(),
                stok: 0,
                status_barang: "Utama".to_string(),
                keterangan: None,
            })
            .await?;
        }
    }

    // Barang Pengadaan
    if BarangPengadaan::query().count().await? == 0 {
        let kategori_ids: Vec<u64> = Kategori::query()
            .order_by("kode_kategori")
            .get()
            .await?
            .into_iter()
            .map(|kategori| kategori.id)
            .collect();

        let spk_ids: Vec<u64> = Spk::query()
            .order_by("no_spk")
            .get()
            .await?
            .into_iter()
            .map(|spk| spk.id)
            .collect();

        for (index, (kode, nama, satuan, hk, hmp)) in [
            ("BP-001", "Kertas A4 70gsm", "rim", 50000, 60000),
            ("BP-002", "Pulpen Stabilo", "buah", 8000, 10000),
            ("BP-003", "Spidol Whiteboard", "buah", 25000, 30000),
            ("BP-004", "Buku Tulis 200", "pisi", 15000, 20000),
            ("BP-005", "Stapler Besar", "buah", 75000, 90000),
            ("BP-006", "Map Kancing", "buah", 18000, 22000),
            ("BP-007", "Lem Kertas", "buah", 12000, 15000),
            ("BP-008", "Papan Tulis", "lembar", 350000, 400000),
        ]
        .into_iter()
        .enumerate()
        {
            // Kertas & Stationery, Alat Tulis, Peralatan Kantor, Perabot Kantor.
            let kategori_slot = [0usize, 1, 1, 0, 2, 2, 2, 3][index];
            // SPK-001 untuk barang ATK, SPK-002 untuk perabot kantor.
            let spk_slot = if index < 7 { 0usize } else { 1 };

            create!(BarangPengadaan {
                kode_barang: kode.to_string(),
                id_kategori: kategori_ids.get(kategori_slot).copied().unwrap_or(0),
                id_spk: spk_ids.get(spk_slot).copied(),
                jenis_barang: "ATK".to_string(),
                nama_barang: nama.to_string(),
                satuan: satuan.to_string(),
                harga_kontrak: hk,
                harga_max_pengadaan: hmp,
            })
            .await?;
        }
    }

    // User
    if UserPengadaan::query().count().await? == 0 {
        for (username, password, nama, role) in [
            ("admin", "admin123", "Administrator", "admin"),
            ("pengadaan", "pengadaan123", "Staff Pengadaan", "staff"),
            ("finance", "finance123", "Staff Keuangan", "finance"),
        ] {
            create!(UserPengadaan {
                username: username.to_string(),
                password: password.to_string(),
                nama: nama.to_string(),
                role: role.to_string(),
            })
            .await?;
        }
    }

    // Syarat PO
    if SyaratPo::query().count().await? == 0 {
        for (urut, teks) in [
            (1, "Harga sudah termasuk PPN dan biaya pengiriman."),
            (2, "Barang dikirim paling lambat 14 hari kerja setelah PO diterima."),
            (3, "Pembayaran dilakukan setelah barang diterima dan diperiksa."),
        ] {
            create!(SyaratPo {
                urut,
                teks: teks.to_string(),
                aktif: true,
            })
            .await?;
        }
    }

    // Settings
    if Settings::query().count().await? == 0 {
        for (key, value) in [
            ("nama_instansi", "Koperasi Kopin"),
            ("alamat", "Jl. Pahlawan No. 1 Madiun"),
            ("telepon", "0351-123456"),
        ] {
            create!(Settings {
                key: key.to_string(),
                value: value.to_string(),
            })
            .await?;
        }
    }

    let divisi = Divisi::query().first().await?.expect("divisi");
    let supplier = SupplierPengadaan::query().first().await?.expect("supplier");
    let barang = BarangVendor::query().first().await?.expect("barang");
    let barang_pengadaan = BarangPengadaan::query().first().await?.expect("barang pengadaan");

    // Permintaan + detail
    if BarangPermintaan::query().count().await? == 0 {
        let permintaan = create!(BarangPermintaan {
            nomor_nemo: "NEMO-001/2026".to_string(),
            tanggal: "2026-01-10".to_string(),
            tanggal_penyelesaian: None,
            id_divisi: divisi.id,
        })
        .await?;

        create!(DetailBarangPermintaan {
            id_permintaan: permintaan.id,
            kode_barang: barang_pengadaan.kode_barang.clone(),
            nama_barang: barang_pengadaan.nama_barang.clone(),
            satuan: barang_pengadaan.satuan.clone(),
            qty: 50,
            keterangan: None,
        })
        .await?;

        // Pembelian + detail
        let pembelian = create!(Pembelian {
            no_po: "PO-001/2026".to_string(),
            tanggal_po: "2026-01-15".to_string(),
            id_permintaan: permintaan.id,
            id_supplier: supplier.id,
            tanggal_kirim: Some("2026-01-25".to_string()),
            skema_pembayaran: "Tunai".to_string(),
            ppn: 11,
            pakai_ppn: true,
            syarat_po: None,
            syarat_ketentuan: Some(
                serde_json::json!([
                    "Harga sudah termasuk PPN 11%",
                    "Jadwal Pengiriman : 2026-01-25",
                    "Pembayaran : Tunai"
                ])
                .to_string(),
            ),
        })
        .await?;

        create!(DetailPembelian {
            id_pembelian: pembelian.id,
            id_barang_kontrak: barang_pengadaan.kode_barang.clone(),
            id_barang: barang.id,
            nama_barang: barang.nama_barang.clone(),
            id_supplier: supplier.id,
            harga_kontrak: 50000,
            harga_vendor: 48000,
            qty_po: 50,
            keterangan: None,
        })
        .await?;

        // Pengiriman + detail
        // No. SPK/PO & tanggal diambil dari SPK milik barang pengadaan yang dikirim,
        // sedangkan divisi diambil dari permintaan barang.
        let spk = spk_for_barang(&barang.nama_barang).await?;

        let no_spk = spk
            .as_ref()
            .map(|spk| spk.no_spk.clone())
            .unwrap_or_else(|| pembelian.no_po.clone());
        let tanggal_spk = spk
            .as_ref()
            .map(|spk| spk.tanggal_spk.clone())
            .unwrap_or_else(|| pembelian.tanggal_po.clone());

        let pengiriman = create!(PengirimanBarang {
            no_permintaan: permintaan.nomor_nemo.clone(),
            tanggal: "2026-01-24".to_string(),
            no_sjn: "SJN-001/2026".to_string(),
            tanggal_kirim: "2026-01-25".to_string(),
            kepada: Some("PT INKA".to_string()),
            no_spk: Some(no_spk),
            tanggal_spk: Some(tanggal_spk),
            divisi: Some(divisi.nama_divisi.clone()),
        })
        .await?;

        create!(DetailPengiriman {
            id_pengiriman: pengiriman.id,
            kode_barang_kontrak: "KTR-001".to_string(),
            kode_barang: barang.kode_barang.clone(),
            nama_barang: barang.nama_barang.clone(),
            satuan: barang.satuan.clone(),
            harga_vendor: 48000,
            harga_kontrak: 50000,
            qty_permintaan: 50,
            qty_kirim: 50,
            keterangan: None,
        })
        .await?;

        // Retur + detail
        let retur = create!(ReturBarang {
            no_permintaan: permintaan.nomor_nemo.clone(),
            tanggal: "2026-02-01".to_string(),
            no_retur: "RET-001/2026".to_string(),
            tanggal_ambil: "2026-02-03".to_string(),
        })
        .await?;

        create!(DetailRetur {
            id_retur: retur.id,
            kode_barang_kontrak: "KTR-001".to_string(),
            kode_barang: barang.kode_barang.clone(),
            nama_barang: barang.nama_barang.clone(),
            satuan: barang.satuan.clone(),
            harga_kontrak: 50000,
            qty_retur: 2,
        })
        .await?;

        // Mutasi barang
        if MutasiBarang::query().count().await? == 0 {
            create!(MutasiBarang {
                timestamp: laravel::now(),
                kode_barang: barang.kode_barang.clone(),
                nama_barang: barang.nama_barang.clone(),
                satuan: barang.satuan.clone(),
                stok_awal: 0,
                stok_masuk: 50,
                stok_keluar: 0,
                stok_akhir: 50,
                keterangan: Some("Penerimaan barang dari PO-001/2026".to_string()),
            })
            .await?;
        }
    }

    backfill_divisi_instansi().await?;
    backfill_spk_barang_pengadaan().await?;
    backfill_surat_jalan().await?;

    Ok(())
}

/// Isi instansi untuk divisi bawaan yang dibuat sebelum kolom instansi ada.
async fn backfill_divisi_instansi() -> laravel::Result<()> {
    for mut divisi in Divisi::query().get().await? {
        if divisi.instansi.is_some() {
            continue;
        }

        update!(divisi {
            instansi: Some("PT INKA".to_string())
        })
        .await?;
    }

    Ok(())
}

/// Tautkan barang pengadaan lama (yang belum punya SPK) ke SPK sesuai kategorinya.
async fn backfill_spk_barang_pengadaan() -> laravel::Result<()> {
    let spk_atk = Spk::query()
        .filter(laravel::db::col("no_spk").eq("SPK-001/2026"))
        .first()
        .await?;
    let spk_perabot = Spk::query()
        .filter(laravel::db::col("no_spk").eq("SPK-002/2026"))
        .first()
        .await?;

    let Some((spk_atk, spk_perabot)) = spk_atk.zip(spk_perabot) else {
        return Ok(());
    };

    let perabot = Kategori::query()
        .filter(laravel::db::col("nama_kategori").eq("Perabot Kantor"))
        .first()
        .await?;

    for mut barang in BarangPengadaan::query().get().await? {
        if barang.id_spk.is_some() {
            continue;
        }

        let id_spk = if Some(barang.id_kategori) == perabot.as_ref().map(|kategori| kategori.id) {
            spk_perabot.id
        } else {
            spk_atk.id
        };

        update!(barang { id_spk: Some(id_spk) }).await?;
    }

    Ok(())
}

/// SPK yang menaungi sebuah barang pengadaan, dicari lewat nama barang.
async fn spk_for_barang(nama_barang: &str) -> laravel::Result<Option<Spk>> {
    let barang_pengadaan = BarangPengadaan::query()
        .filter(laravel::db::col("nama_barang").eq(nama_barang))
        .first()
        .await?;

    let Some(id_spk) = barang_pengadaan.and_then(|barang| barang.id_spk) else {
        return Ok(None);
    };

    Spk::query().filter(laravel::db::col("id").eq(id_spk)).first().await
}

/// Lengkapi No. SPK/PO, tanggal SPK/PO, dan divisi pada surat jalan yang dibuat
/// sebelum kolom relasi tersebut ada.
async fn backfill_surat_jalan() -> laravel::Result<()> {
    for mut pengiriman in PengirimanBarang::query().get().await? {
        if pengiriman.no_spk.is_some() && pengiriman.divisi.is_some() {
            continue;
        }

        let detail = DetailPengiriman::query()
            .filter(laravel::db::col("id_pengiriman").eq(pengiriman.id))
            .first()
            .await?;

        let spk = match detail.as_ref() {
            Some(detail) => spk_for_barang(&detail.nama_barang).await?,
            None => None,
        };

        let permintaan = BarangPermintaan::query()
            .filter(laravel::db::col("nomor_nemo").eq(pengiriman.no_permintaan.clone()))
            .first()
            .await?;

        let nama_divisi = match permintaan.as_ref() {
            Some(permintaan) => Divisi::query()
                .filter(laravel::db::col("id").eq(permintaan.id_divisi))
                .first()
                .await?
                .map(|divisi| divisi.nama_divisi),
            None => None,
        };

        let no_spk = pengiriman
            .no_spk
            .clone()
            .or_else(|| spk.as_ref().map(|spk| spk.no_spk.clone()));
        let tanggal_spk = pengiriman
            .tanggal_spk
            .clone()
            .or_else(|| spk.as_ref().map(|spk| spk.tanggal_spk.clone()));
        let divisi = pengiriman.divisi.clone().or(nama_divisi);

        if no_spk.is_none() && tanggal_spk.is_none() && divisi.is_none() {
            continue;
        }

        update!(pengiriman {
            no_spk,
            tanggal_spk,
            divisi,
        })
        .await?;
    }

    Ok(())
}
