import { formatDateShort, formatRupiah } from '@/lib/utils';
import { namaBulan, periodeRomawi, todayLabel } from '@/lib/periode';

export interface TagihanPeriode {
    bulan: number;
    periode: number;
    tahun: number;
}

export interface TagihanItem {
    id: number;
    kode_barang_kontrak: string;
    nama_barang: string;
    satuan: string;
    qty_kirim: number;
    harga_kontrak: number;
    keterangan: string | null;
}

export interface TagihanRekap {
    periode: TagihanPeriode;
    items: TagihanItem[];
    total: number;
    jumlah_sjn: number;
    tanggal_mulai: string;
    tanggal_selesai: string;
    terpilih: boolean;
}

/** Label periode, mis. "DESEMBER I TAHUN 2026" atau "DESEMBER TAHUN 2026" untuk 1 bulan penuh. */
export function permintaanLabel(periode: TagihanPeriode) {
    const romawi = periode.periode === 3 ? '' : ` ${periodeRomawi(periode.periode)}`;

    return `${namaBulan(periode.bulan).toUpperCase()}${romawi} TAHUN ${periode.tahun}`;
}

/** Teks PERMINTAAN: rentang tanggal nyata bila SJN dipilih, selain itu label periode. */
function permintaanText(rekap: TagihanRekap) {
    if (!rekap.terpilih) {
        return permintaanLabel(rekap.periode);
    }

    const mulai = formatDateShort(rekap.tanggal_mulai).toUpperCase();

    if (rekap.tanggal_mulai === rekap.tanggal_selesai) {
        return mulai;
    }

    return `${mulai} S/D ${formatDateShort(rekap.tanggal_selesai).toUpperCase()}`;
}

/** Badan dokumen Tagihan ATK PT INKA. */
export function TagihanSheet({ rekap }: { rekap: TagihanRekap }) {
    return (
        <>
            {/* ====== Judul & periode (rata kiri) ====== */}
            <div className="tagihan-head">
                <div className="tagihan-title">TAGIHAN ATK PT INKA</div>
                <div className="tagihan-meta">
                    <span className="lbl">PERMINTAAN</span>
                    <span className="sep">:</span>
                    <span className="val">{permintaanText(rekap)}</span>
                </div>
            </div>

            {/* ====== Tabel rincian barang ====== */}
            <table className="tagihan-table">
                <thead>
                    <tr>
                        <th className="center col-no">No.</th>
                        <th className="left col-desc">Deskripsi Produk</th>
                        <th className="center col-qty">Qty</th>
                        <th className="center col-satuan">Sat</th>
                        <th className="right col-harga">Harga/Satuan (Rp)</th>
                        <th className="right col-total">Total Harga (Rp)</th>
                    </tr>
                </thead>
                <tbody>
                    {rekap.items.map((item, index) => (
                        <tr key={item.id}>
                            <td className="center tabular-nums">{index + 1}</td>
                            <td className="left">
                                <div className="tagihan-desc-name">{item.nama_barang}</div>
                                <div className="tagihan-desc-code">
                                    Kode: {item.kode_barang_kontrak}
                                    {item.keterangan ? ` — ${item.keterangan}` : ''}
                                </div>
                            </td>
                            <td className="center tabular-nums">{item.qty_kirim}</td>
                            <td className="center">{item.satuan}</td>
                            <td className="right tabular-nums">{formatRupiah(item.harga_kontrak)}</td>
                            <td className="right tabular-nums">{formatRupiah(item.harga_kontrak * item.qty_kirim)}</td>
                        </tr>
                    ))}
                    <tr>
                        <td colSpan={5} className="right tagihan-grand-label">
                            Grand Total
                        </td>
                        <td className="right tagihan-grand-value tabular-nums">{formatRupiah(rekap.total)}</td>
                    </tr>
                </tbody>
            </table>

            {/* ====== Blok tanda tangan (kanan bawah) ====== */}
            <div className="tagihan-sign">
                <div className="tagihan-sign-block">
                    <div>Madiun, {todayLabel()}</div>
                    <div>Koperasi Jasa Pegawai Industri Kereta Api</div>
                    <div>Staf Pengadaan Barang</div>
                    <div className="tagihan-sign-space" />
                    <div>( ........................................ )</div>
                </div>
            </div>
        </>
    );
}
