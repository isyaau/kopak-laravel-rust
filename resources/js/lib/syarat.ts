import { formatDateShort } from '@/lib/utils';

export interface SyaratSource {
    tanggal_kirim?: string | null;
    skema_pembayaran?: string | null;
    ppn?: number | null;
    pakai_ppn?: boolean | null;
}

/** Template syarat & ketentuan default untuk surat PO. */
export function defaultSyarat(source: SyaratSource): string[] {
    const ppn = source.pakai_ppn ? (source.ppn ?? 0) : 0;

    return [
        `Harga sudah termasuk PPN ${ppn}%`,
        `Jadwal Pengiriman : ${source.tanggal_kirim ? formatDateShort(source.tanggal_kirim) : '-'}`,
        `Pembayaran : ${source.skema_pembayaran?.trim() || '-'}`,
    ];
}

/** Baca daftar syarat tersimpan (JSON array). `null`/tidak valid = pakai default. */
export function parseSyarat(raw: string | null | undefined): string[] | null {
    if (!raw) return null;

    try {
        const parsed: unknown = JSON.parse(raw);

        if (!Array.isArray(parsed)) return null;

        return parsed.filter((term): term is string => typeof term === 'string');
    } catch {
        return null;
    }
}
