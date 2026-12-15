use app::models::{BarangPengadaan, PengirimanBarang};
use app::seeders;
use laravel::prelude::*;
use laravel::testing::prelude::*;

#[laravel::test]
async fn seeder_links_surat_jalan_to_spk_and_divisi(app: Application) -> laravel::Result<()> {
    app.seed(seeders::sistem_pengadaan).await;

    let barang = BarangPengadaan::query()
        .filter(laravel::db::col("kode_barang").eq("BP-001"))
        .first()
        .await?
        .expect("barang pengadaan BP-001 tersedia");

    assert!(barang.id_spk.is_some(), "barang pengadaan harus terhubung ke SPK");

    let pengiriman = PengirimanBarang::query()
        .first()
        .await?
        .expect("pengiriman contoh tersedia");

    assert_eq!(pengiriman.no_spk.as_deref(), Some("SPK-001/2026"));
    assert_eq!(pengiriman.tanggal_spk.as_deref(), Some("2026-01-05"));
    assert_eq!(pengiriman.divisi.as_deref(), Some("Divisi Umum"));

    Ok(())
}
