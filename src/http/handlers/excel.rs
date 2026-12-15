use std::io::Cursor;

use calamine::{Data, Reader, open_workbook_auto_from_rs};
use laravel::Error;
use rust_xlsxwriter::{Color, Format, FormatBorder, Workbook};

#[laravel::input]
#[validate(authenticated)]
pub struct ImportExcel {
    #[validate(required, extensions("xlsx"), max_kilobytes(4096))]
    pub file: laravel::http::UploadedFile,
}

pub struct Sheet {
    pub headers: Vec<String>,
    pub rows: Vec<Vec<String>>,
}

impl Sheet {
    pub fn column(&self, name: &str) -> Option<usize> {
        let wanted = normalize(name);

        self.headers.iter().position(|header| normalize(header) == wanted)
    }

    pub fn value(&self, row: &[String], column: Option<usize>) -> String {
        column
            .and_then(|index| row.get(index))
            .map(|value| value.trim().to_string())
            .unwrap_or_default()
    }
}

pub fn export(sheet_name: &str, headers: &[&str], rows: &[Vec<String>]) -> laravel::Result<Vec<u8>> {
    let mut workbook = Workbook::new();
    let worksheet = workbook.add_worksheet();
    worksheet
        .set_name(sheet_name)
        .map_err(|error| Error::msg(error.to_string()))?;

    let header_format = Format::new()
        .set_bold()
        .set_background_color(Color::RGB(0xF3F4F6))
        .set_border(FormatBorder::Thin);

    for (index, header) in headers.iter().enumerate() {
        worksheet
            .write_string_with_format(0, index as u16, *header, &header_format)
            .map_err(|error| Error::msg(error.to_string()))?;
        worksheet
            .set_column_width(index as u16, 22)
            .map_err(|error| Error::msg(error.to_string()))?;
    }

    for (row_index, row) in rows.iter().enumerate() {
        for (column_index, value) in row.iter().enumerate() {
            worksheet
                .write_string(row_index as u32 + 1, column_index as u16, value)
                .map_err(|error| Error::msg(error.to_string()))?;
        }
    }

    worksheet
        .set_freeze_panes(1, 0)
        .map_err(|error| Error::msg(error.to_string()))?;

    workbook.save_to_buffer().map_err(|error| Error::msg(error.to_string()))
}

pub fn read(bytes: &[u8]) -> laravel::Result<Sheet> {
    let cursor = Cursor::new(bytes.to_vec());
    let mut workbook = open_workbook_auto_from_rs(cursor)
        .map_err(|error| Error::msg(format!("File Excel tidak dapat dibaca: {error}")))?;

    let range = workbook
        .worksheet_range_at(0)
        .ok_or_else(|| Error::msg("File Excel tidak memiliki worksheet."))?
        .map_err(|error| Error::msg(format!("Worksheet tidak dapat dibaca: {error}")))?;

    let mut rows = range
        .rows()
        .map(|row| row.iter().map(cell_text).collect::<Vec<String>>());

    let headers = rows
        .next()
        .ok_or_else(|| Error::msg("File Excel kosong: baris judul tidak ditemukan."))?;

    let rows = rows
        .filter(|row| row.iter().any(|value| !value.trim().is_empty()))
        .collect();

    Ok(Sheet { headers, rows })
}

fn cell_text(cell: &Data) -> String {
    match cell {
        Data::Empty => String::new(),
        Data::Float(value) if value.fract() == 0.0 => format!("{}", *value as i64),
        _ => cell.to_string().trim().to_string(),
    }
}

fn normalize(value: &str) -> String {
    value
        .trim()
        .to_lowercase()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

pub fn parse_number(value: &str) -> Option<i64> {
    let mut cleaned: String = value
        .chars()
        .filter(|character| character.is_ascii_digit() || *character == '-' || *character == '.' || *character == ',')
        .collect();

    if cleaned.is_empty() {
        return None;
    }

    if cleaned.contains(',') {
        cleaned = cleaned.replace('.', "").replace(',', ".");
    } else {
        cleaned = cleaned.replace('.', "");
    }

    cleaned.parse::<f64>().ok().map(|number| number.round() as i64)
}
