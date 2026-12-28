import { Fragment } from 'react';

import { formatDateShort, formatRupiah } from '@/lib/utils';
import { defaultSyarat, parseSyarat } from '@/lib/syarat';

export interface PurchaseOrderData {
    id: number;
    no_po: string;
    tanggal_po: string;
    id_permintaan: number;
    id_supplier: number;
    tanggal_kirim: string | null;
    skema_pembayaran: string;
    ppn: number;
    pakai_ppn: boolean;
    syarat_ketentuan: string | null;
}

export interface PurchaseOrderItem {
    id: number;
    id_barang_kontrak: string;
    id_barang: number;
    nama_barang: string;
    id_supplier: number;
    harga_kontrak: number;
    harga_vendor: number;
    qty_po: number;
    keterangan: string | null;
}

export interface PurchaseOrderSupplier {
    id: number;
    nama_supplier: string;
    nama_perusahaan?: string;
    alamat?: string;
    telepon?: string;
}

export interface PurchaseOrderBarang {
    kode_barang: string;
    nama_barang: string;
    satuan: string;
}

const SIGNATURE_DOTS = '........................................';

/** Badan Purchase Order (PO) KOPINKA — dipakai untuk cetak tunggal & massal. */
export function PurchaseOrderSheet({
    pembelian,
    detail,
    supplier,
    barang_pengadaan,
    pekerjaan,
}: {
    pembelian: PurchaseOrderData;
    detail: PurchaseOrderItem[];
    supplier: PurchaseOrderSupplier[];
    barang_pengadaan: PurchaseOrderBarang[];
    pekerjaan: string;
}) {
    const supplierLabel = supplier.find((item) => item.id === pembelian.id_supplier)?.nama_supplier ?? '-';
    const vendor = supplier.find((item) => item.id === pembelian.id_supplier);
    const vendorName = vendor?.nama_perusahaan || vendor?.nama_supplier || supplierLabel;
    const satuanLabel = (kode: string) => barang_pengadaan.find((item) => item.kode_barang === kode)?.satuan ?? '-';
    const totalNilai = detail.reduce((sum, item) => sum + item.harga_vendor * item.qty_po, 0);
    const terms = parseSyarat(pembelian.syarat_ketentuan) ?? defaultSyarat(pembelian);

    return (
        <>
            {/* ====== Judul dokumen (rata tengah) ====== */}
            <div className="po-head">
                <div className="po-title">PURCHASE ORDER</div>
                <div className="po-org">KOPERASI JASA PEGAWAI INDUSTRI KERETA API</div>
            </div>

            {/* ====== Metadata PO (tanpa garis, titik dua sejajar) ====== */}
            <div className="po-info">
                {[
                    ['No. PO', pembelian.no_po],
                    ['Pekerjaan', pekerjaan],
                    ['Tanggal', formatDateShort(pembelian.tanggal_po)],
                ].map(([label, value]) => (
                    <Fragment key={label}>
                        <span className="lbl">{label}</span>
                        <span className="sep">:</span>
                        <span className="val">{value}</span>
                    </Fragment>
                ))}
            </div>

            {/* ====== Dua kotak informasi: vendor & alamat pengiriman ====== */}
            <div className="po-boxes">
                <div className="po-box">
                    <div className="po-box-title">VENDOR</div>
                    <div className="po-box-body">
                        <div className="po-box-name">{vendorName}</div>
                        <div>{vendor?.alamat || '-'}</div>
                        <div>Telp. {vendor?.telepon || '-'}</div>
                    </div>
                </div>
                <div className="po-box">
                    <div className="po-box-title">ALAMAT PENGIRIMAN</div>
                    <div className="po-box-body">
                        <div>Koperasi Jasa Pegawai Industri Kereta Api</div>
                        <div>Jl. Diponegoro No. 2A Kelurahan Oro Oro Ombo</div>
                        <div>Kecamatan Kartoharjo Kota Madiun</div>
                        <div>Telp. 0351-469698 / +62 8113615004</div>
                    </div>
                </div>
            </div>

            {/* ====== Pengantar & tabel rincian barang ====== */}
            <p className="po-intro">Mohon untuk dikirimkan barang sebagai berikut:</p>
            <table className="po-table">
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
                    {detail.map((item, index) => (
                        <tr key={item.id}>
                            <td className="center tabular-nums">{index + 1}</td>
                            <td className="left">
                                <div className="po-desc-name">{item.nama_barang}</div>
                                <div className="po-desc-code">
                                    Kode: {item.id_barang_kontrak}
                                    {item.keterangan ? ` — ${item.keterangan}` : ''}
                                </div>
                            </td>
                            <td className="center tabular-nums">{item.qty_po}</td>
                            <td className="center">{satuanLabel(item.id_barang_kontrak)}</td>
                            <td className="right tabular-nums">{formatRupiah(item.harga_vendor)}</td>
                            <td className="right tabular-nums">{formatRupiah(item.harga_vendor * item.qty_po)}</td>
                        </tr>
                    ))}
                    <tr>
                        <td colSpan={5} className="right po-subtotal-label">
                            Sub Total
                        </td>
                        <td className="right po-subtotal-value tabular-nums">{formatRupiah(totalNilai)}</td>
                    </tr>
                </tbody>
            </table>

            {/* ====== Syarat, ketentuan, dan tanda tangan: jaga tetap satu blok ====== */}
            <div className="po-after-table">
                {/* ====== Syarat dan ketentuan (bernomor) ====== */}
                <div className="po-syarat">
                    <div className="po-syarat-title">Syarat dan Ketentuan</div>
                    <ol className="po-syarat-list">
                        {terms.map((term, index) => (
                            <li key={index} className="po-syarat-item">
                                <span className="po-syarat-number">{index + 1}.</span>
                                <span>{term || '\u00A0'}</span>
                            </li>
                        ))}
                    </ol>
                </div>

                {/* ====== Blok tanda tangan: 2 kolom sejajar ====== */}
                <div className="po-sign">
                    <div className="po-sign-block">
                        <div className="po-sign-head">
                            <div>Pemohon</div>
                        </div>
                        <div className="po-sign-dash">{SIGNATURE_DOTS}</div>
                        <div className="po-sign-name">{vendorName}</div>
                    </div>
                    <div className="po-sign-block">
                        <div className="po-sign-head">
                            <div>Koperasi Jasa Pegawai Industri Kereta Api</div>
                            <div>KETUA</div>
                        </div>
                        <div className="po-sign-dash">{SIGNATURE_DOTS}</div>
                        <div className="po-sign-name po-sign-name--bold">Drs. BUDI WAHJUNATO</div>
                    </div>
                </div>
            </div>
        </>
    );
}
