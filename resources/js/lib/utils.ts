import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatRupiah(value: number) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value);
}

export function formatNumber(value: number) {
    return new Intl.NumberFormat('id-ID').format(value);
}

export const MONTHS_ID = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];

function timePart(value: string) {
    const match = value.match(/(\d{2}):(\d{2}):(\d{2})/);

    return match ? `${match[1]}:${match[2]}:${match[3]}` : null;
}

export function formatDate(value: string | null | undefined) {
    if (!value) return '-';

    const match = value.match(/(\d{4})-(\d{2})-(\d{2})/);

    if (!match) {
        // Only a clock value was provided; show it without any ISO suffix.
        return timePart(value) ?? value;
    }

    const [, year, month, day] = match;
    const monthName = MONTHS_ID[Number(month) - 1] ?? month;

    return `${Number(day)} ${monthName} ${year}`;
}

export function formatTime(value: string | null | undefined) {
    if (!value) return '-';

    const date = formatDate(value);
    const time = timePart(value);

    if (!time) return date;

    if (date === time) return time;

    return `${date} ${time}`;
}

/** Tanggal ISO (YYYY-MM-DD) ke format "D MMMM YYYY" untuk surat resmi. */
export function formatDateShort(value: string | null | undefined) {
    if (!value) return '-';

    const match = value.match(/(\d{4})-(\d{2})-(\d{2})/);

    if (!match) return value;

    const [, year, month, day] = match;
    const monthName = MONTHS_ID[Number(month) - 1] ?? month;

    return `${Number(day)} ${monthName} ${year}`;
}
