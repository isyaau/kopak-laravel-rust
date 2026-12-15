import { Fragment } from 'react';

import { SuratContent } from '@/components/layout/print-modal';
import { formatDateShort } from '@/lib/utils';

export interface SuratJalanData {
    id: number;
    no_permintaan: string;
    tanggal: string;
    no_sjn: string;
    tanggal_kirim: string;
    kepada: string | null;
    no_spk: string | null;
    tanggal_spk: string | null;
    divisi: string | null;
}

export interface SuratJalanItem {
    id: number;
    kode_barang_kontrak: string;
    kode_barang: string;
    nama_barang: string;
    satuan: string;
    harga_vendor: number;
    harga_kontrak: number;
    qty_permintaan: number;
    qty_kirim: number;
    keterangan: string | null;
}

/** Badan Surat Jalan (SJN) KOPINKA — dipakai untuk cetak tunggal & massal. */
export function SuratJalanSheet({ pengiriman, detail }: { pengiriman: SuratJalanData; detail: SuratJalanItem[] }) {
    return (
        <>
            {/* ====== Header surat: judul + identitas koperasi (rata kiri) ======
                 Logo KOPINKA tidak digambar di sini karena sudah ada di kop surat. */}
            <div className="sjn-head">
                <div className="sjn-title">SURAT JALAN</div>
                <div className="sjn-org">KOPERASI JASA PEGAWAI INDUSTRI KERETA API</div>
                <div className="sjn-address">Jl. Diponegoro No. 2A Madiun</div>
                <div className="sjn-contact">Email: kopinkamadiun@gmail.com | Telp. 0351-469698 WA 08113645100</div>
            </div>

            {/* ====== Metadata surat (tanpa garis, titik dua sejajar) ====== */}
            <div className="sjn-info">
                {[
                    ['No. SJN', pengiriman.no_sjn],
                    ['No. Memo', pengiriman.no_permintaan],
                    ['Kepada', pengiriman.kepada || '-'],
                    ['Tanggal Kirim', formatDateShort(pengiriman.tanggal_kirim)],
                    ['No. SPK/PO', pengiriman.no_spk || '-'],
                    ['Tanggal SPK/PO', pengiriman.tanggal_spk ? formatDateShort(pengiriman.tanggal_spk) : '-'],
                    ['Divisi', pengiriman.divisi || '-'],
                ].map(([label, value]) => (
                    <Fragment key={label}>
                        <span className="lbl">{label}</span>
                        <span className="sep">:</span>
                        <span className="val">{value}</span>
                    </Fragment>
                ))}
            </div>

            {/* ====== Tabel barang: 6 kolom, border penuh, header biru muda ====== */}
            <SuratContent>
                <table className="sjn-table">
                    <thead>
                        <tr>
                            <th className="left col-nama">Nama Barang</th>
                            <th className="center col-qty-permintaan">Qty Permintaan</th>
                            <th className="center col-qty-kirim">Qty Kirim</th>
                            <th className="center col-satuan">Satuan</th>
                            <th className="left col-ket">Keterangan</th>
                            <th className="center col-check">Check</th>
                        </tr>
                    </thead>
                    <tbody>
                        {detail.map((item) => (
                            <tr key={item.id}>
                                <td className="left col-nama">{item.nama_barang}</td>
                                <td className="center col-qty-permintaan tabular-nums">{item.qty_permintaan}</td>
                                <td className="center col-qty-kirim tabular-nums">{item.qty_kirim}</td>
                                <td className="center col-satuan">{item.satuan}</td>
                                <td className="left col-ket">{item.keterangan || ''}</td>
                                <td className="center col-check" />
                            </tr>
                        ))}
                    </tbody>
                </table>
            </SuratContent>

            {/* ====== Blok tanda tangan: 2 kolom sejajar ====== */}
            <div className="sjn-sign">
                <div className="sjn-sign-line">
                    <div className="place-date">&nbsp;</div>
                    <div className="label">Penerima</div>
                    <div className="dots">........................................</div>
                </div>
                <div className="sjn-sign-line">
                    <div className="place-date">Madiun, {formatDateShort(pengiriman.tanggal_kirim)}</div>
                    <div className="label">Yang Menyerahkan</div>
                    <div className="dots">........................................</div>
                </div>
            </div>
        </>
    );
}
