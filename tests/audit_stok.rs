use app::models::{BarangPengadaan, BarangPermintaan, BarangVendor, MutasiBarang, SupplierPengadaan, User};
use laravel::model::create;
use laravel::prelude::*;
use laravel::testing::prelude::*;
use serde_json::json;

async fn buat_vendor(kode: &str, nama: &str, stok: i64) -> laravel::Result<BarangVendor> {
    create!(BarangVendor {
        kode_barang: kode.to_string(),
        kode_barang_kontrak: None,
        nama_barang: nama.to_string(),
        satuan: "buah".to_string(),
        stok,
        status_barang: "Utama".to_string(),
        keterangan: None,
    })
    .await
}

async fn buat_mutasi(
    kode: &str,
    nama: &str,
    satuan: &str,
    stok_awal: i64,
    stok_masuk: i64,
    stok_keluar: i64,
    stok_akhir: i64,
) -> laravel::Result<MutasiBarang> {
    create!(MutasiBarang {
        timestamp: laravel::now(),
        kode_barang: kode.to_string(),
        nama_barang: nama.to_string(),
        satuan: satuan.to_string(),
        stok_awal,
        stok_masuk,
        stok_keluar,
        stok_akhir,
        keterangan: Some("Uji mutasi".to_string()),
    })
    .await
}

#[laravel::test]
async fn audit_page_detects_mismatched_stock_and_broken_chain(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let vendor = buat_vendor("BV-900", "Pulpen Vendor", 12).await?;

    buat_mutasi("BV-900", "Pulpen Vendor", "buah", 0, 5, 0, 5).await?;
    buat_mutasi("BV-900", "Pulpen Vendor", "buah", 4, 3, 0, 9).await?;

    app.get("/audit-stok")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("AuditStok/Index")
        .equals("ringkasan.total_barang", 1)
        .equals("ringkasan.total_mutasi", 2)
        .equals("ringkasan.sesuai", 0)
        .equals("ringkasan.bermasalah", 1)
        .equals("ringkasan.tidak_sinkron", 1)
        .equals("ringkasan.rantai_rusak", 1)
        .equals("rows.0.barang_id", vendor.id)
        .equals("rows.0.kode_barang", "BV-900")
        .equals("rows.0.nama_barang", "Pulpen Vendor")
        .equals("rows.0.stok_barang", 12)
        .equals("rows.0.stok_akhir_mutasi", 9)
        .equals("rows.0.selisih", 3)
        .equals("rows.0.status", "bermasalah")
        .equals("rows.0.tidak_sinkron", true)
        .equals("rows.0.rantai_rusak", true);

    Ok(())
}

#[laravel::test]
async fn repairing_an_item_rebuilds_the_mutation_chain_and_syncs_stock(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let vendor = buat_vendor("BV-901", "Map Vendor", 12).await?;

    buat_mutasi("BV-901", "Map Vendor", "buah", 0, 5, 0, 5).await?;
    buat_mutasi("BV-901", "Nama Lama", "pcs", 4, 3, 0, 9).await?;

    app.post(format!("/audit-stok/{}/perbaiki", vendor.id))
        .acting_as(&user)
        .await
        .assert_redirect();

    let vendor = BarangVendor::query()
        .filter(laravel::db::col("id").eq(vendor.id))
        .first()
        .await?
        .expect("barang vendor masih ada");
    assert_eq!(vendor.stok, 8);

    let mutasi = MutasiBarang::query().order_by("id").get().await?;
    assert_eq!(mutasi.len(), 2);
    assert_eq!(mutasi[0].stok_awal, 0);
    assert_eq!(mutasi[0].stok_akhir, 5);
    assert_eq!(mutasi[1].stok_awal, 5);
    assert_eq!(mutasi[1].stok_akhir, 8);
    assert_eq!(mutasi[1].nama_barang, "Map Vendor");
    assert_eq!(mutasi[1].satuan, "buah");

    app.get("/audit-stok")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("AuditStok/Index")
        .equals("ringkasan.sesuai", 1)
        .equals("ringkasan.bermasalah", 0);

    Ok(())
}

