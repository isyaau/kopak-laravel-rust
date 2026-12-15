use app::models::{
    BarangPengadaan, BarangPermintaan, DetailPembelian, DetailPengiriman, DetailRetur, Divisi, Pembelian,
    PengirimanBarang, ReturBarang, Spk, SupplierPengadaan, User,
};
use laravel::model::create;
use laravel::prelude::*;
use laravel::testing::prelude::*;
use serde_json::json;

#[laravel::test]
async fn pengiriman_bulk_print_route_accepts_selected_ids(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    let pengiriman = create!(PengirimanBarang {
        no_permintaan: "NEMO-BULK".to_string(),
        tanggal: "2026-03-01".to_string(),
        no_sjn: "SJN-BULK/2026".to_string(),
        tanggal_kirim: "2026-03-02".to_string(),
        kepada: None,
        no_spk: None,
        tanggal_spk: None,
        divisi: None,
    })
    .await?;

    app.get(format!("/pengiriman/cetak?ids={}", pengiriman.id))
        .acting_as(&user)
        .await
        .assert_ok();

    Ok(())
}

#[laravel::test]
async fn tagihan_and_bakp_print_routes_load_period_data(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    let pengiriman = create!(PengirimanBarang {
        no_permintaan: "NEMO-TAGIHAN".to_string(),
        tanggal: "2026-12-10".to_string(),
        no_sjn: "SJN-TAGIHAN/2026".to_string(),
        tanggal_kirim: "2026-12-10".to_string(),
        kepada: None,
        no_spk: Some("SP/INKA/2026".to_string()),
        tanggal_spk: Some("2026-03-18".to_string()),
        divisi: None,
    })
    .await?;

    create!(DetailPengiriman {
        id_pengiriman: pengiriman.id,
        kode_barang_kontrak: "KTR-TAGIHAN".to_string(),
        kode_barang: "BV-TAGIHAN".to_string(),
        nama_barang: "Kertas A4".to_string(),
        satuan: "rim".to_string(),
        harga_vendor: 45000,
        harga_kontrak: 50000,
        qty_permintaan: 10,
        qty_kirim: 8,
        keterangan: None,
    })
    .await?;

    // Harga tagihan diambil dari master barang pengadaan, bukan snapshot SJN.
    create!(BarangPengadaan {
        kode_barang: "KTR-TAGIHAN".to_string(),
        id_kategori: 1,
        id_spk: None,
        jenis_barang: "Umum".to_string(),
        nama_barang: "Kertas A4".to_string(),
        satuan: "rim".to_string(),
        harga_kontrak: 70000,
        harga_max_pengadaan: 75000,
    })
    .await?;

    // Item tanpa baris master: harga diambil dari PO sebagai cadangan.
    let permintaan = BarangPermintaan::factory().create().await?;
    let supplier = SupplierPengadaan::factory().create().await?;
    let pembelian = create!(Pembelian {
        no_po: "PO-TAGIHAN/2026".to_string(),
        tanggal_po: "2026-12-01".to_string(),
        id_permintaan: permintaan.id,
        id_supplier: supplier.id,
        tanggal_kirim: None,
        skema_pembayaran: "Tunai".to_string(),
        ppn: 11,
        pakai_ppn: true,
        syarat_po: None,
        syarat_ketentuan: None,
    })
    .await?;

    create!(DetailPembelian {
        id_pembelian: pembelian.id,
        id_barang_kontrak: "BP-008".to_string(),
        id_barang: 1,
        nama_barang: "Papan Tulis".to_string(),
        id_supplier: supplier.id,
        harga_kontrak: 0,
        harga_vendor: 50000,
        qty_po: 1,
        keterangan: None,
    })
    .await?;

    create!(DetailPengiriman {
        id_pengiriman: pengiriman.id,
        kode_barang_kontrak: "BP-008".to_string(),
        kode_barang: "BV-008".to_string(),
        nama_barang: "Papan Tulis".to_string(),
        satuan: "lembar".to_string(),
        harga_vendor: 0,
        harga_kontrak: 0,
        qty_permintaan: 1,
        qty_kirim: 1,
        keterangan: None,
    })
    .await?;

    app.get("/pengiriman/tagihan").acting_as(&user).await.assert_ok();

    app.get("/pengiriman/tagihan/cetak?bulan=12&periode=1&tahun=2026")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Pengiriman/TagihanPrint")
        .equals("rekap.items.0.harga_kontrak", 70000)
        .equals("rekap.items.0.qty_kirim", 8)
        .equals("rekap.items.1.harga_kontrak", 50000)
        .equals("rekap.total", 610000);

    app.get("/pengiriman/bakp/cetak?bulan=12&periode=1&tahun=2026&nomor=001&no_sp_po=SP%2FINKA%2F2026")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Pengiriman/BakpPrint")
        .equals("rekap.total", 610000)
        .equals("bakp.mulai", "2026-12-10")
        .equals("bakp.selesai", "2026-12-10");

    Ok(())
}

