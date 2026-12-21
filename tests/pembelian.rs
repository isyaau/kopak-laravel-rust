use app::models::{
    BarangPengadaan, BarangPermintaan, BarangVendor, DetailBarangPermintaan, DetailPembelian, Divisi, Pembelian,
    SupplierPengadaan, User,
};
use laravel::model::create;
use laravel::prelude::*;
use laravel::testing::prelude::*;
use serde_json::json;

async fn buat_pengadaan(kode: &str, nama: &str, harga: i64) -> laravel::Result<BarangPengadaan> {
    create!(BarangPengadaan {
        kode_barang: kode.to_string(),
        id_kategori: 1,
        id_spk: None,
        jenis_barang: "Umum".to_string(),
        nama_barang: nama.to_string(),
        satuan: "buah".to_string(),
        harga_kontrak: harga,
        harga_max_pengadaan: harga,
    })
    .await
}

async fn buat_vendor(kode: &str, kontrak: Option<&str>, nama: &str, status: &str) -> laravel::Result<BarangVendor> {
    create!(BarangVendor {
        kode_barang: kode.to_string(),
        kode_barang_kontrak: kontrak.map(str::to_string),
        nama_barang: nama.to_string(),
        satuan: "buah".to_string(),
        stok: 0,
        status_barang: status.to_string(),
        keterangan: None,
    })
    .await
}