#[laravel::test]
async fn repairing_all_items_syncs_every_anomalous_item(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let vendor_a = buat_vendor("BV-910", "Barang A", 10).await?;
    let vendor_b = buat_vendor("BV-911", "Barang B", 7).await?;

    buat_mutasi("BV-910", "Barang A", "buah", 0, 5, 0, 5).await?;
    buat_mutasi("BV-911", "Barang B", "buah", 0, 4, 0, 4).await?;
    buat_mutasi("BV-911", "Barang B", "buah", 2, 1, 0, 3).await?;

    app.post("/audit-stok/perbaiki-semua")
        .acting_as(&user)
        .await
        .assert_redirect();

    let vendor_a = BarangVendor::query()
        .filter(laravel::db::col("id").eq(vendor_a.id))
        .first()
        .await?
        .expect("barang A masih ada");
    let vendor_b = BarangVendor::query()
        .filter(laravel::db::col("id").eq(vendor_b.id))
        .first()
        .await?
        .expect("barang B masih ada");

    assert_eq!(vendor_a.stok, 5);
    assert_eq!(vendor_b.stok, 5);

    let mutasi_b = MutasiBarang::query()
        .filter(laravel::db::col("kode_barang").eq("BV-911"))
        .order_by("id")
        .get()
        .await?;
    assert_eq!(mutasi_b[1].stok_awal, 4);
    assert_eq!(mutasi_b[1].stok_akhir, 5);

    app.get("/audit-stok")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("AuditStok/Index")
        .equals("ringkasan.sesuai", 2)
        .equals("ringkasan.bermasalah", 0);

    Ok(())
}

#[laravel::test]
async fn stock_correction_records_an_adjustment_mutation(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let vendor = buat_vendor("BV-902", "Map Vendor", 5).await?;

    app.post(format!("/audit-stok/{}/koreksi", vendor.id))
        .acting_as(&user)
        .json(json!({ "stok_akhir": 8, "keterangan": "Hasil stock opname" }))
        .await
        .assert_redirect();

    let vendor = BarangVendor::query()
        .filter(laravel::db::col("id").eq(vendor.id))
        .first()
        .await?
        .expect("barang vendor masih ada");
    assert_eq!(vendor.stok, 8);

    let mutasi = MutasiBarang::query().order_by("id").get().await?;
    assert_eq!(mutasi.len(), 1);
    assert_eq!(mutasi[0].kode_barang, "BV-902");
    assert_eq!(mutasi[0].nama_barang, "Map Vendor");
    assert_eq!(mutasi[0].satuan, "buah");
    assert_eq!(mutasi[0].stok_awal, 5);
    assert_eq!(mutasi[0].stok_masuk, 3);
    assert_eq!(mutasi[0].stok_keluar, 0);
    assert_eq!(mutasi[0].stok_akhir, 8);
    assert_eq!(
        mutasi[0].keterangan.as_deref(),
        Some("Koreksi stok: Hasil stock opname")
    );

    app.post(format!("/audit-stok/{}/koreksi", vendor.id))
        .acting_as(&user)
        .json(json!({ "stok_akhir": 3, "keterangan": "Barang rusak" }))
        .await
        .assert_redirect();

    let vendor = BarangVendor::query()
        .filter(laravel::db::col("id").eq(vendor.id))
        .first()
        .await?
        .expect("barang vendor masih ada");
    assert_eq!(vendor.stok, 3);

    let mutasi = MutasiBarang::query().order_by("id").get().await?;
    assert_eq!(mutasi.len(), 2);
    assert_eq!(mutasi[1].stok_awal, 8);
    assert_eq!(mutasi[1].stok_masuk, 0);
    assert_eq!(mutasi[1].stok_keluar, 5);
    assert_eq!(mutasi[1].stok_akhir, 3);

    app.get("/audit-stok")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("AuditStok/Index")
        .equals("ringkasan.sesuai", 1)
        .equals("ringkasan.bermasalah", 0);

    Ok(())
}