#[laravel::test]
async fn tagihan_and_bakp_can_limit_to_selected_pengiriman(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    let pertama = create!(PengirimanBarang {
        no_permintaan: "NEMO-SEL-A".to_string(),
        tanggal: "2027-01-04".to_string(),
        no_sjn: "SJN-SEL-A/2027".to_string(),
        tanggal_kirim: "2027-01-05".to_string(),
        kepada: None,
        no_spk: None,
        tanggal_spk: None,
        divisi: None,
    })
    .await?;
    create!(DetailPengiriman {
        id_pengiriman: pertama.id,
        kode_barang_kontrak: "KTR-SEL-A".to_string(),
        kode_barang: "BV-SEL-A".to_string(),
        nama_barang: "Barang Pilihan A".to_string(),
        satuan: "buah".to_string(),
        harga_vendor: 8000,
        harga_kontrak: 10000,
        qty_permintaan: 2,
        qty_kirim: 2,
        keterangan: None,
    })
    .await?;

    let kedua = create!(PengirimanBarang {
        no_permintaan: "NEMO-SEL-B".to_string(),
        tanggal: "2027-01-19".to_string(),
        no_sjn: "SJN-SEL-B/2027".to_string(),
        tanggal_kirim: "2027-01-20".to_string(),
        kepada: None,
        no_spk: None,
        tanggal_spk: None,
        divisi: None,
    })
    .await?;
    create!(DetailPengiriman {
        id_pengiriman: kedua.id,
        kode_barang_kontrak: "KTR-SEL-B".to_string(),
        kode_barang: "BV-SEL-B".to_string(),
        nama_barang: "Barang Pilihan B".to_string(),
        satuan: "buah".to_string(),
        harga_vendor: 15000,
        harga_kontrak: 20000,
        qty_permintaan: 1,
        qty_kirim: 1,
        keterangan: None,
    })
    .await?;

    // Satu bulan penuh mengambil semua SJN pada bulan tersebut.
    app.get("/pengiriman/tagihan/cetak?bulan=1&periode=3&tahun=2027")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Pengiriman/TagihanPrint")
        .equals("rekap.jumlah_sjn", 2)
        .equals("rekap.terpilih", false)
        .equals("rekap.total", 40000);

    // Memilih SJN tertentu hanya menghitung pengiriman itu.
    app.get(format!(
        "/pengiriman/tagihan/cetak?bulan=1&periode=3&tahun=2027&ids={}",
        kedua.id
    ))
    .acting_as(&user)
    .await
    .assert_inertia()
    .component("Pengiriman/TagihanPrint")
    .equals("rekap.jumlah_sjn", 1)
    .equals("rekap.terpilih", true)
    .equals("rekap.total", 20000);

    app.get(format!(
        "/pengiriman/bakp/cetak?bulan=1&periode=3&tahun=2027&ids={}&nomor=001",
        kedua.id
    ))
    .acting_as(&user)
    .await
    .assert_inertia()
    .component("Pengiriman/BakpPrint")
    .equals("rekap.jumlah_sjn", 1)
    .equals("rekap.total", 20000)
    .equals("bakp.mulai", "2027-01-20")
    .equals("bakp.selesai", "2027-01-20");

    Ok(())
}

#[laravel::test]
async fn pengiriman_stores_its_items(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/pengiriman")
        .acting_as(&user)
        .json(json!({
            "pengiriman": {
                "no_permintaan": "NEMO-TEST",
                "tanggal": "2026-03-01",
                "no_sjn": "SJN-TEST",
                "tanggal_kirim": "2026-03-02"
            },
            "items": [{
                "kode_barang_kontrak": "KTR-TEST",
                "kode_barang": "BV-TEST",
                "nama_barang": "Barang Uji",
                "satuan": "buah",
                "harga_vendor": 1000,
                "harga_kontrak": 1200,
                "qty_permintaan": 5,
                "qty_kirim": 4,
                "keterangan": "uji"
            }]
        }))
        .await
        .assert_redirect();

    let pengiriman = PengirimanBarang::query()
        .filter(laravel::db::col("no_permintaan").eq("NEMO-TEST"))
        .first()
        .await?
        .expect("pengiriman tersimpan");

    assert!(pengiriman.no_sjn.starts_with("SJN-"));
    assert!(pengiriman.no_sjn.ends_with("/ATK/P1/KOPINKA/III/2026"));
    assert_eq!(pengiriman.kepada, None);
    assert_eq!(pengiriman.no_spk, None);
    assert_eq!(pengiriman.tanggal_spk, None);
    assert_eq!(pengiriman.divisi, None);

    let detail = DetailPengiriman::query()
        .filter(laravel::db::col("id_pengiriman").eq(pengiriman.id))
        .get()
        .await?;

    assert_eq!(detail.len(), 1);
    assert_eq!(detail[0].nama_barang, "Barang Uji");
    assert_eq!(detail[0].qty_kirim, 4);

    Ok(())
}

