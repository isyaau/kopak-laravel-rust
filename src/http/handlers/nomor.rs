use crate::models::{BarangPengadaan, Kategori};

pub fn roman_month(month: u32) -> &'static str {
    match month {
        1 => "I",
        2 => "II",
        3 => "III",
        4 => "IV",
        5 => "V",
        6 => "VI",
        7 => "VII",
        8 => "VIII",
        9 => "IX",
        10 => "X",
        11 => "XI",
        _ => "XII",
    }
}

pub fn kategori_token(nama: &str) -> String {
    let words: Vec<&str> = nama
        .split(|c: char| !c.is_alphanumeric())
        .filter(|word| !word.is_empty())
        .collect();

    let token = if words.len() <= 1 {
        words.first().map(|word| word.to_string()).unwrap_or_default()
    } else {
        words.iter().filter_map(|word| word.chars().next()).collect::<String>()
    };

    let token = token.to_uppercase();

    if token.is_empty() { "ATK".to_string() } else { token }
}

pub fn document_suffix(kategori: &str, tanggal: &str) -> String {
    let mut parts = tanggal.split('-');
    let year = parts.next().unwrap_or("2026");
    let month = parts.next().and_then(|value| value.parse::<u32>().ok()).unwrap_or(1);

    format!("/{kategori}/P1/KOPINKA/{}/{year}", roman_month(month))
}

pub fn memo_suffix(tanggal: &str) -> String {
    let mut parts = tanggal.split('-');
    let year = parts.next().unwrap_or("2026");
    let month = parts.next().and_then(|value| value.parse::<u32>().ok()).unwrap_or(1);

    format!("/{}/{year}", roman_month(month))
}

pub async fn kategori_token_for_kontrak(kode: Option<String>) -> laravel::Result<String> {
    if let Some(kode) = kode
        && let Some(barang) = BarangPengadaan::query()
            .filter(laravel::db::col("kode_barang").eq(kode))
            .first()
            .await?
        && let Some(kategori) = Kategori::query()
            .filter(laravel::db::col("id").eq(barang.id_kategori))
            .first()
            .await?
    {
        return Ok(kategori_token(&kategori.nama_kategori));
    }

    Ok("ATK".to_string())
}

fn sequence_of(value: &str, prefix: &str) -> Option<u32> {
    let marker = format!("{prefix}-");

    value.strip_prefix(&marker)?.split('/').next()?.parse().ok()
}

pub fn sequence_of_any(value: &str, prefixes: &[&str]) -> Option<u32> {
    prefixes.iter().find_map(|prefix| sequence_of(value, prefix))
}

pub fn parse_sequence(value: &str) -> Option<u32> {
    value.trim().parse::<u32>().ok().filter(|sequence| *sequence > 0)
}

pub fn format_number(prefix: &str, sequence: u32, suffix: &str) -> String {
    format!("{prefix}-{sequence:03}{suffix}")
}

pub fn sequence_taken(existing: &[String], prefix: &str, sequence: u32) -> bool {
    existing
        .iter()
        .any(|value| sequence_of(value, prefix) == Some(sequence))
}

pub fn next_sequence(existing: &[String], prefix: &str) -> u32 {
    existing
        .iter()
        .filter_map(|value| sequence_of(value, prefix))
        .max()
        .unwrap_or(0)
        + 1
}

pub fn next_free_sequence(existing: &[String], prefix: &str, start: u32) -> u32 {
    let mut sequence = start.max(1);

    while sequence_taken(existing, prefix, sequence) {
        sequence += 1;
    }

    sequence
}

pub fn generate_number(existing: &[String], prefix: &str, suffix: &str) -> String {
    let mut sequence = next_sequence(existing, prefix);

    loop {
        let candidate = format_number(prefix, sequence, suffix);

        if !existing.iter().any(|value| value == &candidate) {
            return candidate;
        }

        sequence += 1;
    }
}
