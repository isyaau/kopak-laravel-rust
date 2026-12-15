use laravel::model::{BelongsTo, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

#[model(table = "atk")]
pub struct Atk {
    pub id: u64,
    pub nama: String,
    pub kode: String,
    pub kategori: String,
    pub satuan: String,
    pub harga_satuan: i64,
    pub stok_awal: i64,
    pub stok_akhir: i64,
    pub stok_minimal: i64,
    pub satuan_pembelian: Option<String>,
    pub konversi: i64,
    pub keterangan: Option<String>,
    pub aktif: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model]
pub struct Supplier {
    pub id: u64,
    pub nama: String,
    pub nip: String,
    pub alamat: Option<String>,
    pub telepon: Option<String>,
    pub email: Option<String>,
    pub kontak: Option<String>,
    pub no_rekening: Option<String>,
    pub bank: Option<String>,
    pub npwp: Option<String>,
    pub limit_kredit: i64,
    pub saldo_kredit: i64,
    pub aktif: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "penerima")]
pub struct Penerima {
    pub id: u64,
    pub nama: String,
    pub nip: Option<String>,
    pub unit_kerja: String,
    pub jabatan: Option<String>,
    pub telepon: Option<String>,
    pub email: Option<String>,
    pub aktif: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model]
pub struct Pengadaan {
    pub id: u64,
    pub no_surat: String,
    pub tanggal_pengajuan: String,
    pub tanggal_disetujui: Option<String>,
    pub no_pengadaan: Option<String>,
    pub tanggal_pengadaan: Option<String>,
    pub status: String,
    pub total_nilai: i64,
    pub keterangan: Option<String>,
    pub pengaju_id: u64,
    pub disetujui_oleh_id: Option<u64>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub pengaju: BelongsTo<Penerima>,

    #[has_many]
    pub items_pengadaan: HasMany<ItemPengadaan>,
}

#[model]
pub struct ItemPengadaan {
    pub id: u64,
    pub pengadaan_id: u64,
    pub atk_id: u64,
    pub jumlah: i64,
    pub harga_satuan: i64,
    pub subtotal: i64,
    pub keterangan: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub pengadaan: BelongsTo<Pengadaan>,

    #[belongs_to]
    pub atk: BelongsTo<Atk>,
}

#[model]
pub struct Penerimaan {
    pub id: u64,
    pub pengadaan_id: u64,
    pub tanggal_penerimaan: String,
    pub no_bast: Option<String>,
    pub keterangan: Option<String>,
    pub diterima_oleh_id: u64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub pengadaan: BelongsTo<Pengadaan>,

    #[has_many]
    pub details_penerimaan: HasMany<DetailPenerimaan>,
}

#[model]
pub struct DetailPenerimaan {
    pub id: u64,
    pub penerimaan_id: u64,
    pub item_pengadaan_id: u64,
    pub jumlah_diterima: i64,
    pub jumlah_reject: i64,
    pub keterangan: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub penerimaan: BelongsTo<Penerimaan>,

    #[belongs_to]
    pub item_pengadaan: BelongsTo<ItemPengadaan>,
}

#[factory(Atk)]
pub struct AtkFactory;

impl AtkFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<Atk> {
        create!(Atk {
            nama: "Kertas A4",
            kode: "ATK-001".to_string(),
            kategori: "Kertas".to_string(),
            satuan: "lembar".to_string(),
            harga_satuan: 500,
            stok_awal: 1000,
            stok_akhir: 1000,
            stok_minimal: 100,
            satuan_pembelian: Some("rim".to_string()),
            konversi: 500,
            keterangan: None,
            aktif: true,
        })
    }
}

#[factory(Supplier)]
pub struct SupplierFactory;

impl SupplierFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<Supplier> {
        create!(Supplier {
            nama: "PT Sumber Alat",
            nip: "SUP-001".to_string(),
            alamat: Some("Jl. Merdeka No. 1".to_string()),
            telepon: Some("08123456789".to_string()),
            email: Some("supplier@example.com".to_string()),
            kontak: None,
            no_rekening: None,
            bank: None,
            npwp: None,
            limit_kredit: 0,
            saldo_kredit: 0,
            aktif: true,
        })
    }
}

#[factory(Penerima)]
pub struct PenerimaFactory;

impl PenerimaFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<Penerima> {
        create!(Penerima {
            nama: "Budi Santoso",
            nip: Some("0000001".to_string()),
            unit_kerja: "Unit Kerja A".to_string(),
            jabatan: Some("Kepala Seksi".to_string()),
            telepon: Some("08123456789".to_string()),
            email: Some("budi@example.com".to_string()),
            aktif: true,
        })
    }
}

#[factory(Pengadaan)]
pub struct PengadaanFactory;

impl PengadaanFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<Pengadaan> {
        create!(Pengadaan {
            no_surat: "PS-001/2026".to_string(),
            tanggal_pengajuan: "2026-01-01".to_string(),
            tanggal_disetujui: None,
            no_pengadaan: None,
            tanggal_pengadaan: None,
            status: "pending".to_string(),
            total_nilai: 0,
            keterangan: None,
            pengaju_id: 1,
            disetujui_oleh_id: None,
        })
    }
}

#[factory(Penerimaan)]
pub struct PenerimaanFactory;

impl PenerimaanFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<Penerimaan> {
        create!(Penerimaan {
            pengadaan_id: 1,
            tanggal_penerimaan: "2026-01-01".to_string(),
            no_bast: Some("BAST-001/2026".to_string()),
            keterangan: None,
            diterima_oleh_id: 1,
        })
    }
}

#[factory(DetailPenerimaan)]
pub struct DetailPenerimaanFactory;

impl DetailPenerimaanFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<DetailPenerimaan> {
        create!(DetailPenerimaan {
            penerimaan_id: 1,
            item_pengadaan_id: 1,
            jumlah_diterima: 100,
            jumlah_reject: 0,
            keterangan: None,
        })
    }
}
