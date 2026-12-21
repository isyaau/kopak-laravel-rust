use laravel::model::{Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

#[model(table = "divisi")]
pub struct Divisi {
    pub id: u64,
    pub nama_divisi: String,
    pub instansi: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "kategori")]
pub struct Kategori {
    pub id: u64,
    pub kode_kategori: String,
    pub nama_kategori: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "supplier_pengadaan")]
pub struct SupplierPengadaan {
    pub id: u64,
    pub nama_supplier: String,
    pub nama_perusahaan: String,
    pub alamat: String,
    pub telepon: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "syarat_po")]
pub struct SyaratPo {
    #[key]
    pub urut: u64,
    pub teks: String,
    pub aktif: bool,
}

#[model(table = "barang_vendor")]
pub struct BarangVendor {
    pub id: u64,
    pub kode_barang: String,
    pub kode_barang_kontrak: Option<String>,
    pub nama_barang: String,
    pub satuan: String,
    pub stok: i64,
    pub status_barang: String,
    pub keterangan: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "barang_pengadaan")]
pub struct BarangPengadaan {
    pub id: u64,
    pub kode_barang: String,
    pub id_kategori: u64,
    pub id_spk: Option<u64>,
    pub jenis_barang: String,
    pub nama_barang: String,
    pub satuan: String,
    pub harga_kontrak: i64,
    pub harga_max_pengadaan: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "spk")]
pub struct Spk {
    pub id: u64,
    pub no_spk: String,
    pub tanggal_spk: String,
    pub nama: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "barang_permintaan")]
pub struct BarangPermintaan {
    pub id: u64,
    pub nomor_nemo: String,
    pub tanggal: String,
    pub tanggal_penyelesaian: Option<String>,
    pub id_divisi: u64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "detail_barang_permintaan")]
pub struct DetailBarangPermintaan {
    pub id: u64,
    pub id_permintaan: u64,
    pub kode_barang: String,
    pub nama_barang: String,
    pub satuan: String,
    pub qty: i64,
    pub keterangan: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "mutasi_barang")]
pub struct MutasiBarang {
    pub id: u64,
    pub timestamp: Timestamp,
    pub kode_barang: String,
    pub nama_barang: String,
    pub satuan: String,
    pub stok_awal: i64,
    pub stok_masuk: i64,
    pub stok_keluar: i64,
    pub stok_akhir: i64,
    pub keterangan: Option<String>,
}

#[model(table = "stok_opname")]
pub struct StokOpname {
    pub id: u64,
    pub tanggal: String,
    pub petugas: String,
    pub catatan: Option<String>,
    pub jumlah_item: i64,
    pub total_selisih: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "stok_opname_item")]
pub struct StokOpnameItem {
    pub id: u64,
    pub id_stok_opname: u64,
    pub kode_barang: String,
    pub nama_barang: String,
    pub satuan: String,
    pub stok_sistem: i64,
    pub stok_fisik: i64,
    pub selisih: i64,
    pub keterangan: Option<String>,
}

#[model(table = "pembelian")]
pub struct Pembelian {
    pub id: u64,
    pub no_po: String,
    pub tanggal_po: String,
    pub id_permintaan: u64,
    pub id_supplier: u64,
    pub tanggal_kirim: Option<String>,
    pub skema_pembayaran: String,
    pub ppn: i64,
    pub pakai_ppn: bool,
    pub syarat_po: Option<u64>,
    pub syarat_ketentuan: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "detail_pembelian")]
pub struct DetailPembelian {
    pub id: u64,
    pub id_pembelian: u64,
    pub id_barang_kontrak: String,
    pub id_barang: u64,
    pub nama_barang: String,
    pub id_supplier: u64,
    pub harga_kontrak: i64,
    pub harga_vendor: i64,
    pub qty_po: i64,
    pub keterangan: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "pengiriman_barang")]
pub struct PengirimanBarang {
    pub id: u64,
    pub no_permintaan: String,
    pub tanggal: String,
    pub no_sjn: String,
    pub tanggal_kirim: String,
    pub kepada: Option<String>,
    pub no_spk: Option<String>,
    pub tanggal_spk: Option<String>,
    pub divisi: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "detail_pengiriman")]
