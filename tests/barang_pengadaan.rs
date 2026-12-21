use app::models::{BarangPengadaan, Kategori, User};
use laravel::prelude::*;
use laravel::testing::prelude::*;
use serde_json::json;

#[laravel::test]
async fn harga_max_pengadaan_dihitung_otomatis_saat_store_dan_update(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let kategori = Kategori::factory().create().await?;

    app.post("/barang-pengadaan")
        .acting_as(&user)
        .json(json!({
            "kode_barang": "BP-AUTO",
            "id_kategori": kategori.id,
            "id_spk": null,
            "jenis_barang": "ATK",
            "nama_barang": "Barang Otomatis",
            "satuan": "buah",
            "harga_kontrak": 112000,
            "harga_max_pengadaan": 1
        }))
        .await
        .assert_redirect();

    let barang = BarangPengadaan::query()
        .filter(laravel::db::col("kode_barang").eq("BP-AUTO"))
        .first()
        .await?
        .expect("barang pengadaan dibuat");
    assert_eq!(barang.harga_max_pengadaan, 100000);

    app.put(format!("/barang-pengadaan/{}", barang.id))
        .acting_as(&user)
        .json(json!({
            "kode_barang": "BP-AUTO",
            "id_kategori": kategori.id,
            "id_spk": null,
            "jenis_barang": "ATK",
            "nama_barang": "Barang Otomatis",
            "satuan": "buah",
            "harga_kontrak": 56000,
            "harga_max_pengadaan": 999999
        }))
        .await
        .assert_redirect();

    let barang = BarangPengadaan::query()
        .find(&barang.id)
        .await?
        .expect("barang masih ada");
    assert_eq!(barang.harga_max_pengadaan, 50000);

    Ok(())
}

#[laravel::test]
async fn halaman_template_dan_form_pengadaan_tersedia(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/barang-pengadaan/create")
        .acting_as(&user)
        .await
        .assert_inertia();

    app.get("/barang-pengadaan/template").acting_as(&user).await.assert_ok();

    Ok(())
}
