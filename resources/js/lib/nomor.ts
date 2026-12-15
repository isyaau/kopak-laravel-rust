const ROMAN_MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function romanMonth(date: string): string {
    const month = Number(date.split('-')[1]);
    const fallback = new Date().getMonth() + 1;
    const index = (Number.isFinite(month) && month >= 1 && month <= 12 ? month : fallback) - 1;

    return ROMAN_MONTHS[index] ?? 'I';
}

export function documentYear(date: string): string {
    return date.split('-')[0] || String(new Date().getFullYear());
}

export function kategoriToken(nama: string): string {
    const words = nama.split(/[^a-zA-Z0-9]+/).filter(Boolean);
    const token = words.length <= 1 ? (words[0] ?? '') : words.map((word) => word[0]).join('');

    return (token || 'ATK').toUpperCase();
}

export function previewDocumentNumber(
    prefix: 'PO' | 'SJN',
    sequence: string | number,
    date: string,
    kategori: string,
): string {
    const raw = String(sequence).trim();
    const padded = raw ? raw.padStart(3, '0') : '...';
    const token = kategori ? kategoriToken(kategori) : 'ATK';

    return `${prefix}-${padded}/${token}/P1/KOPINKA/${romanMonth(date)}/${documentYear(date)}`;
}

export function previewMemoNumber(sequence: string | number, date: string): string {
    const raw = String(sequence).trim();
    const padded = raw ? raw.padStart(3, '0') : '...';

    return `MEMO-${padded}/${romanMonth(date)}/${documentYear(date)}`;
}
