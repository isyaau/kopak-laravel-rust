use std::collections::HashMap;

use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde_json::json;

use crate::models::{BarangPermintaan, DetailBarangPermintaan, DetailPengiriman, PengirimanBarang, User};

pub struct HandleInertiaRequests;

async fn permintaan_belum_tuntas() -> laravel::Result<i64> {
    let permintaan = BarangPermintaan::query().get().await?;
    let detail = DetailBarangPermintaan::query().get().await?;
    let pengiriman = PengirimanBarang::query().get().await?;
    let detail_pengiriman = DetailPengiriman::query().get().await?;

    let mut qty_per_permintaan: HashMap<u64, i64> = HashMap::new();
    for item in &detail {
        *qty_per_permintaan.entry(item.id_permintaan).or_default() += item.qty;
    }

    let mut qty_per_pengiriman: HashMap<u64, i64> = HashMap::new();
    for item in &detail_pengiriman {
        *qty_per_pengiriman.entry(item.id_pengiriman).or_default() += item.qty_kirim;
    }

    let mut kirim_per_memo: HashMap<String, i64> = HashMap::new();
    for item in &pengiriman {
        *kirim_per_memo.entry(item.no_permintaan.clone()).or_default() +=
            qty_per_pengiriman.get(&item.id).copied().unwrap_or(0);
    }

    Ok(permintaan
        .iter()
        .filter(|item| {
            let qty = qty_per_permintaan.get(&item.id).copied().unwrap_or(0);
            let dikirim = kirim_per_memo.get(&item.nomor_nemo).copied().unwrap_or(0);

            dikirim < qty
        })
        .count() as i64)
}

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user: Option<User> = request.user().await?;
        let year = laravel::now().date().year();
        let permintaan_belum_tuntas = if user.is_some() {
            permintaan_belum_tuntas().await?
        } else {
            0
        };

        Ok(props! {
            name => laravel::config().app.name.clone(),
            appVersion => env!("CARGO_PKG_VERSION"),
            frameworkVersion => laravel::VERSION,
            year,
            permintaanBelumTuntas => permintaan_belum_tuntas,
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
            auth => json!({ "user": user }),
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