#[laravel::test]
async fn pengiriman_fills_surat_details_from_relations(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    let divisi = create!(Divisi {
        nama_divisi: "Divisi Welding".to_string(),
        instansi: Some("PT INKA".to_string()),
    })
    .await?;

    create!(BarangPermintaan {
        nomor_nemo: "NEMO-INSTANSI".to_string(),
        tanggal: "2026-03-01".to_string(),
        tanggal_penyelesaian: None,
        id_divisi: divisi.id,
    })
    .await?;

    let spk = create!(Spk {
        no_spk: "SPK-WELDING/2026".to_string(),
        tanggal_spk: "2026-02-20".to_string(),
        nama: "SPK Pengadaan".to_string(),
    })
    .await?;

    create!(BarangPengadaan {
        kode_barang: "BP-TEST".to_string(),
        id_kategori: 1,
        id_spk: Some(spk.id),
        jenis_barang: "Umum".to_string(),
        nama_barang: "Barang Uji".to_string(),
        satuan: "buah".to_string(),
        harga_kontrak: 0,
        harga_max_pengadaan: 0,
    })
    .await?;

    app.post("/pengiriman")
        .acting_as(&user)
        .json(json!({
            "pengiriman": {
                "no_permintaan": "NEMO-INSTANSI",
                "tanggal": "2026-03-05",
                "no_sjn": "SJN-INSTANSI",
                "tanggal_kirim": "2026-03-06"
            },
            "items": [{
                "kode_barang_kontrak": "KTR-TEST",
                "kode_barang": "BV-TEST",
                "nama_barang": "Barang Uji",
                "satuan": "buah",
                "harga_vendor": 1000,
                "harga_kontrak": 1200,
                "qty_permintaan": 5,
                "qty_kirim": 5,
                "keterangan": null
            }]
        }))
        .await
        .assert_redirect();

    let pengiriman = PengirimanBarang::query()
        .filter(laravel::db::col("no_permintaan").eq("NEMO-INSTANSI"))
        .first()
        .await?
        .expect("pengiriman tersimpan");

    assert_eq!(pengiriman.divisi.as_deref(), Some("Divisi Welding"));
    assert_eq!(pengiriman.kepada.as_deref(), Some("PT INKA"));
    assert_eq!(pengiriman.no_spk.as_deref(), Some("SPK-WELDING/2026"));
    assert_eq!(pengiriman.tanggal_spk.as_deref(), Some("2026-02-20"));

    Ok(())
}

#[laravel::test]
async fn retur_stores_its_items(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/retur")
        .acting_as(&user)
        .json(json!({
            "retur": {
                "no_permintaan": "NEMO-TEST",
                "tanggal": "2026-03-03",
                "no_retur": "RET-TEST",
                "tanggal_ambil": "2026-03-04"
            },
            "items": [{
                "kode_barang_kontrak": "KTR-TEST",
                "kode_barang": "BV-TEST",
                "nama_barang": "Barang Uji",
                "satuan": "buah",
                "harga_kontrak": 1200,
                "qty_retur": 2
            }]
        }))
        .await
        .assert_redirect();

    let retur = ReturBarang::query()
        .filter(laravel::db::col("no_retur").eq("RET-TEST"))
        .first()
        .await?
        .expect("retur tersimpan");

    let detail = DetailRetur::query()
        .filter(laravel::db::col("id_retur").eq(retur.id))
        .get()
        .await?;

    assert_eq!(detail.len(), 1);
    assert_eq!(detail[0].qty_retur, 2);

    Ok(())
}

#[laravel::test]
async fn updating_pengiriman_replaces_its_items(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    let pengiriman = create!(PengirimanBarang {
        no_permintaan: "NEMO-OLD",
        tanggal: "2026-01-01",
        no_sjn: "SJN-OLD",
        tanggal_kirim: "2026-01-02",
    })
    .await?;

    create!(DetailPengiriman {
        id_pengiriman: pengiriman.id,
        kode_barang_kontrak: "KTR-OLD",
        kode_barang: "BV-OLD",
        nama_barang: "Barang Lama",
        satuan: "buah",
        harga_vendor: 1,
        harga_kontrak: 1,
        qty_permintaan: 1,
        qty_kirim: 1,
        keterangan: None,
    })
    .await?;

    app.put(format!("/pengiriman/{}", pengiriman.id))
        .acting_as(&user)
        .json(json!({
            "pengiriman": {
                "no_permintaan": "NEMO-NEW",
                "tanggal": "2026-04-01",
                "no_sjn": "SJN-NEW",
                "tanggal_kirim": "2026-04-02"
            },
            "items": [{
                "kode_barang_kontrak": "KTR-NEW",
                "kode_barang": "BV-NEW",
                "nama_barang": "Barang Baru",
                "satuan": "rim",
                "harga_vendor": 2000,
                "harga_kontrak": 2500,
                "qty_permintaan": 9,
                "qty_kirim": 8,
                "keterangan": null
            }]
        }))
        .await
        .assert_redirect();

    let detail = DetailPengiriman::query()
        .filter(laravel::db::col("id_pengiriman").eq(pengiriman.id))
        .get()
        .await?;

    assert_eq!(detail.len(), 1);
    assert_eq!(detail[0].nama_barang, "Barang Baru");
    assert_eq!(detail[0].qty_kirim, 8);

    Ok(())
}
