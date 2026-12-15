use app::models::{BarangPermintaan, BarangVendor, DetailPembelian, Pembelian, SupplierPengadaan, User};
use laravel::model::create;
use laravel::prelude::*;
use laravel::testing::prelude::*;
use serde_json::json;

#[laravel::test]
async fn multi_vendor_purchase_splits_into_one_po_per_vendor(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let permintaan = BarangPermintaan::factory().create().await?;
    let barang = BarangVendor::factory().create().await?;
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
                    "id_barang": barang.id,
                    "nama_barang": "Barang A",
                    "id_supplier": supplier_a.id,
                    "harga_kontrak": 1000,
                    "harga_vendor": 900,
                    "qty_po": 2,
                    "keterangan": null
                },
                {
                    "id_barang_kontrak": "KTR-B",
                    "id_barang": barang.id,
                    "nama_barang": "Barang B",
                    "id_supplier": supplier_b.id,
                    "harga_kontrak": 2000,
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
    assert_eq!(items_a[0].nama_barang, "Barang A");
    assert_eq!(items_b.len(), 1);
    assert_eq!(items_b[0].nama_barang, "Barang B");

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
