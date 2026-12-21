use app::models::{BarangVendor, MutasiBarang, StokOpname, StokOpnameItem, User};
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

#[laravel::test]
async fn opname_page_lists_items_to_count(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let vendor = buat_vendor("BV-800", "Kertas Opname", 15).await?;

    app.get("/stok-opname/create")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("StokOpname/Create")
        .equals("barang.0.id", vendor.id)
        .equals("barang.0.kode_barang", "BV-800")
        .equals("barang.0.stok", 15);

    app.get("/stok-opname")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("StokOpname/Index")
        .equals("ringkasan.total_opname", 0);

    Ok(())
}

#[laravel::test]
async fn storing_opname_adjusts_stock_and_records_mutation(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let kurang = buat_vendor("BV-801", "Pulpen Kurang", 10).await?;
    let lebih = buat_vendor("BV-802", "Pulpen Lebih", 5).await?;
    let sesuai = buat_vendor("BV-803", "Pulpen Sesuai", 8).await?;

    app.post("/stok-opname")
        .acting_as(&user)
        .json(json!({
            "tanggal": "2026-06-15",
            "catatan": "Stock opname akhir bulan",
            "items": [
                { "barang_id": kurang.id, "stok_fisik": 7, "keterangan": "Dua hilang" },
                { "barang_id": lebih.id, "stok_fisik": 9, "keterangan": "" },
                { "barang_id": sesuai.id, "stok_fisik": 8, "keterangan": "" }
            ]
        }))
        .await
        .assert_redirect();

    let kurang = BarangVendor::query()
        .filter(laravel::db::col("id").eq(kurang.id))
        .first()
        .await?
        .expect("barang kurang masih ada");
    let lebih = BarangVendor::query()
        .filter(laravel::db::col("id").eq(lebih.id))
        .first()
        .await?
        .expect("barang lebih masih ada");
    let sesuai = BarangVendor::query()
        .filter(laravel::db::col("id").eq(sesuai.id))
        .first()
        .await?
        .expect("barang sesuai masih ada");

    assert_eq!(kurang.stok, 7);
    assert_eq!(lebih.stok, 9);
    assert_eq!(sesuai.stok, 8);

    let opname = StokOpname::query().first().await?.expect("opname tersimpan");
    assert_eq!(opname.tanggal, "2026-06-15");
    assert_eq!(opname.petugas, user.name);
    assert_eq!(opname.catatan.as_deref(), Some("Stock opname akhir bulan"));
    assert_eq!(opname.jumlah_item, 2);
    assert_eq!(opname.total_selisih, 7);

    let items = StokOpnameItem::query().order_by("id").get().await?;
    assert_eq!(items.len(), 2);

    assert_eq!(items[0].kode_barang, "BV-801");
    assert_eq!(items[0].nama_barang, "Pulpen Kurang");
    assert_eq!(items[0].stok_sistem, 10);
    assert_eq!(items[0].stok_fisik, 7);
    assert_eq!(items[0].selisih, -3);
    assert_eq!(items[0].keterangan.as_deref(), Some("Dua hilang"));

    assert_eq!(items[1].kode_barang, "BV-802");
    assert_eq!(items[1].stok_sistem, 5);
    assert_eq!(items[1].stok_fisik, 9);
    assert_eq!(items[1].selisih, 4);
    assert!(items[1].keterangan.is_none());

    let mutasi = MutasiBarang::query().order_by("id").get().await?;
    assert_eq!(mutasi.len(), 2);

    assert_eq!(mutasi[0].kode_barang, "BV-801");
    assert_eq!(mutasi[0].stok_awal, 10);
    assert_eq!(mutasi[0].stok_masuk, 0);
    assert_eq!(mutasi[0].stok_keluar, 3);
    assert_eq!(mutasi[0].stok_akhir, 7);
    assert_eq!(
        mutasi[0].keterangan.as_deref(),
        Some(format!("Opname stok #{}: Dua hilang", opname.id).as_str())
    );

    assert_eq!(mutasi[1].kode_barang, "BV-802");
    assert_eq!(mutasi[1].stok_awal, 5);
    assert_eq!(mutasi[1].stok_masuk, 4);
    assert_eq!(mutasi[1].stok_keluar, 0);
    assert_eq!(mutasi[1].stok_akhir, 9);
    assert_eq!(
        mutasi[1].keterangan.as_deref(),
        Some(format!("Opname stok #{}: Stock opname akhir bulan", opname.id).as_str())
    );

    app.get(format!("/stok-opname/{}", opname.id))
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("StokOpname/Show")
        .equals("opname.jumlah_item", 2)
        .equals("items.0.selisih", -3)
        .equals("items.1.selisih", 4);

    app.get("/audit-stok")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("AuditStok/Index")
        .equals("ringkasan.sesuai", 2)
        .equals("ringkasan.belum_ada_mutasi", 1)
        .equals("ringkasan.bermasalah", 0);

    Ok(())
}

#[laravel::test]
async fn opname_without_difference_is_rejected(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let vendor = buat_vendor("BV-810", "Barang Sama", 6).await?;

    app.post("/stok-opname")
        .acting_as(&user)
        .json(json!({
            "tanggal": "2026-06-15",
            "catatan": "Tidak ada selisih",
            "items": [
                { "barang_id": vendor.id, "stok_fisik": 6, "keterangan": "" }
            ]
        }))
        .await
        .assert_redirect();

    assert!(StokOpname::query().first().await?.is_none());
    assert!(MutasiBarang::query().first().await?.is_none());

    Ok(())
}

#[laravel::test]
async fn opname_rejects_negative_physical_stock(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let vendor = buat_vendor("BV-811", "Barang Negatif", 6).await?;

    app.post("/stok-opname")
        .acting_as(&user)
        .json(json!({
            "tanggal": "2026-06-15",
            "catatan": "Stok fisik tidak valid",
            "items": [
                { "barang_id": vendor.id, "stok_fisik": -1, "keterangan": "" }
            ]
        }))
        .await
        .assert_unprocessable();

    assert!(StokOpname::query().first().await?.is_none());

    Ok(())
}
