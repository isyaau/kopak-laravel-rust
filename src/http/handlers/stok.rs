use laravel::model::create;

use crate::models::{BarangVendor, MutasiBarang};

pub struct Change {
    pub kode_barang: String,
    pub masuk: i64,
    pub keluar: i64,
    pub keterangan: String,
}

pub async fn apply(changes: Vec<Change>) -> laravel::Result<()> {
    for change in changes {
        if change.masuk == 0 && change.keluar == 0 {
            continue;
        }

        let Some(mut barang) = BarangVendor::query()
            .filter(laravel::db::col("kode_barang").eq(change.kode_barang.as_str()))
            .first()
            .await?
        else {
            continue;
        };

        let stok_awal = barang.stok;
        let stok_akhir = stok_awal + change.masuk - change.keluar;

        laravel::model::update!(barang { stok: stok_akhir }).await?;

        let kode_barang = barang.kode_barang.clone();
        let kode_barang_kontrak = barang.kode_barang_kontrak.clone().unwrap_or_default();
        let nama_barang = barang.nama_barang.clone();
        let satuan = barang.satuan.clone();

        create!(MutasiBarang {
            timestamp: laravel::now(),
            kode_barang,
            kode_barang_kontrak,
            nama_barang,
            satuan,
            stok_awal,
            stok_masuk: change.masuk,
            stok_keluar: change.keluar,
            stok_akhir,
            keterangan: Some(change.keterangan),
        })
        .await?;
    }

    Ok(())
}
