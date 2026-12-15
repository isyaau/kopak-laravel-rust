import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DetailModal } from '@/components/layout/detail-modal';
import { PrintModal } from '@/components/layout/print-modal';
import { PurchaseOrderSheet } from '@/components/surat/purchase-order';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate, formatRupiah } from '@/lib/utils';

interface Pembelian {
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

interface Detail {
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

interface Supplier {
    id: number;
    nama_supplier: string;
    nama_perusahaan?: string;
    alamat?: string;
    telepon?: string;
}

interface BarangPengadaan {
    kode_barang: string;
    nama_barang: string;
    satuan: string;
}

interface Permintaan {
    id: number;
    nomor_nemo: string;
}

interface Props {
    pembelian: Pembelian;
    detail: Detail[];
    supplier: Supplier[];
    barang_pengadaan: BarangPengadaan[];
    permintaan: Permintaan | null;
    pekerjaan: string;
}

export default function Show({ pembelian, detail, supplier, barang_pengadaan, permintaan, pekerjaan }: Props) {
    const { url } = usePage();
    const printRequested =
        url
            .split('?')[1]
            ?.split('&')
            .some((pair) => pair === 'print=1') ?? false;
    const [showPrint, setShowPrint] = useState(printRequested);

    const supplierName = (id: number) => supplier.find((item) => item.id === id)?.nama_supplier ?? '-';
    const kontrakLabel = (kode: string) => {
        const kontrak = barang_pengadaan.find((item) => item.kode_barang === kode);

        return kontrak ? `${kontrak.kode_barang} - ${kontrak.nama_barang}` : kode;
    };
    const totalQty = detail.reduce((sum, item) => sum + item.qty_po, 0);
    const totalNilai = detail.reduce((sum, item) => sum + item.harga_vendor * item.qty_po, 0);

    const summary = [
        { label: 'No. PO', value: pembelian.no_po },
        { label: 'Tanggal PO', value: formatDate(pembelian.tanggal_po) },
        { label: 'No. Memo Permintaan', value: permintaan?.nomor_nemo ?? String(pembelian.id_permintaan) },
        { label: 'Nama Supplier', value: supplierName(pembelian.id_supplier) },
        { label: 'Tanggal Kirim', value: pembelian.tanggal_kirim ? formatDate(pembelian.tanggal_kirim) : '-' },
        { label: 'Skema Pembayaran', value: pembelian.skema_pembayaran },
        { label: 'PPN', value: pembelian.pakai_ppn ? `${pembelian.ppn}%` : 'Tidak' },
        { label: 'Total Qty PO', value: String(totalQty) },
        { label: 'Total Nilai', value: formatRupiah(totalNilai) },
    ];

    const supplierLabel = supplierName(pembelian.id_supplier);

    const closePrint = () => {
        setShowPrint(false);
        if (printRequested) {
            router.get('/pembelian');
        }
    };

    // Saat mencetak, hanya modal surat yang tampil — detail pembelian tidak ikut muncul.
    if (showPrint) {
        return (
            <>
                <Head title={`Pembelian: ${pembelian.no_po}`} />
                <PrintModal
                    title="Purchase Order (PO)"
                    description={`Surat PO ${pembelian.no_po} untuk ${supplierLabel}.`}
                    onOpenChange={(open) => !open && closePrint()}
                >
                    <PurchaseOrderSheet
                        pembelian={pembelian}
                        detail={detail}
                        supplier={supplier}
                        barang_pengadaan={barang_pengadaan}
                        pekerjaan={pekerjaan}
                    />
                </PrintModal>
            </>
        );
    }

    return (
        <>
            <Head title={`Pembelian: ${pembelian.no_po}`} />
            <DetailModal
                title="Detail Pembelian"
                description={`Purchase order ${pembelian.no_po} beserta rincian barang dan vendor.`}
                editHref={`/pembelian/${pembelian.id}/edit`}
            >
                <div className="mb-4 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                        Cetak Purchase Order (PO) untuk pembelian ini.
                    </span>
                    <Button size="sm" variant="outline" onClick={() => setShowPrint(true)}>
                        <Printer />
                        Cetak Surat PO
                    </Button>
                </div>

                <dl className="mb-4 grid gap-x-4 gap-y-3 sm:grid-cols-3">
                    {summary.map((field) => (
                        <div key={field.label} className="rounded-lg border bg-card px-4 py-3">
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                {field.label}
                            </dt>
                            <dd className="mt-1 text-sm font-medium">{field.value}</dd>
                        </div>
                    ))}
                </dl>

                <div className="rounded-xl border bg-card shadow-sm">
                    <div className="border-b px-4 py-3">
                        <h2 className="text-sm font-semibold">Detail Barang Pembelian</h2>
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Barang Vendor / Barang Kontrak</TableHead>
                                <TableHead>Supplier</TableHead>
                                <TableHead className="text-right">Harga Kontrak</TableHead>
                                <TableHead className="text-right">Harga Vendor</TableHead>
                                <TableHead className="text-right">Qty PO</TableHead>
                                <TableHead className="text-right">Subtotal</TableHead>
                                <TableHead>Keterangan</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {detail.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell>
                                        <div className="font-medium">{item.nama_barang}</div>
                                        <div className="mt-0.5 text-xs text-muted-foreground">
                                            Kontrak: {kontrakLabel(item.id_barang_kontrak)}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {supplierName(item.id_supplier)}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        {formatRupiah(item.harga_kontrak)}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        {formatRupiah(item.harga_vendor)}
                                    </TableCell>
                                    <TableCell className="text-right font-medium tabular-nums">{item.qty_po}</TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        {formatRupiah(item.harga_vendor * item.qty_po)}
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">{item.keterangan || '-'}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </DetailModal>
        </>
    );
}
