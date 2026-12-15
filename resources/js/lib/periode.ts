import { MONTHS_ID, formatDateShort } from './utils';

const ROMAN_MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function romanMonth(bulan: number) {
    return ROMAN_MONTHS[bulan - 1] ?? String(bulan);
}

export function periodeRomawi(periode: number) {
    return periode === 2 ? 'II' : 'I';
}

/** Label periode: I, II, atau "1 BULAN PENUH". */
export function periodeLabel(periode: number) {
    return periode === 3 ? '1 BULAN PENUH' : `PERIODE ${periodeRomawi(periode)}`;
}

export function namaBulan(bulan: number) {
    return MONTHS_ID[bulan - 1] ?? String(bulan);
}

/** Tanggal hari ini dalam format ISO lokal (YYYY-MM-DD). */
export function todayIso() {
    const now = new Date();
    const bulan = String(now.getMonth() + 1).padStart(2, '0');
    const hari = String(now.getDate()).padStart(2, '0');

    return `${now.getFullYear()}-${bulan}-${hari}`;
}

/** Label tanggal cetak, mis. "14 Desember 2026". */
export function todayLabel() {
    return formatDateShort(todayIso());
}
