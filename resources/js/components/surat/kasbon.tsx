import { Fragment } from 'react';

import { formatDateShort, formatRupiah, MONTHS_ID } from '@/lib/utils';

export interface KasbonMeta {
    mode: 'po' | 'periode';
    jumlah_po: number;
    no_po: string | null;
    tanggal_awal: string | null;
    tanggal_akhir: string | null;
    bulan: number | null;
    periode: number | null;
    tahun: number | null;
}

export interface KasbonItem {
    id: number;
    id_barang_kontrak: string;
    nama_barang: string;
    satuan: string;
    harga_vendor: number;
    qty_po: number;
    keterangan: string | null;
}

function periodeLabel(meta: KasbonMeta) {
    if (meta.bulan == null || meta.tahun == null) return '-';

    const bulan = MONTHS_ID[meta.bulan - 1] ?? meta.bulan;
    const romawi = meta.periode === 2 ? 'II' : 'I';

    return `${bulan} ${romawi} ${meta.tahun}`;
}

function tanggalPoLabel(meta: KasbonMeta) {
    if (!meta.tanggal_awal) return '-';
    if (!meta.tanggal_akhir || meta.tanggal_awal === meta.tanggal_akhir) {
        return formatDateShort(meta.tanggal_awal);
    }

    return `${formatDateShort(meta.tanggal_awal)} s/d ${formatDateShort(meta.tanggal_akhir)}`;
}

function todayLabel() {
    const now = new Date();
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    return formatDateShort(iso);
}

/** Rekap Kasbon Pengadaan — dipakai untuk cetak kasbon dari pilihan PO atau periode. */
export function KasbonSheet({ items, meta }: { items: KasbonItem[]; meta: KasbonMeta }) {
    const grandTotal = items.reduce((sum, item) => sum + item.harga_vendor * item.qty_po, 0);

    const info: Array<[string, string]> =
        meta.mode === 'po'
            ? [
                  ['Tanggal PO', tanggalPoLabel(meta)],
                  ['Jumlah PO', String(meta.jumlah_po)],
                  ['No PO', meta.no_po || '-'],
              ]
            : [
                  ['Periode', periodeLabel(meta)],
                  ['Jumlah PO', String(meta.jumlah_po)],
              ];

    return (
        <>
            {/* ====== Judul dokumen (rata kiri) ====== */}
            <div className="kasbon-head">
                <div className="kasbon-title">REKAP PENGAJUAN KASBON PENGADAAN ATK</div>
            </div>

            {/* ====== Metadata (tanpa garis, titik dua sejajar) ====== */}
            <div className="kasbon-info">
                {info.map(([label, value]) => (
                    <Fragment key={label}>
                        <span className="lbl">{label}</span>
                        <span className="sep">:</span>
                        <span className="val">{value}</span>
                    </Fragment>
                ))}
            </div>

            {/* ====== Tabel rekap barang ====== */}
            <table className="kasbon-table">
                <thead>
                    <tr>
                        <th className="center col-no">No.</th>
                        <th className="left col-desc">Deskripsi Produk</th>
                        <th className="center col-qty">Qty</th>
                        <th className="center col-satuan">Satuan</th>
                        <th className="right col-harga">Harga/Satuan (Rp)</th>
                        <th className="right col-total">Total Harga (Rp)</th>
                    </tr>
                </thead>
                <tbody>
                    {items.map((item, index) => (
                        <tr key={item.id}>
                            <td className="center tabular-nums">{index + 1}</td>
                            <td className="left">
                                <div className="kasbon-desc-name">{item.nama_barang}</div>
                                <div className="kasbon-desc-code">
                                    Kode: {item.id_barang_kontrak}
                                    {item.keterangan ? ` — ${item.keterangan}` : ''}
                                </div>
                            </td>
                            <td className="center tabular-nums">{item.qty_po}</td>
                            <td className="center">{item.satuan}</td>
                            <td className="right tabular-nums">{formatRupiah(item.harga_vendor)}</td>
                            <td className="right tabular-nums">{formatRupiah(item.harga_vendor * item.qty_po)}</td>
                        </tr>
                    ))}
                    <tr>
                        <td colSpan={5} className="right kasbon-grand-label">
                            Grand Total
                        </td>
                        <td className="right kasbon-grand-value tabular-nums">{formatRupiah(grandTotal)}</td>
                    </tr>
                </tbody>
            </table>

            {/* ====== Blok tanda tangan (kanan bawah) ====== */}
            <div className="kasbon-sign">
                <div className="kasbon-sign-block">
                    <div>Madiun, {todayLabel()}</div>
                    <div>Yang Mengajukan</div>
                    <div className="kasbon-sign-space" />
                    <div className="kasbon-sign-dots">........................................</div>
                </div>
            </div>
        </>
    );
}
