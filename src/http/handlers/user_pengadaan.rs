use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::models::UserPengadaan;

#[laravel::input(fills = UserPengadaan)]
#[validate(authenticated)]
pub struct NewUserPengadaan {
    #[validate(required, max_length(50))]
    pub username: String,
    #[validate(required, min_length(6))]
    pub password: String,
    #[validate(required, max_length(255))]
    pub nama: String,
    #[validate(required, max_length(50))]
    pub role: String,
}

#[laravel::query]
pub struct IndexQuery {
    pub q: Option<String>,
    pub per_page: Option<u64>,
}

pub async fn index(Query(query): Query<IndexQuery>) -> laravel::Result<Page> {
    let per_page = query.per_page.unwrap_or(20).clamp(5, 100);

    let mut users = UserPengadaan::query();

    if let Some(q) = query.q.as_deref().map(str::trim).filter(|q| !q.is_empty()) {
        users = users.filter(
            laravel::db::col("username").contains(q)
                | laravel::db::col("nama").contains(q)
                | laravel::db::col("role").contains(q),
        );
    }

    let users = users.order_by("nama").paginate(per_page).await?.with_query_string();

    Ok(inertia::render("User/Index", props! { users }))
}

pub async fn show(user: UserPengadaan) -> Page {
    inertia::render("User/Show", props! { user })
}

pub async fn create() -> Page {
    let user = serde_json::json!({
        "username": "",
        "password": "",
        "nama": "",
        "role": "admin"
    });
    inertia::render("User/Form", props! { user })
}

pub async fn store(Valid(input): Valid<NewUserPengadaan>) -> laravel::Result<Redirect> {
    create!(UserPengadaan { ..input }).await?;

    inertia::flash("toast", "User berhasil ditambahkan.")?;

    Ok(redirect!(index))
}

pub async fn edit(user: UserPengadaan) -> Page {
    inertia::render("User/Form", props! { user })
}

pub async fn update(mut user: UserPengadaan, Valid(input): Valid<NewUserPengadaan>) -> laravel::Result<Redirect> {
    laravel::model::update!(user { ..input }).await?;

    inertia::flash("toast", "User berhasil diperbarui.")?;

    Ok(redirect!(index))
}

pub async fn destroy(user: UserPengadaan) -> laravel::Result<Redirect> {
    user.delete().await?;

    inertia::flash("toast", "User berhasil dihapus.")?;

    Ok(redirect!(index))
}
