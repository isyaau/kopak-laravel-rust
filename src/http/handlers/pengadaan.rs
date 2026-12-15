use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::models::{Atk, ItemPengadaan, Penerima, Pengadaan, User};

#[laravel::input(fills = Pengadaan)]
#[validate(authenticated)]
pub struct NewPengadaan {
    #[validate(required, max_length(50))]
    pub no_surat: String,
    #[validate(required)]
    pub tanggal_pengajuan: String,
    #[validate(max_length(50))]
    pub no_pengadaan: Option<String>,
    #[validate(max_length(50))]
    pub tanggal_pengadaan: Option<String>,
    #[validate(required)]
    pub pengaju_id: u64,
    #[validate(max_length(500))]
    pub keterangan: Option<String>,
}

#[laravel::input]
#[derive(Clone)]
pub struct NewItemPengadaan {
    #[validate(required)]
    pub atk_id: u64,
    #[validate(required)]
    pub jumlah: i64,
    #[validate(required)]
    pub harga_satuan: i64,
    #[validate(max_length(500))]
    pub keterangan: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct CreatePengadaanWithItems {
    pub pengadaan: NewPengadaan,
    #[validate(max_items(100))]
    pub items: Vec<NewItemPengadaan>,
}

#[laravel::query]
#[derive(serde::Serialize)]
pub struct PengadaanFilters {
    pub status: Option<String>,
    pub tanggal_from: Option<String>,
    pub tanggal_to: Option<String>,
    pub per_page: Option<u64>,
}

pub async fn index(Query(filters): Query<PengadaanFilters>) -> laravel::Result<Page> {
    let mut query = Pengadaan::query().with(Pengadaan::pengaju);

    if let Some(status) = &filters.status {
        query = query.filter(laravel::db::col("status").eq(status.as_str()));
    }
    if let Some(from) = &filters.tanggal_from {
        query = query.filter(laravel::db::col("tanggal_pengajuan").ge(from.as_str()));
    }
    if let Some(to) = &filters.tanggal_to {
        query = query.filter(laravel::db::col("tanggal_pengajuan").le(to.as_str()));
    }

    let per_page = filters.per_page.unwrap_or(20).clamp(5, 100);
    let pengadaans = query
        .order_by("created_at")
        .paginate(per_page)
        .await?
        .with_query_string();

    Ok(inertia::render("Pengadaan/Index", props! { pengadaans, filters }))
}

pub async fn show(pengadaan: Pengadaan) -> laravel::Result<Page> {
    let pengadaan = Pengadaan::query()
        .with(Pengadaan::pengaju)
        .find(&pengadaan.id)
        .await?
        .unwrap_or(pengadaan);
    let items = ItemPengadaan::query()
        .filter(laravel::db::col("pengadaan_id").eq(pengadaan.id))
        .get()
        .await?;

    Ok(inertia::render("Pengadaan/Show", props! { pengadaan, items }))
}

pub async fn create() -> laravel::Result<Page> {
    let atk_list = Atk::query().filter(laravel::db::col("aktif").eq(true)).get().await?;
    let penerima = Penerima::query()
        .filter(laravel::db::col("aktif").eq(true))
        .get()
        .await?;

    let tanggal_hari_ini = laravel::now().format("%Y-%m-%d").to_string();
    let pengadaan = serde_json::json!({
        "no_surat": "",
        "tanggal_pengajuan": tanggal_hari_ini,
        "no_pengadaan": "",
        "tanggal_pengadaan": "",
        "status": "pending",
        "total_nilai": 0,
        "keterangan": "",
        "pengaju_id": 0,
    });

    Ok(inertia::render(
        "Pengadaan/Form",
        props! { atk_list, penerima, pengadaan },
    ))
}

pub async fn store(Valid(input): Valid<CreatePengadaanWithItems>) -> laravel::Result<Redirect> {
    let mut total = 0;
    let items = input.items.clone();

    for item in &items {
        total += item.jumlah * item.harga_satuan;
    }

    let pengadaan = create!(Pengadaan {
        no_surat: input.pengadaan.no_surat.clone(),
        tanggal_pengajuan: input.pengadaan.tanggal_pengajuan.clone(),
        no_pengadaan: input.pengadaan.no_pengadaan.clone(),
        tanggal_pengadaan: input.pengadaan.tanggal_pengadaan.clone(),
        status: "pending".to_string(),
        total_nilai: total,
        keterangan: input.pengadaan.keterangan.clone(),
        pengaju_id: input.pengadaan.pengaju_id,
        disetujui_oleh_id: None,
    })
    .await?;

    for item in items {
        let subtotal = item.jumlah * item.harga_satuan;
        create!(ItemPengadaan {
            pengadaan_id: pengadaan.id,
            atk_id: item.atk_id,
            jumlah: item.jumlah,
            harga_satuan: item.harga_satuan,
            subtotal,
            keterangan: item.keterangan,
        })
        .await?;
    }

    inertia::flash("toast", "Pengadaan berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn edit(pengadaan: Pengadaan, Authenticated(user): Authenticated<User>) -> laravel::Result<Page> {
    let atk_list = Atk::query().filter(laravel::db::col("aktif").eq(true)).get().await?;
    let penerima = Penerima::query()
        .filter(laravel::db::col("aktif").eq(true))
        .get()
        .await?;
    let items = ItemPengadaan::query()
        .filter(laravel::db::col("pengadaan_id").eq(pengadaan.id))
        .get()
        .await?;

    Ok(inertia::render(
        "Pengadaan/Form",
        props! {
            pengadaan,
            atk_list,
            penerima,
            items,
            user
        },
    ))
}

pub async fn update(
    mut pengadaan: Pengadaan,
    Valid(input): Valid<CreatePengadaanWithItems>,
) -> laravel::Result<Redirect> {
    let mut total = 0;
    let items = input.items.clone();

    for item in &items {
        total += item.jumlah * item.harga_satuan;
    }

    laravel::model::update!(pengadaan {
        no_surat: input.pengadaan.no_surat,
        tanggal_pengajuan: input.pengadaan.tanggal_pengajuan,
        no_pengadaan: input.pengadaan.no_pengadaan,
        tanggal_pengadaan: input.pengadaan.tanggal_pengadaan,
        keterangan: input.pengadaan.keterangan,
        pengaju_id: input.pengadaan.pengaju_id,
        total_nilai: total,
    })
    .await?;

    ItemPengadaan::query()
        .filter(laravel::db::col("pengadaan_id").eq(pengadaan.id))
        .delete()
        .await?;

    for item in items {
        let subtotal = item.jumlah * item.harga_satuan;
        create!(ItemPengadaan {
            pengadaan_id: pengadaan.id,
            atk_id: item.atk_id,
            jumlah: item.jumlah,
            harga_satuan: item.harga_satuan,
            subtotal,
            keterangan: item.keterangan,
        })
        .await?;
    }

    inertia::flash("toast", "Pengadaan berhasil diperbarui.")?;

    Ok(redirect!(index))
}

pub async fn destroy(pengadaan: Pengadaan) -> laravel::Result<Redirect> {
    ItemPengadaan::query()
        .filter(laravel::db::col("pengadaan_id").eq(pengadaan.id))
        .delete()
        .await?;

    pengadaan.delete().await?;

    inertia::flash("toast", "Pengadaan berhasil dihapus.")?;

    Ok(redirect!(index))
}
