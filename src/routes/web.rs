use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{
    atk, audit_stok, auth, backup, barang_pengadaan, barang_vendor, divisi, kategori, laporan, mutasi_barang,
    pembaruan, pembelian, penerima, pengadaan, pengiriman_retur, permintaan, profile, settings_pengadaan, spk,
    stok_opname, supplier_pengadaan, suppliers, user_pengadaan, welcome,
};

pub fn routes(route: &mut Router) {
    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", auth::show_login);
        route.post("/login", auth::login);
    });

    route.middleware(Authenticate).group(app_routes);

    route.fallback(async || laravel::abort(404));
}

fn app_routes(route: &mut Router) {
    route.get("/", welcome::show);

    // Divisi
    route.get("/divisi/export", divisi::export);
    route.get("/divisi/template", divisi::template);
    route.post("/divisi/import", divisi::import);
    route.get("/divisi", divisi::index);
    route.get("/divisi/create", divisi::create);
    route.post("/divisi", divisi::store);
    route.get("/divisi/{divisi}", divisi::show);
    route.get("/divisi/{divisi}/edit", divisi::edit);
    route.put("/divisi/{divisi}", divisi::update);
    route.delete("/divisi/{divisi}", divisi::destroy);

    // Kategori
    route.get("/kategori", kategori::index);
    route.get("/kategori/create", kategori::create);
    route.post("/kategori", kategori::store);
    route.get("/kategori/{kategori}", kategori::show);
    route.get("/kategori/{kategori}/edit", kategori::edit);
    route.put("/kategori/{kategori}", kategori::update);
    route.delete("/kategori/{kategori}", kategori::destroy);

    // Supplier (pengadaan)
    route.get("/supplier/export", supplier_pengadaan::export);
    route.get("/supplier/template", supplier_pengadaan::template);
    route.post("/supplier/import", supplier_pengadaan::import);
    route.get("/supplier", supplier_pengadaan::index);
    route.get("/supplier/create", supplier_pengadaan::create);
    route.post("/supplier", supplier_pengadaan::store);
    route.get("/supplier/{supplier_pengadaan}", supplier_pengadaan::show);
    route.get("/supplier/{supplier_pengadaan}/edit", supplier_pengadaan::edit);
    route.put("/supplier/{supplier_pengadaan}", supplier_pengadaan::update);
    route.delete("/supplier/{supplier_pengadaan}", supplier_pengadaan::destroy);

    // Barang Vendor
    route.get("/barang-vendor/export", barang_vendor::export);
    route.get("/barang-vendor/template", barang_vendor::template);
    route.post("/barang-vendor/import", barang_vendor::import);
    route.post("/barang-vendor/cepat", barang_vendor::store_cepat);
    route.get("/barang-vendor", barang_vendor::index);
    route.get("/barang-vendor/create", barang_vendor::create);
    route.post("/barang-vendor", barang_vendor::store);
    route.get("/barang-vendor/{barang_vendor}", barang_vendor::show);
    route.get("/barang-vendor/{barang_vendor}/edit", barang_vendor::edit);
    route.put("/barang-vendor/{barang_vendor}", barang_vendor::update);
    route.delete("/barang-vendor/{barang_vendor}", barang_vendor::destroy);

    // Barang Pengadaan
    route.get("/barang-pengadaan/export", barang_pengadaan::export);
    route.get("/barang-pengadaan/template", barang_pengadaan::template);
    route.post("/barang-pengadaan/import", barang_pengadaan::import);
    route.get("/barang-pengadaan", barang_pengadaan::index);
    route.get("/barang-pengadaan/create", barang_pengadaan::create);
    route.post("/barang-pengadaan", barang_pengadaan::store);
    route.get("/barang-pengadaan/{barang_pengadaan}", barang_pengadaan::show);
    route.get("/barang-pengadaan/{barang_pengadaan}/edit", barang_pengadaan::edit);
    route.put("/barang-pengadaan/{barang_pengadaan}", barang_pengadaan::update);
    route.delete("/barang-pengadaan/{barang_pengadaan}", barang_pengadaan::destroy);

    // Mutasi Barang
    route.get("/mutasi-barang", mutasi_barang::index);
    route.get("/mutasi-barang/{mutasi_barang}", mutasi_barang::show);

    // Audit Stok & Mutasi
    route.get("/audit-stok", audit_stok::index);
    route.post("/audit-stok/perbaiki-semua", audit_stok::perbaiki_semua);
    route.post("/audit-stok/{barang_vendor}/perbaiki", audit_stok::perbaiki);
    route.post("/audit-stok/{barang_vendor}/koreksi", audit_stok::koreksi);
    route.delete("/audit-stok/mutasi/{mutasi_barang}", audit_stok::destroy_mutasi);

    // Stok Opname
    route.get("/stok-opname", stok_opname::index);
    route.get("/stok-opname/create", stok_opname::create);
    route.post("/stok-opname", stok_opname::store);
    route.get("/stok-opname/{stok_opname}", stok_opname::show);

    // SPK
    route.get("/spk", spk::index);
    route.get("/spk/create", spk::create);
    route.post("/spk", spk::store);
    route.get("/spk/{spk}", spk::show);
    route.get("/spk/{spk}/edit", spk::edit);
    route.put("/spk/{spk}", spk::update);
    route.delete("/spk/{spk}", spk::destroy);

    // Permintaan
    route.get("/permintaan", permintaan::index);
    route.get("/permintaan/create", permintaan::create);
    route.post("/permintaan", permintaan::store);
    route.get("/permintaan/{barang_permintaan}", permintaan::show);
    route.get("/permintaan/{barang_permintaan}/edit", permintaan::edit);
    route.put("/permintaan/{barang_permintaan}", permintaan::update);
    route.delete("/permintaan/{barang_permintaan}", permintaan::destroy);

    // Pembelian
    route.get("/pembelian", pembelian::index);
    route.get("/pembelian/create", pembelian::create);
    route.get("/pembelian/kasbon", pembelian::kasbon_create);
    route.get("/pembelian/kasbon/cetak", pembelian::kasbon_print);
    route.get("/pembelian/cetak", pembelian::print_bulk);
    route.post("/pembelian", pembelian::store);
    route.get("/pembelian/{pembelian}", pembelian::show);
    route.get("/pembelian/{pembelian}/edit", pembelian::edit);
    route.put("/pembelian/{pembelian}", pembelian::update);
    route.delete("/pembelian/{pembelian}", pembelian::destroy);

    // Pengiriman
    route.get("/pengiriman", pengiriman_retur::index);
    route.get("/pengiriman/create", pengiriman_retur::create);
    route.get("/pengiriman/tagihan", pengiriman_retur::tagihan_create);
    route.get("/pengiriman/tagihan/cetak", pengiriman_retur::tagihan_print);
    route.get("/pengiriman/bakp/cetak", pengiriman_retur::bakp_print);
    route.get("/pengiriman/cetak", pengiriman_retur::print_bulk);
    route.post("/pengiriman", pengiriman_retur::store);
    route.get("/pengiriman/{pengiriman_barang}", pengiriman_retur::show);
    route.get("/pengiriman/{pengiriman_barang}/edit", pengiriman_retur::edit);
    route.put("/pengiriman/{pengiriman_barang}", pengiriman_retur::update);
    route.delete("/pengiriman/{pengiriman_barang}", pengiriman_retur::destroy);

    // Retur
    route.get("/retur", pengiriman_retur::index_retur);
    route.get("/retur/create", pengiriman_retur::create_retur);
    route.post("/retur", pengiriman_retur::store_retur);
    route.get("/retur/{retur_barang}", pengiriman_retur::show_retur);
    route.get("/retur/{retur_barang}/edit", pengiriman_retur::edit_retur);
    route.put("/retur/{retur_barang}", pengiriman_retur::update_retur);
    route.delete("/retur/{retur_barang}", pengiriman_retur::destroy_retur);

    // Profil pengguna yang sedang masuk
    route.get("/profile", profile::edit);
    route.put("/profile", profile::update);
    route.put("/profile/password", profile::update_password);

    // User
    route.get("/user", user_pengadaan::index);
    route.get("/user/create", user_pengadaan::create);
    route.post("/user", user_pengadaan::store);
    route.get("/user/{user_pengadaan}", user_pengadaan::show);
    route.get("/user/{user_pengadaan}/edit", user_pengadaan::edit);
    route.put("/user/{user_pengadaan}", user_pengadaan::update);
    route.delete("/user/{user_pengadaan}", user_pengadaan::destroy);

    // Route lama (tetap ada)
    route.get("/atk", atk::index);
    route.get("/atk/create", atk::create);
    route.post("/atk", atk::store);
    route.get("/atk/{atk}", atk::show);
    route.get("/atk/{atk}/edit", atk::edit);
    route.put("/atk/{atk}", atk::update);
    route.delete("/atk/{atk}", atk::destroy);

    route.get("/suppliers", suppliers::index);
    route.get("/suppliers/create", suppliers::create);
    route.post("/suppliers", suppliers::store);
    route.get("/suppliers/{supplier}", suppliers::show);
    route.get("/suppliers/{supplier}/edit", suppliers::edit);
    route.put("/suppliers/{supplier}", suppliers::update);
    route.delete("/suppliers/{supplier}", suppliers::destroy);

    route.get("/penerima", penerima::index);
    route.get("/penerima/create", penerima::create);
    route.post("/penerima", penerima::store);
    route.get("/penerima/{penerima}", penerima::show);
    route.get("/penerima/{penerima}/edit", penerima::edit);
    route.put("/penerima/{penerima}", penerima::update);
    route.delete("/penerima/{penerima}", penerima::destroy);

    route.get("/pengadaan", pengadaan::index);
    route.get("/pengadaan/create", pengadaan::create);
    route.post("/pengadaan", pengadaan::store);
    route.get("/pengadaan/{pengadaan}", pengadaan::show);
    route.get("/pengadaan/{pengadaan}/edit", pengadaan::edit);
    route.put("/pengadaan/{pengadaan}", pengadaan::update);
    route.delete("/pengadaan/{pengadaan}", pengadaan::destroy);

    // Laporan
    route.get("/laporan/rekap-harga", laporan::rekap_harga);
    route.get("/laporan/bandingkan-harga", laporan::bandingkan_harga);
    route.get("/laporan/rekap-permintaan", laporan::rekap_permintaan);

    // Settings
    route.get("/settings", settings_pengadaan::index);
    route.get("/settings/{settings}/edit", settings_pengadaan::edit);
    route.put("/settings/{settings}", settings_pengadaan::update);

    // Pembaruan aplikasi
    route.get("/pembaruan", pembaruan::index);
    route.post("/pembaruan/jalankan", pembaruan::jalankan);
    route.post("/pembaruan/rollback", pembaruan::rollback);
    route.get("/pembaruan/status", pembaruan::status);
    route.post("/pembaruan/backup", backup::store);
    route
        .post("/pembaruan/backup/unggah", backup::upload)
        .middleware(laravel::http::middleware::LimitUploads::megabytes(520));
    route.get("/pembaruan/backup/{nama}/unduh", backup::download);
    route.post("/pembaruan/backup/{nama}/pulihkan", backup::restore);
    route.delete("/pembaruan/backup/{nama}", backup::destroy);

    // Auth
    route.post("/logout", auth::logout);
}