pub struct DetailPengiriman {
    pub id: u64,
    pub id_pengiriman: u64,
    pub kode_barang_kontrak: String,
    pub kode_barang: String,
    pub nama_barang: String,
    pub satuan: String,
    pub harga_vendor: i64,
    pub harga_kontrak: i64,
    pub qty_permintaan: i64,
    pub qty_kirim: i64,
    pub keterangan: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "retur_barang")]
pub struct ReturBarang {
    pub id: u64,
    pub no_permintaan: String,
    pub tanggal: String,
    pub no_retur: String,
    pub tanggal_ambil: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "detail_retur")]
pub struct DetailRetur {
    pub id: u64,
    pub id_retur: u64,
    pub kode_barang_kontrak: String,
    pub kode_barang: String,
    pub nama_barang: String,
    pub satuan: String,
    pub harga_kontrak: i64,
    pub qty_retur: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "settings")]
pub struct Settings {
    pub id: u64,
    pub key: String,
    pub value: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model(table = "user_pengadaan")]
pub struct UserPengadaan {
    pub id: u64,
    pub username: String,
    pub password: String,
    pub nama: String,
    pub role: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

// Factories
#[factory(Divisi)]
pub struct DivisiFactory;

impl DivisiFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<Divisi> {
        create!(Divisi {
            nama_divisi: "Divisi Umum".to_string(),
            instansi: Some("Koperasi KOPINKA".to_string()),
        })
    }
}

#[factory(SupplierPengadaan)]
pub struct SupplierPengadaanFactory;

impl SupplierPengadaanFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<SupplierPengadaan> {
        create!(SupplierPengadaan {
            nama_supplier: "Supplier 1".to_string(),
            nama_perusahaan: "PT Supplier".to_string(),
            alamat: "Alamat Supplier".to_string(),
            telepon: "08123456789".to_string(),
        })
    }
}

#[factory(BarangVendor)]
pub struct BarangVendorFactory;

impl BarangVendorFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<BarangVendor> {
        create!(BarangVendor {
            kode_barang: "BV-001".to_string(),
            kode_barang_kontrak: None,
            nama_barang: "Barang Vendor".to_string(),
            satuan: "buah".to_string(),
            stok: 0,
            status_barang: "Utama".to_string(),
            keterangan: None,
        })
    }
}

#[factory(BarangPengadaan)]
pub struct BarangPengadaanFactory;

impl BarangPengadaanFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<BarangPengadaan> {
        create!(BarangPengadaan {
            kode_barang: "BP-001".to_string(),
            id_kategori: 1,
            id_spk: None,
            jenis_barang: "Umum".to_string(),
            nama_barang: "Barang Pengadaan".to_string(),
            satuan: "buah".to_string(),
            harga_kontrak: 0,
            harga_max_pengadaan: 0,
        })
    }
}

#[factory(Kategori)]
pub struct KategoriFactory;

impl KategoriFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<Kategori> {
        create!(Kategori {
            kode_kategori: "KAT-001".to_string(),
            nama_kategori: "Kategori Umum".to_string(),
        })
    }
}

#[factory(Spk)]
pub struct SpkFactory;

impl SpkFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<Spk> {
        create!(Spk {
            no_spk: "SPK-001/2026".to_string(),
            tanggal_spk: "2026-01-01".to_string(),
            nama: "SPK Pengadaan".to_string(),
        })
    }
}

#[factory(BarangPermintaan)]
pub struct BarangPermintaanFactory;

impl BarangPermintaanFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<BarangPermintaan> {
        create!(BarangPermintaan {
            nomor_nemo: "NEMO-001".to_string(),
            tanggal: "2026-01-01".to_string(),
            tanggal_penyelesaian: None,
            id_divisi: 1,
        })
    }
}

#[factory(UserPengadaan)]
pub struct UserPengadaanFactory;

impl UserPengadaanFactory {
    fn definition(_fake: &mut Faker) -> impl IntoCreate<UserPengadaan> {
        create!(UserPengadaan {
            username: "admin".to_string(),
            password: "admin".to_string(),
            nama: "Admin".to_string(),
            role: "admin".to_string(),
        })
    }
}
