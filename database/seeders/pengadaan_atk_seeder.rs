use laravel::db::seeder;
use laravel::model::create;

use crate::models::{Atk, Penerima, Supplier};

#[seeder]
pub async fn pengadaan_atk() -> laravel::Result<()> {
    let atk_data = [
        ("Kertas A4", "ATK-001", "Kertas", "lembar", 500, 1000, 100, "rim", 500),
        (
            "Pulpen Hitam",
            "ATK-002",
            "Alat Tulis",
            "buah",
            3000,
            500,
            50,
            "box",
            12,
        ),
        ("Pulpen Biru", "ATK-003", "Alat Tulis", "buah", 3000, 500, 50, "box", 12),
        ("Pensil 2B", "ATK-004", "Alat Tulis", "buah", 2000, 300, 30, "lusin", 12),
        (
            "Spidol Whiteboard",
            "ATK-005",
            "Alat Tulis",
            "buah",
            15000,
            200,
            20,
            "lusin",
            12,
        ),
        ("Buku Tulis 200", "ATK-006", "Kertas", "pisi", 8000, 500, 50, "rim", 200),
        ("Map Kancing", "ATK-007", "Filing", "buah", 12000, 300, 30, "lusin", 12),
        ("Stapler", "ATK-008", "Alat Kantor", "buah", 25000, 100, 10, "kotak", 10),
        (
            "Isi Staples",
            "ATK-009",
            "Alat Kantor",
            "kotak",
            5000,
            200,
            20,
            "kotak",
            100,
        ),
        (
            "Lem Kertas",
            "ATK-010",
            "Alat Kantor",
            "buah",
            4000,
            300,
            30,
            "lusin",
            12,
        ),
    ];

    if Atk::query().count().await? == 0 {
        for (nama, kode, kategori, satuan, harga, stok_awal, stok_minimal, satuan_pembelian, konversi) in atk_data {
            create!(Atk {
                nama: nama.to_string(),
                kode: kode.to_string(),
                kategori: kategori.to_string(),
                satuan: satuan.to_string(),
                harga_satuan: harga,
                stok_awal: stok_awal,
                stok_akhir: stok_awal,
                stok_minimal: stok_minimal,
                satuan_pembelian: Some(satuan_pembelian.to_string()),
                konversi: konversi,
                keterangan: None,
                aktif: true,
            })
            .await?;
        }
    }

    let supplier_data = [
        (
            "PT Sumber Alat",
            "SUP-001",
            "Jl. Merdeka No. 1, Madiun",
            "081234567890",
            "supplier1@example.com",
        ),
        (
            "CV Maju Jaya",
            "SUP-002",
            "Jl. Raya Madiun No. 45",
            "081298765432",
            "supplier2@example.com",
        ),
        (
            "UD Berkah Abadi",
            "SUP-003",
            "Jl. Pahlawan No. 78",
            "081211223344",
            "supplier3@example.com",
        ),
        (
            "PT Kertas Sejahtera",
            "SUP-004",
            "Jl. Industri No. 12",
            "081255667788",
            "supplier4@example.com",
        ),
        (
            "CV Tulis Modern",
            "SUP-005",
            "Jl. Pendidikan No. 34",
            "081299887766",
            "supplier5@example.com",
        ),
    ];

    if Supplier::query().count().await? == 0 {
        for (nama, nip, alamat, telepon, email) in supplier_data {
            create!(Supplier {
                nama: nama.to_string(),
                nip: nip.to_string(),
                alamat: Some(alamat.to_string()),
                telepon: Some(telepon.to_string()),
                email: Some(email.to_string()),
                kontak: None,
                no_rekening: None,
                bank: None,
                npwp: None,
                limit_kredit: 0,
                saldo_kredit: 0,
                aktif: true,
            })
            .await?;
        }
    }

    let penerima_data = [
        ("Budi Santoso", "0001234567", "Unit Kerja A", "Kepala Seksi"),
        ("Siti Aminah", "0002345678", "Unit Kerja B", "Staff"),
        ("Ahmad Fauzi", "0003456789", "Unit Kerja C", "Koordinator"),
        ("Dewi Lestari", "0004567890", "Unit Kerja D", "Staff"),
        ("Eko Prasetyo", "0005678901", "Unit Kerja E", "Kepala Unit"),
    ];

    if Penerima::query().count().await? == 0 {
        for (nama, nip, unit_kerja, jabatan) in penerima_data {
            create!(Penerima {
                nama: nama.to_string(),
                nip: Some(nip.to_string()),
                unit_kerja: unit_kerja.to_string(),
                jabatan: Some(jabatan.to_string()),
                telepon: None,
                email: None,
                aktif: true,
            })
            .await?;
        }
    }

    Ok(())
}