#[laravel::test]
async fn mutations_use_the_vendor_item_code_and_name(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let permintaan = BarangPermintaan::factory().create().await?;
    let supplier = SupplierPengadaan::factory().create().await?;
    create!(BarangPengadaan {
        kode_barang: "BP-001".to_string(),
        id_kategori: 1,
        id_spk: None,
        jenis_barang: "Umum".to_string(),
        nama_barang: "Nama Kontrak".to_string(),
        satuan: "rim".to_string(),
        harga_kontrak: 1000,
        harga_max_pengadaan: 1000,
    })
    .await?;
    let vendor = create!(BarangVendor {
        kode_barang: "BV-777".to_string(),
        kode_barang_kontrak: Some("BP-001".to_string()),
        nama_barang: "Nama Vendor Item".to_string(),
        satuan: "rim".to_string(),
        stok: 10,
        status_barang: "Utama".to_string(),
        keterangan: None,
    })
    .await?;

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
                "syarat_ketentuan": ["Harga sudah termasuk PPN 11%", "Pembayaran : Tunai"]
            },
            "items": [
                {
                    "id_barang_kontrak": "BP-001",
                    "id_barang": vendor.id,
                    "nama_barang": "Nama Kontrak",
                    "id_supplier": supplier.id,
                    "harga_kontrak": 1000,
                    "harga_vendor": 900,
                    "qty_po": 4,
                    "keterangan": null
                }
            ]
        }))
        .await
        .assert_redirect();

    let mutasi = MutasiBarang::query().first().await?.expect("mutasi tercatat");
    assert_eq!(mutasi.kode_barang, "BV-777");
    assert_eq!(mutasi.nama_barang, "Nama Vendor Item");
    assert_eq!(mutasi.satuan, "rim");
    assert_eq!(mutasi.stok_awal, 10);
    assert_eq!(mutasi.stok_masuk, 4);
    assert_eq!(mutasi.stok_akhir, 14);

    app.get("/mutasi-barang")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("MutasiBarang/Index")
        .equals("mutasi.data.0.kode_barang", "BV-777")
        .equals("mutasi.data.0.nama_barang", "Nama Vendor Item");

    Ok(())
}

#[laravel::test]
async fn orphan_mutations_can_be_deleted_but_linked_mutations_are_protected(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let orphan = buat_mutasi("BV-YATIM", "Barang Yatim", "buah", 0, 3, 0, 3).await?;
    let vendor = buat_vendor("BV-920", "Barang Terkait", 3).await?;
    let linked = buat_mutasi("BV-920", "Barang Terkait", "buah", 0, 3, 0, 3).await?;

    app.get("/audit-stok")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("AuditStok/Index")
        .equals("ringkasan.mutasi_yatim", 1)
        .equals("orphans.0.kode_barang", "BV-YATIM");

    app.delete(format!("/audit-stok/mutasi/{}", linked.id))
        .acting_as(&user)
        .await
        .assert_redirect();
    assert!(
        MutasiBarang::query()
            .filter(laravel::db::col("id").eq(linked.id))
            .first()
            .await?
            .is_some()
    );

    app.delete(format!("/audit-stok/mutasi/{}", orphan.id))
        .acting_as(&user)
        .await
        .assert_redirect();
    assert!(
        MutasiBarang::query()
            .filter(laravel::db::col("id").eq(orphan.id))
            .first()
            .await?
            .is_none()
    );
    assert!(
        BarangVendor::query()
            .filter(laravel::db::col("id").eq(vendor.id))
            .first()
            .await?
            .is_some()
    );

    Ok(())
}