#[laravel::test]
async fn multi_vendor_purchase_splits_into_one_po_per_vendor(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let permintaan = BarangPermintaan::factory().create().await?;
    buat_pengadaan("KTR-A", "Barang Pengadaan A", 1000).await?;
    buat_pengadaan("KTR-B", "Barang Pengadaan B", 2000).await?;
    let barang_a = buat_vendor("BV-A", Some("KTR-A"), "Barang Vendor A", "Utama").await?;
    let barang_b = buat_vendor("BV-B", Some("KTR-B"), "Barang Vendor B", "Utama").await?;
    let supplier_a = SupplierPengadaan::factory().create().await?;
    let supplier_b = SupplierPengadaan::factory().create().await?;

    app.post("/pembelian")
        .acting_as(&user)
        .json(json!({
            "pembelian": {
                "tanggal_po": "2026-05-01",
                "id_permintaan": permintaan.id,
                "id_supplier": 0,
                "tanggal_kirim": null,
                "skema_pembayaran": "Tunai",
                "ppn": 0,
                "pakai_ppn": false,
                "syarat_po": null,
                "syarat_ketentuan": ["Harga sudah termasuk PPN 11%", "Pembayaran : Tunai"]
            },
            "items": [
                {
                    "id_barang_kontrak": "KTR-A",
                    "id_barang": barang_a.id,
                    "nama_barang": "Nama bebas",
                    "id_supplier": supplier_a.id,
                    "harga_kontrak": 1,
                    "harga_vendor": 900,
                    "qty_po": 2,
                    "keterangan": null
                },
                {
                    "id_barang_kontrak": "KTR-B",
                    "id_barang": barang_b.id,
                    "nama_barang": "Nama bebas",
                    "id_supplier": supplier_b.id,
                    "harga_kontrak": 2,
                    "harga_vendor": 1800,
                    "qty_po": 3,
                    "keterangan": null
                }
            ]
        }))
        .await
        .assert_redirect();

    let po_a = Pembelian::query()
        .filter(laravel::db::col("id_supplier").eq(supplier_a.id))
        .first()
        .await?
        .expect("PO vendor pertama dibuat");
    let po_b = Pembelian::query()
        .filter(laravel::db::col("id_supplier").eq(supplier_b.id))
        .first()
        .await?
        .expect("PO vendor kedua dibuat");

    assert!(po_a.no_po.starts_with("PO-"));
    assert!(po_a.no_po.ends_with("/ATK/P1/KOPINKA/V/2026"));
    assert!(po_b.no_po.starts_with("PO-"));
    assert!(po_b.no_po.ends_with("/ATK/P1/KOPINKA/V/2026"));
    assert_ne!(po_a.no_po, po_b.no_po);
    assert_eq!(po_a.id_supplier, supplier_a.id);
    assert_eq!(po_b.id_supplier, supplier_b.id);
    assert_eq!(
        po_a.syarat_ketentuan.as_deref(),
        Some(r#"["Harga sudah termasuk PPN 11%","Pembayaran : Tunai"]"#)
    );
    assert_eq!(po_b.syarat_ketentuan, po_a.syarat_ketentuan);

    let items_a = DetailPembelian::query()
        .filter(laravel::db::col("id_pembelian").eq(po_a.id))
        .get()
        .await?;
    let items_b = DetailPembelian::query()
        .filter(laravel::db::col("id_pembelian").eq(po_b.id))
        .get()
        .await?;

    assert_eq!(items_a.len(), 1);
    assert_eq!(items_a[0].nama_barang, "Barang Vendor A");
    assert_eq!(items_a[0].harga_kontrak, 1000);
    assert_eq!(items_b.len(), 1);
    assert_eq!(items_b[0].nama_barang, "Barang Vendor B");
    assert_eq!(items_b[0].harga_kontrak, 2000);

    Ok(())
}

#[laravel::test]
async fn pembelian_rejects_item_without_utama_vendor(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let permintaan = BarangPermintaan::factory().create().await?;
    buat_pengadaan("KTR-C", "Barang Pengadaan C", 1000).await?;
    let alternatif = buat_vendor("BV-C", Some("KTR-C"), "Vendor Alternatif", "Alternatif").await?;
    let supplier = SupplierPengadaan::factory().create().await?;

    app.post("/pembelian")
        .acting_as(&user)
        .json(json!({
            "pembelian": {
                "tanggal_po": "2026-05-01",
                "id_permintaan": permintaan.id,
                "id_supplier": supplier.id,
                "tanggal_kirim": null,
                "skema_pembayaran": "Tunai",
                "ppn": 0,
                "pakai_ppn": false,
                "syarat_po": null,
                "syarat_ketentuan": []
            },
            "items": [
                {
                    "id_barang_kontrak": "KTR-C",
                    "id_barang": alternatif.id,
                    "nama_barang": "Vendor Alternatif",
                    "id_supplier": supplier.id,
                    "harga_kontrak": 1000,
                    "harga_vendor": 900,
                    "qty_po": 2,
                    "keterangan": null
                }
            ]
        }))
        .await
        .assert_unprocessable();

    assert_eq!(Pembelian::query().count().await?, 0);

    Ok(())
}

#[laravel::test]
async fn quick_add_vendor_utama_links_to_pengadaan_and_blocks_duplicate(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    buat_pengadaan("KTR-D", "Barang Pengadaan D", 1500).await?;

    let payload = json!({
        "kode_barang_kontrak": "KTR-D",
        "nama_barang": "Vendor D",
        "satuan": "buah",
        "stok": 5,
        "keterangan": "Ditambahkan dari pembelian"
    });

    app.post("/barang-vendor/cepat")
        .acting_as(&user)
        .from("/pembelian/create")
        .json(payload.clone())
        .await
        .assert_redirect_back();

    let vendor = BarangVendor::query()
        .filter(laravel::db::col("kode_barang_kontrak").eq("KTR-D"))
        .first()
        .await?
        .expect("vendor utama dibuat");
    assert_eq!(vendor.status_barang, "Utama");
    assert_eq!(vendor.stok, 5);

    app.post("/barang-vendor/cepat")
        .acting_as(&user)
        .from("/pembelian/create")
        .json(payload)
        .await
        .assert_unprocessable();

    app.post("/barang-vendor/cepat")
        .acting_as(&user)
        .from("/pembelian/create")
        .json(json!({
            "kode_barang_kontrak": "KTR-D",
            "nama_barang": "Vendor D Alternatif",
            "satuan": "buah",
            "stok": 2,
            "status_barang": "Alternatif",
            "keterangan": null
        }))
        .await
        .assert_redirect_back();

    app.post("/barang-vendor/cepat")
        .acting_as(&user)
        .from("/pembelian/create")
        .json(json!({
            "kode_barang_kontrak": "KTR-D",
            "nama_barang": "Vendor D Varian",
            "satuan": "buah",
            "stok": 1,
            "status_barang": "Varian",
            "keterangan": null
        }))
        .await
        .assert_redirect_back();

    let alternatif = BarangVendor::query()
        .filter(laravel::db::col("kode_barang_kontrak").eq("KTR-D"))
        .filter(laravel::db::col("status_barang").eq("Alternatif"))
        .first()
        .await?
        .expect("vendor alternatif dibuat");
    assert_eq!(alternatif.nama_barang, "Vendor D Alternatif");

    let varian = BarangVendor::query()
        .filter(laravel::db::col("kode_barang_kontrak").eq("KTR-D"))
        .filter(laravel::db::col("status_barang").eq("Varian"))
        .first()
        .await?
        .expect("vendor varian dibuat");
    assert_eq!(varian.nama_barang, "Vendor D Varian");

    Ok(())
}

#[laravel::test]
async fn barang_vendor_create_rejects_unknown_pengadaan(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/barang-vendor")
        .acting_as(&user)
        .from("/barang-vendor/create")
        .json(json!({
            "kode_barang_kontrak": "TIDAK-ADA",
            "nama_barang": "Barang",
            "satuan": "buah",
            "stok": 0,
            "status_barang": "Utama",
            "keterangan": null
        }))
        .await
        .assert_unprocessable();

    Ok(())
}

#[laravel::test]
async fn permintaan_items_use_barang_pengadaan(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let divisi = Divisi::factory().create().await?;
    buat_pengadaan("KTR-P", "Kertas Pengadaan", 5000).await?;

    app.post("/permintaan")
        .acting_as(&user)
        .json(json!({
            "permintaan": {
                "tanggal": "2026-05-01",
                "tanggal_penyelesaian": null,
                "id_divisi": divisi.id
            },
            "items": [
                {
                    "kode_barang": "KTR-P",
                    "nama_barang": "Nama dari vendor seharusnya diabaikan",
                    "satuan": "rim",
                    "qty": 10,
                    "keterangan": "Untuk rapat"
                }
            ]
        }))
        .await
        .assert_redirect();

    let detail = DetailBarangPermintaan::query()
        .filter(laravel::db::col("kode_barang").eq("KTR-P"))
        .first()
        .await?
        .expect("detail permintaan dibuat");
    assert_eq!(detail.nama_barang, "Kertas Pengadaan");
    assert_eq!(detail.satuan, "buah");
    assert_eq!(detail.qty, 10);

    app.post("/permintaan")
        .acting_as(&user)
        .from("/permintaan/create")
        .json(json!({
            "permintaan": {
                "tanggal": "2026-05-02",
                "tanggal_penyelesaian": null,
                "id_divisi": divisi.id
            },
            "items": [
                {
                    "kode_barang": "TIDAK-ADA",
                    "nama_barang": "Barang",
                    "satuan": "buah",
                    "qty": 1,
                    "keterangan": null
                }
            ]
        }))
        .await
        .assert_unprocessable();

    Ok(())
}

#[laravel::test]
async fn pembelian_bulk_print_route_accepts_selected_ids(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let permintaan = BarangPermintaan::factory().create().await?;
    let supplier = SupplierPengadaan::factory().create().await?;

    let pembelian = create!(Pembelian {
        no_po: "PO-BULK/2026".to_string(),
        tanggal_po: "2026-05-01".to_string(),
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

    app.get(format!("/pembelian/cetak?ids={}", pembelian.id))
        .acting_as(&user)
        .await
        .assert_ok();

    Ok(())
}

#[laravel::test]
async fn kasbon_chooser_route_loads(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/pembelian/kasbon").acting_as(&user).await.assert_ok();

    Ok(())
}

#[laravel::test]
async fn kasbon_print_accepts_selected_po_and_period(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let permintaan = BarangPermintaan::factory().create().await?;
    let supplier = SupplierPengadaan::factory().create().await?;

    let awal = create!(Pembelian {
        no_po: "PO-KASBON-1/2026".to_string(),
        tanggal_po: "2026-05-03".to_string(),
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

    create!(Pembelian {
        no_po: "PO-KASBON-2/2026".to_string(),
        tanggal_po: "2026-05-20".to_string(),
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

    app.get(format!("/pembelian/kasbon/cetak?ids={}", awal.id))
        .acting_as(&user)
        .await
        .assert_ok();

    app.get("/pembelian/kasbon/cetak?bulan=5&periode=2&tahun=2026")
        .acting_as(&user)
        .await
        .assert_ok();

    Ok(())
}
